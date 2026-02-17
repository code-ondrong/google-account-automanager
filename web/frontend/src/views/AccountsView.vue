<script setup>
import { ref, onMounted, computed } from 'vue'
import { accountsApi } from '../api'

const accounts = ref([])
const stats = ref({})
const loading = ref(false)
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const searchQuery = ref('')
const statusFilter = ref('')
const showImportModal = ref(false)
const importContent = ref('')
const showEditModal = ref(false)
const selectedEmails = ref([])
const editForm = ref({
  email: '',
  password: '',
  recovery_email: '',
  secret_key: '',
  status: 'pending',
  message: '',
})

const statusOptions = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'eligible', label: 'Eligible' },
  { value: 'link_ready', label: 'Link Ready' },
  { value: 'verified', label: 'Verified' },
  { value: 'bound', label: 'Card Bound' },
  { value: 'subscribed', label: 'Subscribed' },
  { value: 'family_pro', label: 'Family Group' },
  { value: 'ineligible', label: 'Ineligible' },
  { value: 'error', label: 'Error' },
  { value: 'wrong', label: 'Wrong Password' },
]
const editStatusOptions = statusOptions.filter((opt) => opt.value)

const statusColors = {
  pending: 'bg-gray-100 text-gray-800',
  eligible: 'bg-cyan-100 text-cyan-800',
  link_ready: 'bg-yellow-100 text-yellow-800',
  verified: 'bg-blue-100 text-blue-800',
  bound: 'bg-indigo-100 text-indigo-800',
  subscribed: 'bg-green-100 text-green-800',
  family_pro: 'bg-pink-100 text-pink-800',
  ineligible: 'bg-red-100 text-red-800',
  error: 'bg-red-100 text-red-800',
  wrong: 'bg-orange-100 text-orange-800',
}

const totalPages = computed(() => Math.ceil(total.value / pageSize.value))

const selectAll = computed({
  get: () => selectedEmails.value.length === accounts.value.length && accounts.value.length > 0,
  set: (val) => {
    selectedEmails.value = val ? accounts.value.map(a => a.email) : []
  }
})

async function loadAccounts() {
  loading.value = true
  selectedEmails.value = []  // Clear selection
  try {
    const params = {
      page: page.value,
      page_size: pageSize.value,
    }
    if (searchQuery.value) params.search = searchQuery.value
    if (statusFilter.value) params.status = statusFilter.value

    const res = await accountsApi.list(params)
    accounts.value = res.data.items
    total.value = res.data.total
  } catch (e) {
    console.error('Failed to load accounts:', e)
  } finally {
    loading.value = false
  }
}

async function loadStats() {
  try {
    const res = await accountsApi.stats()
    stats.value = res.data
  } catch (e) {
    console.error('Failed to load statistics:', e)
  }
}

async function deleteAccount(email) {
  if (!confirm(`Are you sure you want to delete account ${email}?`)) return
  try {
    await accountsApi.delete(email)
    await loadAccounts()
    await loadStats()
  } catch (e) {
    alert('Delete failed: ' + e.message)
  }
}

async function deleteBatch() {
  if (selectedEmails.value.length === 0) {
    alert('Please select at least one account')
    return
  }
  if (!confirm(`Are you sure you want to delete the selected ${selectedEmails.value.length} accounts?`)) return
  try {
    const res = await accountsApi.deleteBatch(selectedEmails.value)
    alert(`Successfully deleted ${res.data.deleted} accounts`)
    await loadAccounts()
    await loadStats()
  } catch (e) {
    alert('Batch delete failed: ' + e.message)
  }
}

async function handleImport() {
  if (!importContent.value.trim()) return
  try {
    const res = await accountsApi.import({
      content: importContent.value,
      separator: '----',
    })
    alert(`Successfully imported ${res.data.imported} accounts`)
    showImportModal.value = false
    importContent.value = ''
    await loadAccounts()
    await loadStats()
  } catch (e) {
    alert('Import failed: ' + e.message)
  }
}

async function deleteWrongAccounts() {
  if (!confirm('Are you sure you want to delete all accounts with wrong passwords?')) return
  try {
    const res = await accountsApi.deleteWrong()
    alert(res.data.message)
    await loadAccounts()
    await loadStats()
  } catch (e) {
    alert('Delete failed: ' + e.message)
  }
}

async function deleteAllAccounts() {
  if (!confirm('Are you sure you want to delete all accounts? This operation cannot be undone!')) return
  if (!confirm('Confirm again: Data cannot be recovered after deletion. Continue?')) return
  try {
    const res = await accountsApi.deleteAll()
    alert(res.data.message)
    await loadAccounts()
    await loadStats()
  } catch (e) {
    alert('Delete failed: ' + e.message)
  }
}

function openEdit(acc) {
  editForm.value = {
    email: acc.email || '',
    password: acc.password || '',
    recovery_email: acc.recovery_email || '',
    secret_key: acc.secret_key || '',
    status: acc.status || 'pending',
    message: acc.message || '',
  }
  showEditModal.value = true
}

