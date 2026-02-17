<script setup>
import { ref, onMounted } from 'vue'
import { configApi } from '../api'

const loading = ref(false)
const saving = ref(false)
const message = ref('')
const messageType = ref('success')

const config = ref({
  sheerid_api_key: '',
  card_number: '',
  card_exp_month: '',
  card_exp_year: '',
  card_cvv: '',
  card_zip: '',
})

async function loadConfig() {
  loading.value = true
  try {
    const res = await configApi.get()
    config.value = {
      sheerid_api_key: res.data.sheerid_api_key || '',
      card_number: res.data.card_number || '',
      card_exp_month: res.data.card_exp_month || '',
      card_exp_year: res.data.card_exp_year || '',
      card_cvv: res.data.card_cvv || '',
      card_zip: res.data.card_zip || '',
    }
  } catch (e) {
    console.error('Failed to load configuration:', e)
    showMessage('Failed to load configuration: ' + e.message, 'error')
  } finally {
    loading.value = false
  }
}

async function saveConfig() {
  saving.value = true
  try {
    await configApi.update(config.value)
    showMessage('Configuration saved successfully', 'success')
  } catch (e) {
    console.error('Failed to save configuration:', e)
    showMessage('Save failed: ' + e.message, 'error')
  } finally {
    saving.value = false
  }
}

function showMessage(msg, type = 'success') {
  message.value = msg
  messageType.value = type
  setTimeout(() => {
    message.value = ''
  }, 3000)
}

function maskCardNumber(num) {
  if (!num || num.length < 8) return num
  return num.slice(0, 4) + ' **** **** ' + num.slice(-4)
}

onMounted(() => {
  loadConfig()
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex justify-between items-center">
      <h1 class="text-2xl font-bold text-gray-900">System Configuration</h1>
    </div>

    <!-- Message hint -->
    <div
      v-if="message"
      class="rounded-md p-4"
      :class="messageType === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'"
    >
      {{ message }}
    </div>

    <!-- Loading status -->
    <div v-if="loading" class="text-center py-8">
      <span class="text-gray-500">Loading...</span>
    </div>

    <div v-else class="space-y-6">
      <!-- SheerID Verification Service -->
      <div class="bg-white shadow rounded-lg p-6">
        <h2 class="text-lg font-medium text-gray-900 mb-4">SheerID Verification Service</h2>
        <p class="text-sm text-gray-500 mb-4">
          Used to automatically verify SheerID student eligibility links. API key comes from batch.1key.me service.
        </p>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">API Key</label>
          <input
            v-model="config.sheerid_api_key"
            type="password"
            class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            placeholder="Enter SheerID API Key"
          />
        </div>
      </div>

      <!-- Virtual Card Information -->
      <div class="bg-white shadow rounded-lg p-6">
        <h2 class="text-lg font-medium text-gray-900 mb-4">Virtual Card Information</h2>
        <p class="text-sm text-gray-500 mb-4">
          Used for age verification and card binding subscription tasks. Please ensure the card is valid and has sufficient balance.
        </p>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="md:col-span-2">
            <label class="block text-sm font-medium text-gray-700 mb-1">Card Number</label>
            <input
              v-model="config.card_number"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="16-digit card number"
              maxlength="16"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Expiration Month</label>
            <input
              v-model="config.card_exp_month"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="MM (e.g. 01)"
              maxlength="2"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Expiration Year</label>
            <input
              v-model="config.card_exp_year"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="YY (e.g. 32)"
              maxlength="2"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">CVV</label>
            <input
              v-model="config.card_cvv"
              type="password"
              class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="3-digit security code"
              maxlength="4"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">ZIP Code (Optional)</label>
            <input
              v-model="config.card_zip"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="Billing address ZIP code"
              maxlength="10"
            />
          </div>
        </div>
      </div>

      <!-- Save Button -->
      <div class="flex justify-end">
        <button
          @click="saveConfig"
          :disabled="saving"
          class="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {{ saving ? 'Saving...' : 'Save Configuration' }}
        </button>
      </div>

      <!-- Security Tips -->
      <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <h3 class="text-sm font-medium text-yellow-800 mb-2">Security Tips</h3>
        <ul class="text-sm text-yellow-700 list-disc list-inside space-y-1">
          <li>Configuration information is stored in the local database and will not be uploaded to any server</li>
          <li>Do not save sensitive information on public computers</li>
          <li>It is recommended to change virtual cards regularly to protect account security</li>
        </ul>
      </div>
    </div>
  </div>
</template>
