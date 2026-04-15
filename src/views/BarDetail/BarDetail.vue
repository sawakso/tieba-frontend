<template>
  <div class="bar-detail">
    <!-- 加载状态 -->
    <div v-if="barsStore.loading && !barsStore.currentBar" class="loading-state">
      <div class="loading-spinner"></div>
      <span>加载中...</span>
    </div>

    <!-- 错误状态 -->
    <div v-else-if="barsStore.error" class="error-state">
      <span>{{ barsStore.error }}</span>
      <button @click="loadBarDetail" class="retry-btn">重试</button>
    </div>

    <!-- 正常内容 -->
    <template v-else-if="barsStore.currentBar">
      <!-- 吧头部信息 -->
      <div class="bar-header">
        <div class="bar-info">
          <img
              :src="getAvatarUrl(barsStore.currentBar.logo)"
              :alt="barsStore.currentBar.name"
              class="bar-avatar"
              @error="handleImageError"
          />
          <div class="bar-title">
            <h1>{{ barsStore.currentBar.name }}</h1>
            <p class="bar-desc">{{ barsStore.currentBar.description || '暂无简介' }}</p>
            <div class="bar-stats">
              <span class="stat-item">
                成员 {{ formatNumber(barsStore.currentBar.memberCount || 0) }}
              </span>
              <span class="stat-item">
                帖子 {{ formatNumber(barsStore.currentBar.postCount || 0) }}
              </span>
            </div>
          </div>
        </div>
        <div class="bar-actions">
          <button
              class="join-btn"
              :class="{ joined: isJoined }"
              @click="handleJoinBar"
          >
            {{ isJoined ? '已加入' : '+ 加入吧' }}
          </button>
          <button class="post-btn" @click="handleCreatePost">发帖</button>
        </div>
      </div>

      <!-- 吧内容区域 -->
      <div class="bar-content">
        <!-- 左侧帖子列表 -->
        <div class="posts-section">
          <div class="posts-header">
            <h2>帖子列表</h2>
            <div class="posts-sort">
              <span
                  :class="{ active: sortType === 'hot' }"
                  @click="changeSortType('hot')"
              >热门</span>
              <span
                  :class="{ active: sortType === 'new' }"
                  @click="changeSortType('new')"
              >最新</span>
            </div>
          </div>

          <!-- 使用 PostCard 组件渲染帖子列表 -->
          <div v-if="barsStore.barPosts.length > 0" class="posts-list">
            <PostCard
                v-for="post in barsStore.barPosts"
                :key="post.id"
                :post="post"
                @click="goToPost(post.id)"
            />
          </div>

          <!-- 空状态 -->
          <div v-else-if="!barsStore.loading" class="empty-state">
            <p>暂无帖子</p>
            <button @click="handleCreatePost">发布第一个帖子</button>
          </div>

          <!-- 加载更多 -->
          <div v-if="barsStore.hasMorePosts" class="load-more">
            <button @click="loadMorePosts" :disabled="loadingMore">
              {{ loadingMore ? '加载中...' : '加载更多' }}
            </button>
          </div>

          <!-- 没有更多 -->
          <div v-else-if="barsStore.barPosts.length > 0" class="no-more">
            没有更多了
          </div>
        </div>

        <!-- 右侧信息栏 -->
        <div class="sidebar-section">
          <div class="sidebar-card">
            <h3>吧信息</h3>
            <div class="info-item">
              <span>创建时间</span>
              <span>{{ formatDate(barsStore.currentBar.createTime) }}</span>
            </div>
            <div class="info-item">
              <span>吧主</span>
              <span>ID: {{ barsStore.currentBar.creatorId }}</span>
            </div>
            <div class="info-item" v-if="barsStore.currentBar.categoryId">
              <span>分类ID</span>
              <span>{{ barsStore.currentBar.categoryId }}</span>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useBarsStore } from '@/stores/bars'
import PostCard from '@/components/PostCard/PostCard.vue'  // 导入 PostCard 组件
import { ElMessage } from 'element-plus'

const route = useRoute()
const router = useRouter()
const barsStore = useBarsStore()

// 本地状态
const sortType = ref('new')
const currentPage = ref(1)
const pageSize = ref(10)
const loadingMore = ref(false)
const isJoined = ref(false)

// 加载吧详情
const loadBarDetail = async () => {
  const barId = route.params.id
  if (!barId) {
    barsStore.error = '吧ID不存在'
    return
  }

  currentPage.value = 1
  sortType.value = 'new'

  barsStore.clearCurrentBar()
  await barsStore.fetchBarDetail(barId)

  if (barsStore.currentBar) {
    await loadPosts()
    await checkJoinStatus()
  }
}

// 加载帖子列表
const loadPosts = async () => {
  const barId = route.params.id

  await barsStore.fetchBarPosts(barId, {
    page: currentPage.value,
    size: pageSize.value,
    sort: sortType.value
  })
}

// 加载更多
const loadMorePosts = async () => {
  if (loadingMore.value || !barsStore.hasMorePosts) return

  loadingMore.value = true
  currentPage.value++

  try {
    await loadPosts()
  } finally {
    loadingMore.value = false
  }
}

// 切换排序
const changeSortType = (type) => {
  if (sortType.value === type) return
  sortType.value = type
  currentPage.value = 1
  loadPosts()
}

// 检查加入状态
const checkJoinStatus = async () => {
  // TODO
}

// 处理加入/退出吧
const handleJoinBar = async () => {
  ElMessage.success(isJoined.value ? '已退出该吧' : '成功加入该吧')
  isJoined.value = !isJoined.value
}

// 跳转到发帖页面
const handleCreatePost = () => {
  router.push(`/post/create?barId=${route.params.id}`)
}

// 跳转到帖子详情
const goToPost = (postId) => {
  router.push(`/post/${postId}`)
}

// 工具函数
const getAvatarUrl = (logo) => {
  if (!logo) return '/src/assets/images/default-avatar.png'
  if (logo.startsWith('http')) return logo
  return `/src/assets/images/${logo}`
}

const handleImageError = (e) => {
  e.target.src = '/src/assets/images/default-avatar.png'
}

const formatNumber = (num) => {
  if (!num) return '0'
  if (num >= 10000) return (num / 10000).toFixed(1) + 'w'
  if (num >= 1000) return (num / 1000).toFixed(1) + 'k'
  return num.toString()
}

const formatDate = (date) => {
  if (!date) return '未知'
  return new Date(date).toLocaleDateString()
}

// 监听路由变化
watch(() => route.params.id, (newId, oldId) => {
  if (newId && newId !== oldId) {
    loadBarDetail()
  }
})

// 初始化
onMounted(() => {
  loadBarDetail()
})
</script>

<style scoped src="./BarDetail.css"></style>