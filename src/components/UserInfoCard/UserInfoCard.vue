<template>
  <div class="user-info-card" :class="{ compact: compact }">
    <!-- 用户封面图 -->
    <div class="user-cover" :style="{ backgroundImage: `url(${user.coverImage})` }">
      <div class="cover-overlay"></div>
    </div>

    <!-- 用户头像区域 -->
    <div class="user-avatar-section">
      <div class="avatar-wrapper">
        <img :src="user.avatar" :alt="user.name" class="user-avatar">
        <span class="online-status" v-if="user.isOnline"></span>
      </div>

      <!-- 编辑资料按钮（仅自己可见） -->
      <button v-if="isOwnProfile" class="edit-profile-btn" @click="editProfile">
        <i class="fas fa-camera"></i>
      </button>
    </div>

    <!-- 用户基本信息 -->
    <div class="user-basic-info">
      <div class="user-name-section">
        <h2 class="user-name">{{ user.name }}</h2>
        <span class="user-badge" :class="`level-${user.level}`">
          Lv.{{ user.level }}
        </span>
        <span class="user-badge vip" v-if="user.isVip">
          <i class="fas fa-crown"></i> VIP
        </span>
        <span class="user-badge verified" v-if="user.isVerified">
          <i class="fas fa-check-circle"></i> 认证
        </span>
      </div>

      <div class="user-bio" v-if="user.bio">
        {{ user.bio }}
      </div>

      <div class="user-meta">
        <span class="meta-item">
          <i class="fas fa-map-marker-alt"></i> {{ user.location || '未知地点' }}
        </span>
        <span class="meta-item">
          <i class="fas fa-calendar-alt"></i> 加入于 {{ formatJoinDate(user.joinDate) }}
        </span>
        <span class="meta-item">
          <i class="fas fa-clock"></i> 最后活跃 {{ formatLastActive(user.lastActive) }}
        </span>
      </div>
    </div>

    <!-- 用户统计数据 -->
    <div class="user-stats">
      <div class="stat-item" @click="goToFollowers">
        <div class="stat-value">{{ formatNumber(user.followers) }}</div>
        <div class="stat-label">粉丝</div>
      </div>
      <div class="stat-item" @click="goToFollowing">
        <div class="stat-value">{{ formatNumber(user.following) }}</div>
        <div class="stat-label">关注</div>
      </div>
      <div class="stat-item" @click="goToPosts">
        <div class="stat-value">{{ formatNumber(user.postCount) }}</div>
        <div class="stat-label">帖子</div>
      </div>
      <div class="stat-item" @click="goToLikes">
        <div class="stat-value">{{ formatNumber(user.likeCount) }}</div>
        <div class="stat-label">获赞</div>
      </div>
    </div>

    <!-- 操作按钮 -->
    <div class="user-actions" v-if="!isOwnProfile">
      <button class="action-btn follow-btn" :class="{ following: isFollowing }" @click="toggleFollow">
        <i :class="isFollowing ? 'fas fa-check' : 'fas fa-plus'"></i>
        {{ isFollowing ? '已关注' : '关注' }}
      </button>
      <button class="action-btn message-btn" @click="sendMessage">
        <i class="fas fa-envelope"></i> 私信
      </button>
      <button class="action-btn more-btn" @click="showMoreOptions">
        <i class="fas fa-ellipsis-h"></i>
      </button>
    </div>

    <!-- 用户成就徽章 -->
    <div class="user-achievements" v-if="user.achievements && user.achievements.length">
      <div class="achievements-title">
        <i class="fas fa-medal"></i> 成就徽章
      </div>
      <div class="achievements-list">
        <div v-for="achievement in user.achievements" :key="achievement.id" class="achievement-item" :title="achievement.name">
          <i :class="achievement.icon" :style="{ color: achievement.color }"></i>
          <span class="achievement-name">{{ achievement.name }}</span>
        </div>
      </div>
    </div>

    <!-- 用户标签 -->
    <div class="user-tags" v-if="user.tags && user.tags.length">
      <div class="tags-title">
        <i class="fas fa-tags"></i> 个人标签
      </div>
      <div class="tags-list">
        <span v-for="tag in user.tags" :key="tag" class="tag-item">
          <i class="fas fa-hashtag"></i> {{ tag }}
        </span>
      </div>
    </div>

    <!-- 社交链接 -->
    <div class="social-links" v-if="user.socialLinks && Object.keys(user.socialLinks).length">
      <div class="social-title">
        <i class="fas fa-share-alt"></i> 社交平台
      </div>
      <div class="social-list">
        <a v-if="user.socialLinks.weibo" :href="user.socialLinks.weibo" target="_blank" class="social-link weibo">
          <i class="fab fa-weibo"></i>
        </a>
        <a v-if="user.socialLinks.github" :href="user.socialLinks.github" target="_blank" class="social-link github">
          <i class="fab fa-github"></i>
        </a>
        <a v-if="user.socialLinks.zhihu" :href="user.socialLinks.zhihu" target="_blank" class="social-link zhihu">
          <i class="fab fa-zhihu"></i>
        </a>
        <a v-if="user.socialLinks.bilibili" :href="user.socialLinks.bilibili" target="_blank" class="social-link bilibili">
          <i class="fab fa-bilibili"></i>
        </a>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'

const props = defineProps({
  user: {
    type: Object,
    required: true,
    default: () => ({
      id: 0,
      name: '',
      avatar: '',
      coverImage: '',
      bio: '',
      level: 1,
      isVip: false,
      isVerified: false,
      isOnline: false,
      followers: 0,
      following: 0,
      postCount: 0,
      likeCount: 0,
      joinDate: '',
      lastActive: '',
      location: '',
      achievements: [],
      tags: [],
      socialLinks: {}
    })
  },
  compact: {
    type: Boolean,
    default: false
  },
  isOwnProfile: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['follow', 'unfollow', 'message', 'edit'])

const router = useRouter()
const isFollowing = ref(props.user.isFollowing || false)

const formatNumber = (num) => {
  if (!num) return '0'
  if (num >= 10000) return `${(num / 10000).toFixed(1)}w`
  if (num >= 1000) return `${(num / 1000).toFixed(1)}k`
  return num.toString()
}

const formatJoinDate = (date) => {
  if (!date) return '未知'
  const d = new Date(date)
  return `${d.getFullYear()}年${d.getMonth() + 1}月`
}

const formatLastActive = (date) => {
  if (!date) return '未知'
  const now = new Date()
  const last = new Date(date)
  const diff = now - last
  const hours = Math.floor(diff / (1000 * 60 * 60))

  if (hours < 1) return '刚刚'
  if (hours < 24) return `${hours}小时前`
  if (hours < 48) return '昨天'
  return `${Math.floor(hours / 24)}天前`
}

const toggleFollow = () => {
  isFollowing.value = !isFollowing.value
  emit(isFollowing.value ? 'follow' : 'unfollow', props.user.id)
}

const sendMessage = () => {
  emit('message', props.user.id)
}

const editProfile = () => {
  emit('edit')
}

const showMoreOptions = () => {
  // 显示更多选项菜单
  console.log('显示更多选项')
}

const goToFollowers = () => {
  router.push(`/profile/${props.user.id}/followers`)
}

const goToFollowing = () => {
  router.push(`/profile/${props.user.id}/following`)
}

const goToPosts = () => {
  router.push(`/profile/${props.user.id}/posts`)
}

const goToLikes = () => {
  router.push(`/profile/${props.user.id}/likes`)
}
</script>

<style scoped src="./UserInfoCard.css"></style>