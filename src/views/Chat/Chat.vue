<template>
  <div class="chat-container">
    <!-- 左侧会话列表 -->
    <div class="chat-sidebar-wrapper">
      <!-- 好友申请入口 -->
      <div class="sidebar-header">
        <button class="add-friend-btn" @click="showFriendRequestModal = true">
          <span class="btn-icon">👥</span>
          <span class="btn-text">好友申请</span>
          <span v-if="pendingRequestCount > 0" class="pending-badge">{{ pendingRequestCount }}</span>
        </button>
      </div>

      <ChatSidebar
          :conversations="chatStore.conversations"
          :current-id="chatStore.currentConversation?.userId"
          :online-users="chatStore.onlineUsers"
          @select="handleSelectConversation"
      />
    </div>

    <!-- 右侧聊天区域 -->
    <div class="chat-main">
      <template v-if="chatStore.currentConversation">
        <!-- 聊天头部 -->
        <div class="chat-header">
          <div class="user-info">
            <img
                :src="chatStore.currentConversation.avatar || defaultAvatar"
                class="avatar"
                alt="avatar"
                @error="handleImageError"
            />
            <div class="user-detail">
              <div class="name">{{ chatStore.currentConversation.name }}</div>
              <div class="status" :class="{ online: isOnline }">
                <span class="status-dot"></span>
                {{ isOnline ? '在线' : '离线（消息已保存）' }}
              </div>
            </div>
          </div>
          <!-- 更多操作 -->
          <div class="header-actions">
            <button class="action-btn" @click="showUserInfo = true" title="查看资料">
              <span>ℹ️</span>
            </button>
          </div>
        </div>

        <!-- 消息列表 -->
        <ChatWindow
            :messages="chatStore.messages"
            :current-user-id="String(userStore.userId)"
        />

        <!-- 输入框 -->
        <ChatInput
            @send="handleSendMessage"
            placeholder="输入消息..."
        />
      </template>

      <!-- 空状态 -->
      <div v-else class="empty-state">
        <div class="empty-content">
          <div class="empty-icon">💬</div>
          <div class="empty-title">欢迎使用聊天</div>
          <div class="empty-text">选择一个好友开始聊天</div>
          <button class="start-chat-btn" @click="showFriendRequestModal = true">
            添加好友开始聊天
          </button>
        </div>
      </div>
    </div>

    <!-- 好友申请弹窗 -->
    <FriendRequestModal
        v-model:visible="showFriendRequestModal"
        @accept="handleFriendAccepted"
        @reject="handleFriendRejected"
    />

    <!-- 用户信息弹窗 -->
    <div v-if="showUserInfo && chatStore.currentConversation" class="user-info-modal-overlay" @click="showUserInfo = false">
      <div class="user-info-modal" @click.stop>
        <div class="modal-header">
          <h3>用户资料</h3>
          <button class="close-btn" @click="showUserInfo = false">✕</button>
        </div>
        <div class="modal-body">
          <div class="user-avatar-large">
            <img :src="chatStore.currentConversation.avatar || defaultAvatar" alt="avatar" />
          </div>
          <div class="user-info-detail">
            <div class="info-item">
              <span class="label">昵称</span>
              <span class="value">{{ chatStore.currentConversation.name }}</span>
            </div>
            <div class="info-item">
              <span class="label">用户ID</span>
              <span class="value">{{ chatStore.currentConversation.userId }}</span>
            </div>
            <div class="info-item">
              <span class="label">状态</span>
              <span class="value" :class="{ online: isOnline }">
                {{ isOnline ? '在线' : '离线' }}
              </span>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="delete-friend-btn" @click="handleDeleteFriend">删除好友</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useChatStore } from '@/stores/chat'
import { useUserStore } from '@/stores/user'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import ChatSidebar from '@/components/Chat/ChatSidebar/ChatSidebar.vue'
import ChatWindow from '@/components/Chat/ChatWindow/ChatWindow.vue'
import ChatInput from '@/components/Chat/ChatInput/ChatInput.vue'
import FriendRequestModal from '@/components/FriendRequestModal/FriendRequestModal.vue'
import defaultAvatar from '@/assets/images/default-avatar.png'
import { getPendingFriendRequests, deleteFriend } from '@/api/friend'

const router = useRouter()
const chatStore = useChatStore()
const userStore = useUserStore()

// 状态
const showFriendRequestModal = ref(false)
const showUserInfo = ref(false)
const pendingRequestCount = ref(0)

// 计算属性
const isOnline = computed(() => {
  const userId = chatStore.currentConversation?.userId
  return userId ? chatStore.isUserOnline(userId) : false
})

// 方法
const handleSelectConversation = (userId) => {
  chatStore.switchConversation(userId)
}

const handleSendMessage = (content) => {
  if (!chatStore.currentConversation || !content.trim()) return
  chatStore.sendMessage(chatStore.currentConversation.userId, content.trim())
}

const handleImageError = (e) => {
  e.target.src = defaultAvatar
}

// 获取待处理好友申请数量
const fetchPendingCount = async () => {
  try {
    const res = await getPendingFriendRequests()
    pendingRequestCount.value = res.data?.length || 0
  } catch (error) {
    console.error('获取待处理申请数量失败:', error)
  }
}

