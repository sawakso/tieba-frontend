// src/composables/useWebSocket.js
import { ref, onUnmounted } from 'vue'
import { getWebSocketUrl } from '@/api/chat'

export function useWebSocket(token) {
    const ws = ref(null)
    const isConnected = ref(false)
    const messageHandlers = new Map()
    const reconnectTimer = ref(null)
    const reconnectAttempts = ref(0)
    const MAX_RECONNECT = 5

    const connect = () => {
        if (ws.value?.readyState === WebSocket.OPEN) return

        const wsUrl = getWebSocketUrl()
        console.log('🔌 正在连接 WebSocket:', wsUrl)

        ws.value = new WebSocket(wsUrl)

        ws.value.onopen = () => {
            console.log('✅ WebSocket 连接成功')
            isConnected.value = true
            reconnectAttempts.value = 0
            emit('connected', { timestamp: Date.now() })
        }

        ws.value.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data)
                console.log('📨 收到 WebSocket 消息:', data.type, data)
                emit(data.type, data)
                emit('message', data)
            } catch (e) {
                console.error('解析消息失败:', e, event.data)
            }
        }

        ws.value.onclose = () => {
            console.log('❌ WebSocket 连接关闭')
            isConnected.value = false
            emit('disconnected')

            if (reconnectAttempts.value < MAX_RECONNECT) {
                reconnectAttempts.value++
                const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.value), 30000)
                console.log(`🔄 ${delay}ms 后尝试重连 (${reconnectAttempts.value}/${MAX_RECONNECT})`)
                reconnectTimer.value = setTimeout(connect, delay)
            }
        }

        ws.value.onerror = (error) => {
            console.error('⚠️ WebSocket 错误:', error)
            emit('error', error)
        }
    }

    const disconnect = () => {
        if (reconnectTimer.value) {
            clearTimeout(reconnectTimer.value)
            reconnectTimer.value = null
        }
        if (ws.value) {
            ws.value.close()
            ws.value = null
        }
        isConnected.value = false
    }

    const send = (data) => {
        if (ws.value?.readyState === WebSocket.OPEN) {
            const jsonStr = JSON.stringify(data)
            console.log('📤 发送 WebSocket 消息:', jsonStr)
            ws.value.send(jsonStr)
            return true
        }
        console.warn('WebSocket 未连接，无法发送消息')
        return false
    }

    const on = (type, handler) => {
        if (!messageHandlers.has(type)) {
            messageHandlers.set(type, new Set())
        }
        messageHandlers.get(type).add(handler)
    }

    const off = (type, handler) => {
        if (messageHandlers.has(type)) {
            messageHandlers.get(type).delete(handler)
        }
    }

    const emit = (type, data) => {
        if (messageHandlers.has(type)) {
            messageHandlers.get(type).forEach(handler => handler(data))
        }
    }

    onUnmounted(() => {
        disconnect()
    })

    return {
        ws,
        isConnected,
        connect,
        disconnect,
        send,
        on,
        off
    }
}