<!-- Comment.vue -->
<template>
  <div class="comment-item">
    <div class="comment-avatar">
      <img :src="comment.avatar || defaultAvatar" alt="头像">
    </div>
    <div class="comment-content">
      <div class="comment-header">
        <span class="comment-author">{{ comment.author }}</span>
        <span class="comment-time">{{ formatTime(comment.createTime) }}</span>
      </div>
      <div class="comment-text">{{ comment.content }}</div>
      <div class="comment-actions">
        <button @click="handleReply" class="reply-btn">回复</button>
        <button @click="handleLike" class="like-btn">
          点赞 {{ comment.likes || 0 }}
        </button>
        <button v-if="isAuthor" @click="handleDelete" class="delete-btn">删除</button>
      </div>

      <!-- 递归渲染子评论 -->
      <div v-if="comment.children && comment.children.length" class="comment-children">
        <Comment
            v-for="child in comment.children"
            :key="child.id"
            :comment="child"
            @reply="$emit('reply', $event)"
            @like="$emit('like', $event)"
            @delete="$emit('delete', $event)"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import Comment from './Comment.vue'
import { computed } from 'vue'
import defaultAvatar from '@/assets/images/default-avatar.png'

const props = defineProps({
  comment: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['reply', 'like', 'delete'])

// 判断是否为作者
const isAuthor = computed(() => {
  const currentUser = JSON.parse(localStorage.getItem('user') || '{}')
  return props.comment.userId === currentUser.id
})

// 格式化时间
const formatTime = (time) => {
  if (!time) return '刚刚'
  const date = new Date(time.replace(/-/g, '/')) // ✅改这里
  const now = new Date()
  const diff = now - date
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes}分钟前`
  if (hours < 24) return `${hours}小时前`
  if (days < 7) return `${days}天前`
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

const handleReply = () => {
  emit('reply', props.comment)
}

const handleLike = () => {
  emit('like', props.comment)
}

const handleDelete = () => {
  emit('delete', props.comment)
}
</script>

<style scoped src="./Comment.css">
</style>