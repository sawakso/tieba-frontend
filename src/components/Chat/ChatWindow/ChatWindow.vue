<template>
  <div class="chat-window" ref="chatWindowRef">
    <div
        v-for="msg in messages"
        :key="msg.msgId"
        class="message-wrapper"
        :class="{ 'message-self': msg.fromUserId == currentUserId }"
    >
      <div class="message-bubble">
        <div class="message-content">{{ msg.content }}</div>
        <div class="message-time">
          {{ formatTime(msg.sendTime) }}
          <span v-if="msg.fromUserId == currentUserId" class="message-status">
            {{ getStatusIcon(msg.status) }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'

const props = defineProps({
  messages: {
    type: Array,
    default: () => []
  },
  currentUserId: {
    type: String,
    default: ''
  }
})

const chatWindowRef = ref(null)

const formatTime = (timeStr) => {
  if (!timeStr) return ''
  const date = new Date(timeStr)
  return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}

const getStatusIcon = (status) => {
  // 1-发送中, 2-已送达, 3-已读
  if (status === 1) return '🕐'
  if (status === 2) return '✓✓'
  if (status === 3) return '✓✓'
  return ''
}

// 自动滚动到底部
const scrollToBottom = () => {
  nextTick(() => {
    if (chatWindowRef.value) {
      chatWindowRef.value.scrollTop = chatWindowRef.value.scrollHeight
    }
  })
}

watch(
    () => props.messages.length,
    () => scrollToBottom()
)

watch(
    () => props.messages,
    () => scrollToBottom(),
    { deep: true }
)
</script>

<style scoped>
.chat-window {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  background: #000;
}

.empty-messages {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #666;
  font-size: 14px;
}

.message-wrapper {
  display: flex;
  margin-bottom: 16px;
}

.message-self {
  justify-content: flex-end;
}

.message-bubble {
  max-width: 65%;
  padding: 10px 14px;
  border-radius: 12px;
  background: #1a1a1a;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
  position: relative;
  border: 1px solid #222;
}

.message-self .message-bubble {
  background: #00a1d6;
  color: #fff;
  border: 1px solid #0088b3;
}

.message-content {
  word-break: break-word;
  line-height: 1.5;
  font-size: 14px;
  color: #fff;
}

.message-self .message-content {
  color: #fff;
}

.message-time {
  font-size: 11px;
  color: #666;
  margin-top: 4px;
  text-align: right;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
}

.message-self .message-time {
  color: rgba(255, 255, 255, 0.7);
}

.message-status {
  font-size: 12px;
}
</style>