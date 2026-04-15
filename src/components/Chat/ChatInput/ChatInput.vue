<template>
  <div class="chat-input">
    <div class="input-wrapper">
      <textarea
          v-model="inputText"
          :placeholder="placeholder"
          :disabled="disabled"
          @keydown.enter.exact.prevent="handleSend"
          @keydown.enter.shift.exact="handleNewLine"
          rows="1"
          ref="textareaRef"
      ></textarea>
      <button
          @click="handleSend"
          :disabled="disabled || !inputText.trim()"
          class="send-btn"
      >
        <span>发送</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'

const props = defineProps({
  disabled: {
    type: Boolean,
    default: false
  },
  placeholder: {
    type: String,
    default: '输入消息...'
  }
})

const emit = defineEmits(['send'])
const inputText = ref('')
const textareaRef = ref(null)

const handleSend = () => {
  const content = inputText.value.trim()
  if (content && !props.disabled) {
    emit('send', content)
    inputText.value = ''
  }
}

const handleNewLine = () => {
  inputText.value += '\n'
}

// 自动调整高度
watch(inputText, () => {
  nextTick(() => {
    if (textareaRef.value) {
      textareaRef.value.style.height = 'auto'
      textareaRef.value.style.height = Math.min(textareaRef.value.scrollHeight, 120) + 'px'
    }
  })
})
</script>

<style scoped>
.chat-input {
  padding: 16px 20px;
  background: #000;
  border-top: 1px solid #222;
}

.input-wrapper {
  display: flex;
  align-items: flex-end;
  background: #111;
  border-radius: 8px;
  padding: 8px 12px;
  border: 1px solid #222;
  transition: border-color 0.2s;
}

.input-wrapper:focus-within {
  border-color: #00a1d6;
  background: #1a1a1a;
}

.chat-input textarea {
  flex: 1;
  border: none;
  background: transparent;
  resize: none;
  font-family: inherit;
  font-size: 14px;
  line-height: 1.5;
  outline: none;
  padding: 4px 0;
  max-height: 120px;
  min-height: 24px;
  color: #fff;
}

.chat-input textarea::placeholder {
  color: #666;
}

.chat-input textarea:disabled {
  color: #555;
  cursor: not-allowed;
}

.chat-input textarea:disabled::placeholder {
  color: #444;
}

.send-btn {
  margin-left: 12px;
  padding: 6px 20px;
  background: #00a1d6;
  color: #fff;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
}

.send-btn:hover:not(:disabled) {
  background: #0088b3;
}

.send-btn:disabled {
  background: #222;
  color: #555;
  cursor: not-allowed;
}
</style>