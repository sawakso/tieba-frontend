// src/stores/chat.js
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useWebSocket } from '@/composables/useWebSocket'
import { getFriendList, getChatHistory, getOnlineUsers } from '@/api/chat'
import { useUserStore } from './user'

export const useChatStore = defineStore('chat', () => {
    // 状态
    const conversations = ref([])
    const currentConversation = ref(null)
    const messages = ref([])
    const onlineUsers = ref(new Set())
    const friendList = ref([])

    let wsInstance = null

    // 初始化 WebSocket
    const initWebSocket = (token) => {
        const userStore = useUserStore()
        const finalToken = token || userStore.token

        const ws = useWebSocket(finalToken)

        // 监听消息
        ws.on('CHAT_MESSAGE', (data) => {
            const msg = data.data
            addMessage(msg)

            if (currentConversation.value?.userId !== msg.fromUserId) {
                incrementUnread(msg.fromUserId)
            }
        })

        ws.on('MESSAGE_SENT', (data) => {
            console.log('✅ 消息发送成功:', data)
        })

        // 🔥 监听用户上线通知
        ws.on('USER_ONLINE', (data) => {
            const userId = String(data.userId || data.data)
            onlineUsers.value.add(userId)
            console.log('🟢 用户上线:', userId)
        })

        // 🔥 监听用户下线通知
        ws.on('USER_OFFLINE', (data) => {
            const userId = String(data.userId || data.data)
            onlineUsers.value.delete(userId)
            console.log('🔴 用户下线:', userId)
        })

        ws.on('ERROR', (data) => {
            console.error('❌ 服务端错误:', data.message)
        })

        ws.on('connected', () => {
            console.log('🟢 WebSocket 已连接，加载好友列表')
            loadFriendList()
            loadOnlineUsers()  // 🔥 加载在线用户列表
        })

        ws.connect()
        wsInstance = ws
        return ws
    }

    // 发送消息（离线也能发）
    const sendMessage = (toUserId, content, contentType = 1) => {
        const userStore = useUserStore()

        // 🔥 即使 WebSocket 未连接，也允许发送（消息会通过 HTTP 保存）
        const msg = { toUserId, content, contentType }

        // 乐观更新
        const tempMsg = {
            msgId: `temp_${Date.now()}`,
            fromUserId: userStore.userId,
            toUserId,
            content,
            contentType,
            sendTime: new Date().toISOString(),
            status: 1
        }
        addMessage(tempMsg)

        // 如果 WebSocket 已连接，通过 WebSocket 发送
        if (wsInstance && wsInstance.isConnected.value) {
            return wsInstance.send(msg)
        } else {
            // 🔥 WebSocket 未连接时，通过 HTTP 发送
            console.log('⚠️ WebSocket 未连接，通过 HTTP 发送消息')
            sendMessageViaHttp(msg)
            return true
        }
    }

    // 🔥 HTTP 发送消息（备用）
    const sendMessageViaHttp = async (msg) => {
        try {
            const token = localStorage.getItem('token')
            await fetch('http://localhost:8881/api/chat/send', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(msg)
            })
            console.log('✅ HTTP 消息发送成功')
        } catch (e) {
            console.error('❌ HTTP 消息发送失败:', e)
        }
    }

    // 加载好友列表
    const loadFriendList = async () => {
        try {
            const res = await getFriendList()
            console.log('📋 好友列表响应:', res)

            let friends = []
            if (res.data?.data) {
                friends = res.data.data
            } else if (res.data) {
                friends = res.data
            }

            friendList.value = friends

            conversations.value = friends.map(friend => ({
                userId: String(friend.friendId || friend.id || ''),
                name: friend.nickname || friend.username || '未知用户',
                avatar: friend.avatar || null,
                unreadCount: 0,
                lastMessage: null,
                lastTime: null
            }))

            console.log('✅ 会话列表已构建:', conversations.value)
        } catch (e) {
            console.error('❌ 加载好友列表失败:', e)
        }
    }

    // 🔥 加载在线用户列表
    const loadOnlineUsers = async () => {
        try {
            const res = await getOnlineUsers()
            console.log('📋 在线用户响应:', res)

            let users = []
            if (res.data) {
                users = res.data
            } else if (Array.isArray(res)) {
                users = res
            }

            onlineUsers.value = new Set(users.map(String))
            console.log('✅ 在线用户:', [...onlineUsers.value])
        } catch (e) {
            console.error('❌ 加载在线用户失败:', e)
        }
    }

    // 加载聊天记录
    const loadChatHistory = async (targetId) => {
        const userStore = useUserStore()
        try {
            const res = await getChatHistory(userStore.userId, targetId)
            console.log('📜 聊天记录响应:', res)

            if (res.success || res.code === 200) {
                const records = res.data?.records || []
                messages.value = records.reverse()
                console.log('✅ 聊天记录已加载:', messages.value.length, '条')
            }
        } catch (e) {
            console.error('❌ 加载聊天记录失败:', e)
        }
    }

    // 切换会话
    const switchConversation = async (targetId) => {
        const conv = conversations.value.find(c => c.userId === targetId)
        if (conv) {
            currentConversation.value = conv
            conv.unreadCount = 0
            await loadChatHistory(targetId)
        }
    }

    // 添加消息
    const addMessage = (msg) => {
        const userStore = useUserStore()
        const isCurrent = currentConversation.value?.userId === msg.fromUserId ||
            currentConversation.value?.userId === msg.toUserId

        if (isCurrent) {
            const exists = messages.value.find(m => m.msgId === msg.msgId)
            if (!exists) {
                messages.value.push(msg)
            }
        }

        updateConversationLastMessage(msg)
    }

    // 更新会话最后消息
    const updateConversationLastMessage = (msg) => {
        const userStore = useUserStore()
        const targetId = msg.fromUserId === userStore.userId ? msg.toUserId : msg.fromUserId
        const conv = conversations.value.find(c => c.userId === targetId)
        if (conv) {
            conv.lastMessage = msg.content
            conv.lastTime = msg.sendTime
        }
    }

    // 增加未读数
    const incrementUnread = (fromUserId) => {
        const conv = conversations.value.find(c => c.userId === fromUserId)
        if (conv) {
            conv.unreadCount++
        }
    }

    // 检查用户是否在线
    const isUserOnline = (userId) => {
        return onlineUsers.value.has(String(userId))
    }

    // 断开连接
    const disconnect = () => {
        if (wsInstance) {
            wsInstance.disconnect()
            wsInstance = null
        }
    }

    return {
        conversations,
        currentConversation,
        messages,
        onlineUsers,
        friendList,
        initWebSocket,
        sendMessage,
        loadFriendList,
        loadChatHistory,
        switchConversation,
        isUserOnline,
        disconnect
    }
})