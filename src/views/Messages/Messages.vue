<!-- src/views/Messages/Messages.vue -->
<template>
  <div class="messages-page">
    <!-- 增加 animate-fade 动画类 -->
    <div class="messages-container animate-fade">

      <!-- 会话列表 -->
      <div class="conversation-list">
        <div class="list-header">
          <h2>消息中心</h2>
          <div class="tabs crystal-tabs">
            <button
                :class="{ active: activeTab === 'all' }"
                @click="activeTab = 'all'"
            >
              全部
            </button>
            <button
                :class="{ active: activeTab === 'unread' }"
                @click="activeTab = 'unread'"
            >
              未读
            </button>
          </div>
        </div>

        <div class="conversations custom-scrollbar">
          <div
              v-for="conversation in filteredConversations"
              :key="conversation.id"
              class="conversation-item clickable"
              :class="{ active: selectedConversation?.id === conversation.id }"
              @click="selectConversation(conversation)"
          >
            <!-- 头像增加外圈光效 -->
            <div class="avatar-wrapper">
              <img :src="conversation.avatar || defaultAvatar" class="avatar">
              <div v-if="conversation.unread > 0" class="unread-badge">{{ conversation.unread }}</div>
            </div>
            <div class="info">
              <div class="name-row">
                <span class="name">{{ conversation.name }}</span>
                <span class="time">{{ formatTime(conversation.lastTime) }}</span>
              </div>
              <div class="last-message">{{ conversation.lastMessage }}</div>
            </div>
          </div>

          <!-- 优雅的空状态 -->
          <div v-if="filteredConversations.length === 0" class="empty-state">
            <i class="icon-message-circle"></i>
            <p>干净整洁的信箱</p>
          </div>
        </div>
      </div>

      <!-- 聊天区域 -->
      <div class="chat-area">
        <transition name="fade-slide" mode="out-in">
          <div v-if="selectedConversation" :key="selectedConversation.id" class="chat-container">
            <div class="chat-header glass-header">
              <img :src="selectedConversation.avatar || defaultAvatar" class="avatar">
              <div class="user-info">
                <h3>{{ selectedConversation.name }}</h3>
                <div class="status-row">
                  <span class="status-dot"></span>
                  <span class="status-text">在线</span>
                </div>
              </div>
            </div>

            <div class="messages custom-scrollbar" ref="messagesContainer">
              <div
                  v-for="msg in messages"
                  :key="msg.id"
                  class="message-row"
                  :class="{ own: msg.isOwn }"
              >
                <!-- 气泡水晶化 -->
                <div class="bubble crystal-bubble">
                  <div class="content">{{ msg.content }}</div>
                  <div class="message-meta">{{ formatTime(msg.time) }}</div>
                </div>
              </div>
            </div>

            <div class="input-area-wrapper">
              <div class="input-area crystal-input-group">
                <input
                    v-model="newMessage"
                    type="text"
                    placeholder="输入消息，开启新对话..."
                    @keyup.enter="sendMessage"
                >
                <button class="send-btn" @click="sendMessage" :disabled="!newMessage.trim()">
                  <i class="icon-send"></i>
                  <span>发送</span>
                </button>
              </div>
            </div>
          </div>

          <div v-else class="empty-chat-state">
            <div class="crystal-icon">💬</div>
            <h3>欢迎来到消息中心</h3>
            <p>从左侧选择一个好友开始愉快的交谈吧</p>
          </div>
        </transition>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, computed, nextTick, onMounted } from 'vue'

const defaultAvatar = '/src/assets/images/default-avatar.png'
const activeTab = ref('all')
const selectedConversation = ref(null)
const conversations = ref([])
const messages = ref([])
const newMessage = ref('')
const messagesContainer = ref(null)

// 过滤会话列表
const filteredConversations = computed(() => {
  if (activeTab.value === 'unread') {
    return conversations.value.filter(c => c.unread > 0)
  }
  return conversations.value
})

// 格式化时间
const formatTime = (timestamp) => {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now - date

  if (diff < 3600000) {
    return Math.floor(diff / 60000) + '分钟前'
  } else if (diff < 86400000) {
    return Math.floor(diff / 3600000) + '小时前'
  } else if (diff < 604800000) {
    return Math.floor(diff / 86400000) + '天前'
  }
  return `${date.getMonth() + 1}/${date.getDate()}`
}

// 滚动到底部
const scrollToBottom = () => {
  nextTick(() => {
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
    }
  })
}

// 获取会话列表
const fetchConversations = async () => {
  try {
    // TODO: 调用API
    // const res = await getConversations()
    // conversations.value = res.data

    // 模拟数据
    conversations.value = [
      {
        id: 1,
        name: '张三',
        avatar: '',
        lastMessage: '最近怎么样？',
        lastTime: Date.now() - 3600000,
        unread: 2
      },
      {
        id: 2,
        name: '李四',
        avatar: '',
        lastMessage: '明天见',
        lastTime: Date.now() - 86400000,
        unread: 0
      }
    ]
  } catch (error) {
    console.error('获取会话失败:', error)
  }
}

// 获取消息历史
const fetchMessages = async (conversationId) => {
  try {
    // TODO: 调用API
    // const res = await getMessages(conversationId)
    // messages.value = res.data

    // 模拟数据
    messages.value = [
      {
        id: 1,
        content: '你好！',
        time: Date.now() - 7200000,
        isOwn: false
      },
      {
        id: 2,
        content: '你好，很高兴认识你',
        time: Date.now() - 7000000,
        isOwn: true
      }
    ]

    scrollToBottom()
  } catch (error) {
    console.error('获取消息失败:', error)
  }
}

// 选择会话
const selectConversation = async (conversation) => {
  selectedConversation.value = conversation
  if (conversation.unread > 0) {
    conversation.unread = 0
  }
  await fetchMessages(conversation.id)
}

// 发送消息
const sendMessage = async () => {
  if (!newMessage.value.trim() || !selectedConversation.value) return

  const message = {
    id: Date.now(),
    content: newMessage.value,
    time: Date.now(),
    isOwn: true
  }

  messages.value.push(message)
  newMessage.value = ''
  scrollToBottom()

  try {
    // TODO: 调用发送API
    // await sendMessage(selectedConversation.value.id, message.content)
  } catch (error) {
    console.error('发送失败:', error)
  }
}

onMounted(() => {
  fetchConversations()
})
</script>

<style scoped src="./Message.css">
</style>