// 好友申请被接受后的回调
const handleFriendAccepted = (request) => {
  console.log('好友申请已接受:', request)
  fetchPendingCount()
  // 刷新会话列表
  chatStore.fetchConversations?.()
}

// 好友申请被拒绝后的回调
const handleFriendRejected = (request) => {
  console.log('好友申请已拒绝:', request)
  fetchPendingCount()
}

// 删除好友
const handleDeleteFriend = async () => {
  const friendId = chatStore.currentConversation?.userId
  if (!friendId) return

  if (!confirm('确定要删除该好友吗？')) return

  try {
    await deleteFriend(friendId)
    showUserInfo.value = false
    chatStore.removeConversation?.(friendId)
    // 刷新会话列表
    chatStore.fetchConversations?.()
  } catch (error) {
    console.error('删除好友失败:', error)
    alert('删除好友失败，请重试')
  }
}

// 初始化
onMounted(() => {
  if (userStore.token) {
    chatStore.initWebSocket(userStore.token)
  }
  fetchPendingCount()
})

onUnmounted(() => {
  chatStore.disconnect()
})
</script>

<style scoped>
.chat-container {
  display: flex;
  height: 100vh;
  background-color: #000;
  color: #e0e0e0;
}

/* 左侧边栏 */
.chat-sidebar-wrapper {
  width: 320px;
  background-color: #0a0a0a;
  border-right: 1px solid #222;
  display: flex;
  flex-direction: column;
  height: 100%;
}

.sidebar-header {
  padding: 16px;
  border-bottom: 1px solid #2a2a2a;
}

.add-friend-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 16px;
  background: linear-gradient(135deg, #00a1d6, #0088b3);
  color: #fff;
  border: none;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 4px 12px rgba(0, 161, 214, 0.2);
}

.add-friend-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(0, 161, 214, 0.3);
}

.btn-icon {
  font-size: 18px;
}

.btn-text {
  flex: 1;
  text-align: left;
}

.pending-badge {
  background-color: #ef4444;
  color: #fff;
  padding: 2px 8px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
}

/* 右侧聊天区域 */
.chat-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  background-color: #000;
  position: relative;
}

/* 聊天头部 */
.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  background-color: #111;
  border-bottom: 1px solid #2a2a2a;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
}

.avatar {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid #333;
}

.user-detail {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.name {
  font-size: 16px;
  font-weight: 600;
  color: #fff;
}

.status {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #aaa;
}

.status.online {
  color: #4caf50;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: #aaa;
}

.status.online .status-dot {
  background-color: #4caf50;
}

.header-actions {
  display: flex;
  gap: 8px;
}

.action-btn {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: 1px solid #333;
  border-radius: 50%;
  font-size: 18px;
  cursor: pointer;
  color: #ccc;
  transition: all 0.2s;
}

.action-btn:hover {
  background: #222;
  border-color: #444;
  color: #fff;
}

/* 空状态 */
.empty-state {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #000;
}

.empty-content {
  text-align: center;
  padding: 40px;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 20px;
  opacity: 0.5;
}

.empty-title {
  font-size: 20px;
  font-weight: 600;
  color: #fff;
  margin-bottom: 8px;
}

.empty-text {
  font-size: 14px;
  color: #888;
  margin-bottom: 24px;
}

.start-chat-btn {
  padding: 12px 24px;
  background: linear-gradient(135deg, #00a1d6, #0088b3);
  color: #fff;
  border: none;
  border-radius: 24px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.start-chat-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(0, 161, 214, 0.3);
}

/* 用户信息弹窗 */
.user-info-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 99999;
}

.user-info-modal {
  width: 90%;
  max-width: 400px;
  background: #1a1a1a;
  border-radius: 20px;
  border: 1px solid #333;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  overflow: hidden;
}

.user-info-modal .modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 20px;
  border-bottom: 1px solid #333;
}

.user-info-modal .modal-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #fff;
}

.user-info-modal .close-btn {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  border-radius: 50%;
  font-size: 18px;
  color: #999;
  cursor: pointer;
  transition: all 0.2s;
}

.user-info-modal .close-btn:hover {
  background: #333;
  color: #fff;
}

.user-info-modal .modal-body {
  padding: 24px;
}

.user-avatar-large {
  display: flex;
  justify-content: center;
  margin-bottom: 24px;
}

.user-avatar-large img {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  object-fit: cover;
  border: 3px solid #00a1d6;
}

.user-info-detail {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid #2a2a2a;
}

.info-item .label {
  font-size: 14px;
  color: #888;
}

.info-item .value {
  font-size: 14px;
  color: #fff;
  font-weight: 500;
}

.info-item .value.online {
  color: #4caf50;
}

.user-info-modal .modal-footer {
  padding: 16px 24px 24px;
}

.delete-friend-btn {
  width: 100%;
  padding: 12px;
  background: transparent;
  border: 1px solid #ef4444;
  border-radius: 12px;
  color: #ef4444;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.delete-friend-btn:hover {
  background: rgba(239, 68, 68, 0.1);
}

/* 响应式 */
@media (max-width: 768px) {
  .chat-sidebar-wrapper {
    width: 100%;
    position: absolute;
    z-index: 10;
    height: 100%;
  }

  .chat-main {
    width: 100%;
  }
}
</style>