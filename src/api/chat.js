// src/api/chat.js
import request from '@/utils/request'

// 动态获取 WebSocket 地址
const getBaseUrl = () => {
    if (import.meta.env.DEV) {
        const hostname = window.location.hostname
        return `http://${hostname}:8881`
    }
    return import.meta.env.VITE_CHAT_SERVER || 'http://localhost:8881'
}

const getWsUrl = () => {
    if (import.meta.env.DEV) {
        const hostname = window.location.hostname
        return `ws://${hostname}:8881/ws/chat`
    }
    return import.meta.env.VITE_WS_URL || 'ws://localhost:8881/ws/chat'
}

// 封装 chat-server 请求
const chatRequest = (url, options = {}) => {
    const token = localStorage.getItem('token')
    const baseUrl = getBaseUrl()
    return fetch(`${baseUrl}${url}`, {
        ...options,
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
            ...options.headers
        }
    }).then(res => res.json())
}

// ==================== 好友相关（user-server，走 Vite 代理） ====================

export const getFriendList = () => {
    return request.get('/friend/list')
}

export const sendFriendRequest = (toUserId, message) => {
    return request.post('/friend/request/send', null, {
        params: { toUserId, message }
    })
}

export const getPendingRequests = () => {
    return request.get('/friend/request/pending')
}

export const acceptFriendRequest = (requestId) => {
    return request.post(`/friend/request/accept/${requestId}`)
}

export const rejectFriendRequest = (requestId) => {
    return request.post(`/friend/request/reject/${requestId}`)
}

export const deleteFriend = (friendId) => {
    return request.delete(`/friend/delete/${friendId}`)
}

// ==================== 聊天相关（chat-server，直接 fetch） ====================

export const getChatHistory = (userId, targetId, current = 1, size = 20) => {
    return chatRequest(`/chat/history/${userId}/${targetId}?current=${current}&size=${size}`)
}

export const getOnlineUsers = () => {
    return chatRequest('/chat/online-users')
}

export const checkUserOnline = (userId) => {
    return chatRequest(`/chat/user/${userId}/online`)
}

// ==================== WebSocket ====================

export const getWebSocketUrl = () => {
    const token = localStorage.getItem('token')
    const wsBase = getWsUrl()
    return `${wsBase}?token=${token}`
}