async function saveEdit() {
  if (!editForm.value.email) return
  try {
    await accountsApi.update(editForm.value.email, {
      password: editForm.value.password,
      recovery_email: editForm.value.recovery_email,
      secret_key: editForm.value.secret_key,
      status: editForm.value.status,
      message: editForm.value.message,
    })
    showEditModal.value = false
    await loadAccounts()
    await loadStats()
  } catch (e) {
    alert('Update failed: ' + e.message)
  }
}

async function handleExport() {
  try {
    const res = await accountsApi.export(statusFilter.value || null)
    const blob = new Blob([res.data.content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'accounts_export.txt'
    a.click()
    URL.revokeObjectURL(url)
  } catch (e) {
    alert('Export failed: ' + e.message)
  }
}

async function handleExport2fa() {
  try {
    const res = await accountsApi.export2fa()
    if (res.data.count === 0) {
      alert('No 2FA data to export')
      return
    }
    const blob = new Blob([res.data.content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = '2FA.txt'
    a.click()
    URL.revokeObjectURL(url)
  } catch (e) {
    alert('Export 2FA failed: ' + e.message)
  }
}

function handleSearch() {
  page.value = 1
  loadAccounts()
}

function handlePageChange(newPage) {
  page.value = newPage
  loadAccounts()
}

onMounted(() => {
  loadAccounts()
  loadStats()
})
</script>

<template>
  <div>
    <!-- Stats Cards -->
    <div class="grid grid-cols-3 md:grid-cols-6 lg:grid-cols-11 gap-4 mb-6">
      <div class="bg-white rounded-lg shadow p-4">
        <div class="text-2xl font-bold text-gray-900">{{ stats.total || 0 }}</div>
        <div class="text-sm text-gray-500">Total Accounts</div>
      </div>
      <div class="bg-white rounded-lg shadow p-4">
        <div class="text-2xl font-bold text-gray-600">{{ stats.pending || 0 }}</div>
        <div class="text-sm text-gray-500">Pending</div>
      </div>
      <div class="bg-white rounded-lg shadow p-4">
        <div class="text-2xl font-bold text-cyan-600">{{ stats.eligible || 0 }}</div>
        <div class="text-sm text-gray-500">Eligible</div>
      </div>
      <div class="bg-white rounded-lg shadow p-4">
        <div class="text-2xl font-bold text-yellow-600">{{ stats.link_ready || 0 }}</div>
        <div class="text-sm text-gray-500">Link Ready</div>
      </div>
      <div class="bg-white rounded-lg shadow p-4">
        <div class="text-2xl font-bold text-blue-600">{{ stats.verified || 0 }}</div>
        <div class="text-sm text-gray-500">Verified</div>
      </div>
      <div class="bg-white rounded-lg shadow p-4">
        <div class="text-2xl font-bold text-indigo-600">{{ stats.bound || 0 }}</div>
        <div class="text-sm text-gray-500">Card Bound</div>
      </div>
      <div class="bg-white rounded-lg shadow p-4">
        <div class="text-2xl font-bold text-green-600">{{ stats.subscribed || 0 }}</div>
        <div class="text-sm text-gray-500">Subscribed</div>
      </div>
      <div class="bg-white rounded-lg shadow p-4">
        <div class="text-2xl font-bold text-pink-600">{{ stats.family_pro || 0 }}</div>
        <div class="text-sm text-gray-500">Family Group</div>
      </div>
      <div class="bg-white rounded-lg shadow p-4">
        <div class="text-2xl font-bold text-red-600">{{ stats.ineligible || 0 }}</div>
        <div class="text-sm text-gray-500">Ineligible</div>
      </div>
      <div class="bg-white rounded-lg shadow p-4 cursor-pointer hover:bg-orange-50" @click="stats.wrong > 0 && deleteWrongAccounts()">
        <div class="text-2xl font-bold text-orange-600">{{ stats.wrong || 0 }}</div>
        <div class="text-sm text-gray-500">Wrong Password</div>
      </div>
      <div class="bg-white rounded-lg shadow p-4">
        <div class="text-2xl font-bold text-purple-600">{{ stats.with_browser || 0 }}</div>
        <div class="text-sm text-gray-500">With Browser</div>
      </div>
    </div>

    <!-- Toolbar -->
    <div class="bg-white rounded-lg shadow mb-6 p-4">
      <div class="flex flex-wrap items-center gap-4">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search emails..."
          class="flex-1 min-w-[200px] px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          @keyup.enter="handleSearch"
        />
        <select
          v-model="statusFilter"
          class="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          @change="handleSearch"
        >
          <option v-for="opt in statusOptions" :key="opt.value" :value="opt.value">
            {{ opt.label }}
          </option>
        </select>
        <button
          @click="handleSearch"
          class="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          Search
        </button>
        <button
          @click="showImportModal = true"
          class="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
        >
          Import
        </button>
        <button
          @click="handleExport"
          class="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
        >
          Export
        </button>
        <button
          @click="handleExport2fa"
          class="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
        >
          Export 2FA
        </button>
        <button
          v-if="selectedEmails.length > 0"
          @click="deleteBatch"
          class="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
        >
          Delete Selected ({{ selectedEmails.length }})
        </button>
        <button
          v-if="stats.wrong > 0"
          @click="deleteWrongAccounts"
          class="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700"
        >
          Delete Wrong Accounts ({{ stats.wrong }})
        </button>
        <button
          @click="deleteAllAccounts"
          class="px-4 py-2 bg-red-800 text-white rounded-md hover:bg-red-900"
        >
          Clear All
        </button>
      </div>
    </div>

    <!-- Account List -->
    <div class="bg-white rounded-lg shadow overflow-hidden">
      <table class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-4 py-3 text-left">
              <input type="checkbox" v-model="selectAll" class="h-4 w-4 text-blue-600 rounded border-gray-300" />
            </th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Browser</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Updated</th>
            <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-200">
          <tr v-if="loading">
            <td colspan="6" class="px-6 py-4 text-center text-gray-500">Loading...</td>
          </tr>
          <tr v-else-if="accounts.length === 0">
            <td colspan="6" class="px-6 py-4 text-center text-gray-500">No data</td>
          </tr>
          <tr v-for="acc in accounts" :key="acc.email" class="hover:bg-gray-50">
            <td class="px-4 py-4 whitespace-nowrap">
              <input
                type="checkbox"
                :value="acc.email"
                v-model="selectedEmails"
                class="h-4 w-4 text-blue-600 rounded border-gray-300"
              />
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="text-sm font-medium text-gray-900">{{ acc.email }}</div>
              <div class="text-sm text-gray-500" v-if="acc.recovery_email">{{ acc.recovery_email }}</div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <span
                class="inline-flex px-2 py-1 text-xs font-semibold rounded-full"
                :class="statusColors[acc.status] || 'bg-gray-100 text-gray-800'"
              >
                {{ acc.status }}
              </span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
              <span v-if="acc.browser_id" class="text-green-600">{{ acc.browser_id.slice(0, 8) }}...</span>
              <span v-else class="text-gray-400">None</span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
              {{ acc.updated_at || '-' }}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
              <button
                @click="openEdit(acc)"
                class="text-blue-600 hover:text-blue-900 mr-4"
              >
                Edit
              </button>
              <button
                @click="deleteAccount(acc.email)"
                class="text-red-600 hover:text-red-900"
              >
                Delete
              </button>
            </td>
          </tr>
        </tbody>
      </table>

      <!-- Pagination -->
      <div class="bg-gray-50 px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
        <div class="text-sm text-gray-700">
          Total {{ total }} records
        </div>
        <div class="flex space-x-2">
          <button
            v-for="p in totalPages"
            :key="p"
            @click="handlePageChange(p)"
            class="px-3 py-1 rounded"
            :class="p === page ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-100'"
          >
            {{ p }}
          </button>
        </div>
      </div>
    </div>

    <!-- Import Modal -->
    <div v-if="showImportModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg shadow-xl w-full max-w-2xl p-6">
        <h3 class="text-lg font-medium text-gray-900 mb-4">Bulk Import Accounts</h3>
        <p class="text-sm text-gray-500 mb-4">Format: email----password----recovery_email----2fa_key (separated by ---- or space, one per line)</p>
        <textarea
          v-model="importContent"
          rows="10"
          class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="example@gmail.com----password----recovery@gmail.com----2FASECRET"
        ></textarea>
        <div class="mt-4 flex justify-end space-x-4">
          <button
            @click="showImportModal = false"
            class="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
          >
            Cancel
          </button>
          <button
            @click="handleImport"
            class="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Import
          </button>
        </div>
      </div>
    </div>

    <!-- Edit Modal -->
    <div v-if="showEditModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg shadow-xl w-full max-w-lg p-6">
        <h3 class="text-lg font-medium text-gray-900 mb-4">Edit Account</h3>
        <div class="space-y-3">
          <div>
            <label class="block text-sm text-gray-700 mb-1">Email</label>
            <input
              v-model="editForm.email"
              type="text"
              disabled
              class="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-sm"
            />
          </div>
          <div>
            <label class="block text-sm text-gray-700 mb-1">Password</label>
            <input
              v-model="editForm.password"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="block text-sm text-gray-700 mb-1">Recovery Email</label>
            <input
              v-model="editForm.recovery_email"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="block text-sm text-gray-700 mb-1">2FA Secret Key</label>
            <input
              v-model="editForm.secret_key"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="block text-sm text-gray-700 mb-1">Status</label>
            <select
              v-model="editForm.status"
              class="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option v-for="opt in editStatusOptions" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>
          </div>
          <div>
            <label class="block text-sm text-gray-700 mb-1">Notes</label>
            <input
              v-model="editForm.message"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
        <div class="mt-4 flex justify-end space-x-4">
          <button
            @click="showEditModal = false"
            class="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
          >
            Cancel
          </button>
          <button
            @click="saveEdit"
            class="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
