<template>
  <div
      class="left-sidebar"
      :class="{ collapsed: isCollapsed }"
      @mouseenter="hover = true"
      @mouseleave="hover = false"
  >
    <div class="sidebar-inner">
      <!-- 展开/收缩按钮 -->
      <button @click="toggleExpand" class="toggle-btn">
        {{ alwaysExpanded ? '收起' : '展开' }}
      </button>

      <!-- 导航菜单 -->
      <div class="nav-menu">
        <div
            v-for="item in navItems"
            :key="item.id"
            class="nav-item"
            :class="{ active: item.active }"
        >
          <i class="nav-icon" :class="item.icon"></i>
          <span class="nav-text">{{ item.text }}</span>
        </div>
      </div>

      <!-- 加载状态 -->
      <div v-if="loading" class="loading-state">
        <span>加载中...</span>
      </div>

      <!-- 错误状态 -->
      <div v-else-if="error" class="error-state">
        <span>{{ error }}</span>
      </div>

      <!-- 显示吧数据 -->
      <div v-else class="section" v-for="section in sections" :key="section.id">
        <div class="section-header">
          <span class="section-title">{{ section.title }}</span>
          <i class="toggle-icon">{{ section.icon }}</i>
        </div>
        <div class="section-content">
          <div class="forum-item"
               v-for="forum in section.forums"
               :key="forum.id"
               @click="goBar(forum.id)">
            <img
                class="forum-avatar"
                :src="getAvatarUrl(forum.icon)"
                :alt="forum.name"
                @error="handleImageError"
            />
            <span class="forum-name">{{ forum.name }}</span>
            <span class="forum-stats" v-if="!isCollapsed">
              {{ formatNumber(forum.memberCount) }}成员
            </span>
          </div>
        </div>
      </div>

      <!-- 更多按钮 -->
      <div class="more-btn" v-if="!loading && !error && bars.length > 0">更多</div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import axios from 'axios'
import { getBarsPage } from '@/api/bars.js'
import { useRouter } from 'vue-router'


const hover = ref(false)
const alwaysExpanded = ref(false)
const loading = ref(false)
const error = ref('')
const router = useRouter()

const isCollapsed = computed(() => !alwaysExpanded.value && !hover.value)
const toggleExpand = () => {
  alwaysExpanded.value = !alwaysExpanded.value
}

// 👉 吧数据
const bars = ref([])
const goBar = (id) => {
  router.push(`/bar/${id}`)
}
// 导航菜单项
const navItems = ref([
  { id: 1, text: '首页', icon: 'icon-home', active: true },
  { id: 2, text: '推荐', icon: 'icon-recommend', active: false },
  { id: 3, text: '关注', icon: 'icon-follow', active: false },
  { id: 4, text: '消息', icon: 'icon-message', active: false }
])

// 区块配置
const sections = computed(() => {
  if (bars.value.length === 0) return []

  // 按成员数排序
  const sortedBars = [...bars.value].sort((a, b) => b.memberCount - a.memberCount)
  const hotBars = sortedBars.slice(0, 3)
  const newBars = sortedBars.slice(3, 6)
  const recommendBars = sortedBars.slice(6, 10)

  return [
    {
      id: 1,
      title: '🔥 热门推荐',
      icon: '▼',
      forums: hotBars
    },
    {
      id: 2,
      title: '📝 最新讨论',
      icon: '▼',
      forums: newBars
    },
    {
      id: 3,
      title: '✨ 猜你喜欢',
      icon: '▼',
      forums: recommendBars
    }
  ].filter(section => section.forums && section.forums.length > 0)
})

// 获取头像URL
const getAvatarUrl = (icon) => {
  if (!icon) return '/default-avatar.png'
  if (icon.startsWith('http')) return icon
  return `/icons/${icon}`
}

// 处理图片加载失败，避免无限请求
const handleImageError = (e) => {
  // 如果已经处理过，就不再重新赋值
  if (e.target.dataset.errorHandled) return
  e.target.dataset.errorHandled = true
  e.target.src = '/default-avatar.png'
}

// 格式化数字
const formatNumber = (num) => {
  if (!num) return '0'
  if (num >= 10000) {
    return (num / 10000).toFixed(1) + 'w'
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'k'
  }
  return num.toString()
}

// 加载吧数据
const loadBars = async () => {
  loading.value = true
  error.value = ''

  try {
    // 根据后端返回格式，Result.ok() 返回的是 { code: 200, data: xxx, msg: 'success' }
    // 或者可能是 { success: true, data: xxx }
    const res = await axios.get('/api/bars/page', {
      params: {
        page: 1,
        size: 10
      }
    })

    console.log('API响应:', res.data)

    // 处理不同的响应格式
    if (res.data) {
      // 格式1: { code: 200, data: { records: [], total: 0 } }
      if (res.data.code === 200 && res.data.data) {
        if (res.data.data.records) {
          bars.value = res.data.data.records
        } else if (Array.isArray(res.data.data)) {
          bars.value = res.data.data
        } else {
          bars.value = []
        }
      }
      // 格式2: { success: true, data: { records: [] } }
      else if (res.data.success && res.data.data) {
        if (res.data.data.records) {
          bars.value = res.data.data.records
        } else if (Array.isArray(res.data.data)) {
          bars.value = res.data.data
        } else {
          bars.value = []
        }
      }
      // 格式3: 直接返回数组
      else if (Array.isArray(res.data)) {
        bars.value = res.data
      }
      // 格式4: 直接返回分页对象
      else if (res.data.records) {
        bars.value = res.data.records
      }
      else {
        console.error('未知的数据格式:', res.data)
        error.value = '数据格式错误'
        bars.value = []
      }
    }

    if (bars.value.length === 0) {
      console.log('没有获取到数据')
    } else {
      console.log('加载吧数据成功:', bars.value.length)
    }

  } catch (err) {
    console.error('请求失败:', err)
    error.value = err.message || '加载失败，请稍后重试'
    bars.value = []
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadBars()
})
</script>

<style scoped src="./LeftSidebar.css">

</style>