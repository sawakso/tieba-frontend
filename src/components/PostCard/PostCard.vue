<template>
  <div class="post-card">
    <!-- 吧名头部 - 预留跳转 -->
    <div
        class="forum-header"
        v-if="post.barName"
        @click="goToForum"
    >
      <span class="forum-name">
        <span class="forum-icon">🏠</span>
        {{ post.barName }}
      </span>
      <span class="forum-arrow">›</span>
    </div>

    <div class="card-header">
      <!-- 用户信息 - 预留跳转 -->
      <div
          class="user-info"
          @click="goToUserProfile"
      >
        <img :src="post.userAvatar || defaultAvatar" class="user-avatar" alt="用户头像" />
        <div class="user-details">
          <span class="user-name">{{ getUserName() }}</span>
          <span class="user-badge" v-if="post.userLevel">Lv.{{ post.userLevel }}</span>
          <span class="post-time">{{ formatTime(post.createTime) }}</span>
        </div>
      </div>
      <div class="post-category" v-if="post.type !== undefined">
        <span class="category-tag" :class="getTypeClass()">{{ getTypeText() }}</span>
      </div>
    </div>

    <!-- 内容区域 - 点击跳转详情 -->
    <div class="card-content" @click="goToDetail">
      <h3 class="post-title">{{ post.title }}</h3>
      <p class="post-excerpt">{{ truncateContent(post.content, 100) }}</p>

      <div v-if="post.images && post.images.length > 0" class="post-images">
        <div
            v-for="(img, idx) in post.images.slice(0, 3)"
            :key="idx"
            class="image-preview"
            :style="{ backgroundImage: `url(${img})` }"
        >
          <span v-if="idx === 2 && post.images.length > 3" class="image-count">
            +{{ post.images.length - 3 }}
          </span>
        </div>
      </div>
    </div>

    <!-- 底部操作栏 -->
    <div class="card-footer">
      <div class="action-buttons">
        <!-- 点赞按钮 -->
        <LikeButton
            :post-id="post.id"
            :initial-is-liked="post.isLiked || false"
            :initial-like-count="post.likeCount"
            class="action-item"
        />

        <button class="action-item" @click.stop="handleComment">
          <span class="action-icon">💬</span>
          <span class="action-count">{{ formatNumber(post.replyCount || 0) }}</span>
        </button>
        <button class="action-item" @click.stop="handleView">
          <span class="action-icon">👁️</span>
          <span class="action-count">{{ formatNumber(post.viewCount || 0) }}</span>
        </button>
        <button class="action-item" @click.stop="handleShare">
          <span class="action-icon">↗️</span>
          <span class="action-count">分享</span>
        </button>
      </div>
    </div>

    <!-- 最后回复 - 预留跳转 -->
    <div
        v-if="post.lastReplyTime"
        class="last-reply-info"
        @click="goToLastReply"
    >
      <span class="last-reply-text">最后回复: {{ formatTime(post.lastReplyTime) }}</span>
    </div>
  </div>
</template>

<script setup>
import { defineProps } from 'vue'
import { useRouter } from 'vue-router'
import LikeButton from '@/components/LikeButton/LikeButton.vue'

const props = defineProps({
  post: {
    type: Object,
    required: true
  }
})

const router = useRouter()
const defaultAvatar = '/src/assets/images/default-avatar.png'

// ========== 辅助函数 ==========
const getUserName = () => {
  return props.post.userName || props.post.username || `用户${props.post.userId}` || '匿名'
}

const getTypeText = () => {
  const typeMap = {
    0: '讨论',
    1: '攻略',
    2: '情报',
    3: '求助',
    4: '灌水'
  }
  return typeMap[props.post.type] || '帖子'
}

const getTypeClass = () => {
  const classMap = {
    0: 'type-discuss',
    1: 'type-guide',
    2: 'type-info',
    3: 'type-help',
    4: 'type-chat'
  }
  return classMap[props.post.type] || ''
}

const formatTime = (timestamp) => {
  if (!timestamp) return '刚刚'
  const date = new Date(timestamp)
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

const formatNumber = (num) => {
  if (!num) return '0'
  if (num >= 10000) {
    return (num / 10000).toFixed(1) + 'w'
  }
  return num.toString()
}

const truncateContent = (content, length) => {
  if (!content) return ''
  if (content.length <= length) return content
  return content.substring(0, length) + '...'
}

// ========== 跳转方法 ==========
// 跳转帖子详情
const goToDetail = () => {
  router.push(`/post/${props.post.id}`)
}

// 跳转吧详情（预留）
const goToForum = () => {
  // TODO: 后续实现
  // router.push(`/forum/${props.post.barId}`)
  console.log('跳转到吧:', props.post.barId, props.post.barName)
}

// 跳转用户主页（预留）
const goToUserProfile = () => {
  // TODO: 后续实现
  // router.push(`/user/${props.post.userId}`)
  console.log('跳转到用户主页:', props.post.userId, getUserName())
}

// 跳转最后回复（预留）
const goToLastReply = () => {
  // TODO: 后续实现
  // router.push(`/post/${props.post.id}?replyId=${props.post.lastReplyId}`)
  console.log('跳转到最后回复:', props.post.lastReplyTime)
}

// 评论按钮
const handleComment = () => {
  goToDetail()
  // TODO: 后续可以自动聚焦到评论输入框
}

// 查看按钮
const handleView = () => {
  goToDetail()
}

// 分享按钮
const handleShare = () => {
  // TODO: 后续实现分享功能
  console.log('分享帖子:', props.post.id, props.post.title)
}
console.log('PostCard 接收到的 post:', props.post)

</script>

<style scoped src="./PostCard.css"></style>