<template>
  <div class="chat-sidebar">
    <div class="sidebar-header">
      <h3>消息</h3>
      <span class="online-count" v-if="onlineUsers.size > 0">
        {{ onlineUsers.size }} 人在线
      </span>
    </div>

    <div class="conversation-list">
      <div
          v-for="conv in conversations"
          :key="conv.userId"
          class="conversation-item"
          :class="{ active: conv.userId === currentId }"
          @click="$emit('select', conv.userId)"
      >
        <div class="avatar-wrapper">
          <img
              :src="conv.avatar || defaultAvatar"
              alt="avatar"
              class="avatar"
              @error="handleImageError"
          />
          <span
              class="online-dot"
              :class="{ online: onlineUsers.has(conv.userId) }"
          ></span>
        </div>

        <div class="info">
          <div class="name-row">
            <span class="name">{{ conv.name }}</span>
            <span class="time" v-if="conv.lastTime">{{ formatTime(conv.lastTime) }}</span>
          </div>
          <div class="last-msg">
            {{ conv.lastMessage || '暂无消息' }}
          </div>
        </div>

        <div v-if="conv.unreadCount > 0" class="unread-badge">
          {{ conv.unreadCount > 99 ? '99+' : conv.unreadCount }}
        </div>
      </div>

      <div v-if="conversations.length === 0" class="empty-conversations">
        <p>暂无好友</p>
        <p class="hint">添加好友后开始聊天</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import defaultAvatar from '@/assets/images/default-avatar.png'

defineProps({
  conversations: {
    type: Array,
    default: () => []
  },
  currentId: {
    type: String,
    default: ''
  },
  onlineUsers: {
    type: Set,
    default: () => new Set()
  }
})

defineEmits(['select'])

const handleImageError = (e) => {
  e.target.src = defaultAvatar
}

const formatTime = (timeStr) => {
  if (!timeStr) return ''
  const date = new Date(timeStr)
  const now = new Date()
  const diff = now - date

  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  return date.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' })
}
</script>

<style scoped>
.chat-sidebar {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #000;
  border-right: 1px solid #222;
}

.sidebar-header {
  padding: 16px 20px;
  border-bottom: 1px solid #222;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.sidebar-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #fff;
}

.online-count {
  font-size: 12px;
  color: #52c41a;
  background: rgba(82, 196, 26, 0.15);
  padding: 2px 8px;
  border-radius: 12px;
  border: 1px solid rgba(82, 196, 26, 0.3);
}

.conversation-list {
  flex: 1;
  overflow-y: auto;
}

.conversation-item {
  display: flex;
  align-items: center;
  padding: 14px 20px;
  cursor: pointer;
  transition: background 0.2s;
  position: relative;
}

.conversation-item:hover {
  background: #111;
}

.conversation-item.active {
  background: #1a1a1a;
  border-left: 3px solid #00a1d6;
}

.avatar-wrapper {
  position: relative;
  margin-right: 14px;
}

.avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  object-fit: cover;
  background: #222;
  border: 1px solid #333;
}

.online-dot {
  position: absolute;
  bottom: 2px;
  right: 2px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #444;
  border: 2px solid #000;
}

.online-dot.online {
  background: #52c41a;
}

.info {
  flex: 1;
  min-width: 0;
}

.name-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
}

.name {
  font-weight: 500;
  font-size: 15px;
  color: #fff;
}

.time {
  font-size: 11px;
  color: #666;
}

.last-msg {
  font-size: 13px;
  color: #888;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.unread-badge {
  background: #ef4444;
  color: #fff;
  font-size: 12px;
  min-width: 20px;
  height: 20px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 6px;
  margin-left: 8px;
}

.empty-conversations {
  padding: 40px 20px;
  text-align: center;
  color: #666;
}

.empty-conversations p {
  margin: 0;
}

.empty-conversations .hint {
  font-size: 13px;
  margin-top: 8px;
  color: #555;
}
</style>