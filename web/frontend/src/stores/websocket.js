import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useWebSocket = defineStore('websocket', () => {
  const connected = ref(false)
  const logs = ref([])
  const taskProgress = ref(null)
  const accountsProgress = ref({})  // New: Individual progress for each account {email -> progress}
  let ws = null
  let reconnectTimer = null

  function connect() {
    if (ws && ws.readyState === WebSocket.OPEN) return

    ws = new WebSocket('ws://localhost:8000/ws')

    ws.onopen = () => {
      connected.value = true
      console.log('[WS] Connected')
      // Heartbeat
      setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send('ping')
        }
      }, 30000)
    }

    ws.onclose = () => {
      connected.value = false
      console.log('[WS] Disconnected')
      // Auto reconnect
      reconnectTimer = setTimeout(connect, 3000)
    }

    ws.onerror = (err) => {
      console.error('[WS] Error:', err)
    }

    ws.onmessage = (event) => {
      if (event.data === 'pong') return

      try {
        const msg = JSON.parse(event.data)
        handleMessage(msg)
      } catch (e) {
        console.error('[WS] Failed to parse message:', e)
      }
    }
  }

  function handleMessage(msg) {
    if (msg.type === 'task_progress') {
      taskProgress.value = msg.data
      // When task completes or fails, clear account progress
      if (msg.data.status === 'completed' || msg.data.status === 'failed') {
        // Delay clearing so user can see final status
        setTimeout(() => {
          accountsProgress.value = {}
        }, 5000)
      }
    } else if (msg.type === 'account_progress') {
      // New: Handle individual account progress
      const data = msg.data
      accountsProgress.value = {
        ...accountsProgress.value,
        [data.email]: {
          email: data.email,
          status: data.status,
          currentTask: data.current_task,
          message: data.message,
          total: data.total,
          completed: data.completed,
          failed: data.failed,
        }
      }
    } else if (msg.type === 'log') {
      logs.value.unshift({
        ...msg.data,
        time: new Date().toLocaleTimeString(),
      })
      // Keep last 100 logs
      if (logs.value.length > 100) {
        logs.value = logs.value.slice(0, 100)
      }
    }
  }

  function disconnect() {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer)
    }
    if (ws) {
      ws.close()
    }
  }

  function clearLogs() {
    logs.value = []
  }

  function clearAccountsProgress() {
    accountsProgress.value = {}
  }

  return {
    connected,
    logs,
    taskProgress,
    accountsProgress,
    connect,
    disconnect,
    clearLogs,
    clearAccountsProgress,
  }
})
