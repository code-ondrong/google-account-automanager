<script setup>
import { ref, onMounted } from 'vue'
import { browsersApi } from '../api'

const browsers = ref([])
const loading = ref(false)
const syncing = ref(false)

async function loadBrowsers() {
  loading.value = true
  try {
    const res = await browsersApi.list()
    browsers.value = res.data
  } catch (e) {
    console.error('Failed to load browser list:', e)
    if (e.response?.status === 503) {
      alert('Unable to connect to BitBrowser API, please ensure BitBrowser is running')
    }
  } finally {
    loading.value = false
  }
}

async function syncBrowsers() {
  syncing.value = true
  try {
    const res = await browsersApi.sync()
    alert(`Sync completed, ${res.data.synced} windows synced`)
    await loadBrowsers()
  } catch (e) {
    alert('Sync failed: ' + e.message)
  } finally {
    syncing.value = false
  }
}

async function openBrowser(id) {
  try {
    await browsersApi.open(id)
  } catch (e) {
    alert('Open failed: ' + e.message)
  }
}

async function deleteBrowser(id) {
  if (!confirm('Are you sure you want to delete this browser window? The configuration will be retained for recovery.')) return
  try {
    await browsersApi.delete(id, true)
    await loadBrowsers()
  } catch (e) {
    alert('Delete failed: ' + e.message)
  }
}

async function restoreBrowser(email) {
  try {
    const res = await browsersApi.restore(email)
    alert(`Restore successful: ${res.data.browser_id}`)
    await loadBrowsers()
  } catch (e) {
    alert('Restore failed: ' + e.message)
  }
}

onMounted(() => {
  loadBrowsers()
})
</script>

<template>
  <div>
    <!-- Toolbar -->
    <div class="bg-white rounded-lg shadow mb-6 p-4">
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-medium text-gray-900">Browser Window Management</h2>
        <div class="flex space-x-4">
          <button
            @click="loadBrowsers"
            :disabled="loading"
            class="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 disabled:opacity-50"
          >
            {{ loading ? 'Loading...' : 'Refresh' }}
          </button>
          <button
            @click="syncBrowsers"
            :disabled="syncing"
            class="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {{ syncing ? 'Syncing...' : 'Sync to Database' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Browser List -->
    <div class="bg-white rounded-lg shadow overflow-hidden">
      <table class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Number</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Window ID</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Associated Account</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Group</th>
            <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-200">
          <tr v-if="loading">
            <td colspan="5" class="px-6 py-4 text-center text-gray-500">Loading...</td>
          </tr>
          <tr v-else-if="browsers.length === 0">
            <td colspan="5" class="px-6 py-4 text-center text-gray-500">No browser windows</td>
          </tr>
          <tr v-for="(browser, index) in browsers" :key="browser.id" class="hover:bg-gray-50">
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
              {{ browser.seq || index + 1 }}
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="text-sm font-medium text-gray-900">{{ browser.id }}</div>
              <div class="text-sm text-gray-500" v-if="browser.name">{{ browser.name }}</div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
              {{ browser.userName || '-' }}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
              {{ browser.groupName || 'Default' }}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
              <button
                @click="openBrowser(browser.id)"
                class="text-blue-600 hover:text-blue-900"
              >
                Open
              </button>
              <button
                @click="deleteBrowser(browser.id)"
                class="text-red-600 hover:text-red-900"
              >
                Delete
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Tips -->
    <div class="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
      <h3 class="text-sm font-medium text-yellow-800">Tips</h3>
      <ul class="mt-2 text-sm text-yellow-700 list-disc list-inside">
        <li>After deleting a window, the configuration will be retained in the database and can be recovered on the Account Management page</li>
        <li>The sync function will save the window configuration from BitBrowser to the database</li>
        <li>Make sure BitBrowser is running and the API is accessible (default 127.0.0.1:54345)</li>
      </ul>
    </div>
  </div>
</template>
