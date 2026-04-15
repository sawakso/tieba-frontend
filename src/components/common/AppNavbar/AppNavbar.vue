<template>
  <nav class="app-navbar">
    <div class="navbar-container">
      <!-- 左侧 Logo -->
      <div class="navbar-left">
        <div class="logo" @click="goHome">贴吧</div>
      </div>

      <!-- 中间搜索框 -->
      <div class="navbar-center">
        <div class="search-wrapper">
          <span class="search-icon">🔍</span>
          <input
              type="text"
              v-model="searchKeyword"
              placeholder="搜索你感兴趣的内容..."
              class="search-input"
              @keyup.enter="handleSearch"
          />
        </div>
      </div>

      <!-- 右侧操作区 -->
      <div class="navbar-right">
        <button class="action-btn post-btn" @click="handlePostClick">
          <span class="btn-icon">✍️</span>
          <span class="btn-text">发帖</span>
        </button>

        <!-- 消息按钮 -->
        <div class="action-icon" @click="goToChat">
          <span class="icon">💬</span>
          <span v-if="unreadMessageCount > 0" class="badge">{{ unreadMessageCount > 99 ? '99+' : unreadMessageCount }}</span>
        </div>

        <!-- 通知按钮 -->
        <div class="action-icon" @click="goToNotifications">
          <span class="icon">🔔</span>
          <span v-if="unreadNotificationCount > 0" class="badge">{{ unreadNotificationCount > 99 ? '99+' : unreadNotificationCount }}</span>
        </div>

        <!-- 个人主页 - 基于 token 显示不同内容 -->
        <div class="user-area" @click="goToProfile">
          <!-- 已登录：显示头像 -->
          <div v-if="isLoggedIn" class="user-avatar">
            <img :src="userAvatar || defaultAvatar" class="avatar-img" />
          </div>
          <!-- 未登录：显示登录按钮 -->
          <div v-else class="login-btn">
            <span class="login-icon">👤</span>
            <span class="login-text">登录</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 发帖弹窗 -->
    <PostModal
        :visible="showPostModal"
        @close="showPostModal = false"
        @success="handlePostSuccess"
    />

    <!-- 登录弹窗 -->
    <LoginModal
        v-model:visible="showLoginModal"
        @success="handleLoginSuccess"
    />
  </nav>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import PostModal from '@/components/common/PostModal/PostModal.vue'
import LoginModal from '@/components/LoginModal/LoginModal.vue'

const router = useRouter()
const userStore = useUserStore()

// 响应式数据
const searchKeyword = ref('')
const unreadMessageCount = ref(0)
const unreadNotificationCount = ref(0)
const showPostModal = ref(false)
const showLoginModal = ref(false)
const defaultAvatar = '/src/assets/images/default-avatar.png'
const userAvatar = ref('')

// ⭐ 基于 Token 判断是否登录
const isLoggedIn = computed(() => {
  return !!userStore.token && userStore.token.length > 0
})

// 获取当前用户信息（从 store）
const currentUser = computed(() => userStore.userInfo)

// 监听登录状态变化，更新头像和未读消息
watch(isLoggedIn, (newVal) => {
  if (newVal) {
    // 登录了，获取用户信息
    getUserAvatar()
    fetchUnreadMessages()
    fetchUnreadNotifications()
  } else {
    // 退出了，清空数据
    userAvatar.value = ''
    unreadMessageCount.value = 0
    unreadNotificationCount.value = 0
  }
})

// 获取用户头像
const getUserAvatar = () => {
  if (isLoggedIn.value && currentUser.value?.avatar) {
    userAvatar.value = currentUser.value.avatar
  } else {
    userAvatar.value = ''
  }
}

// 获取未读消息数量
const fetchUnreadMessages = async () => {
  if (!isLoggedIn.value) return

  try {
    // TODO: 调用你的消息API
    // const res = await getUnreadMessageCount()
    // unreadMessageCount.value = res.data.count

    // 模拟数据
    unreadMessageCount.value = 3
  } catch (error) {
    console.error('获取未读消息失败:', error)
  }
}

// 获取未读通知数量
const fetchUnreadNotifications = async () => {
  if (!isLoggedIn.value) return

  try {
    // TODO: 调用你的通知API
    // const res = await getUnreadNotificationCount()
    // unreadNotificationCount.value = res.data.count

    // 模拟数据
    unreadNotificationCount.value = 2
  } catch (error) {
    console.error('获取未读通知失败:', error)
  }
}

// 跳转首页
const goHome = () => {
  router.push('/')
}

// 搜索处理
const handleSearch = () => {
  if (searchKeyword.value.trim()) {
    router.push(`/search?q=${encodeURIComponent(searchKeyword.value)}`)
  }
}

// 跳转到消息页面（基于 Token 判断）
const goToChat = () => {
  if (isLoggedIn.value) {
    router.push('/chat')
  } else {
    showLoginModal.value = true
  }
}

// ⭐ 跳转到通知页面（基于 Token 判断）
const goToNotifications = () => {
  if (isLoggedIn.value) {
    router.push('/notifications')
  } else {
    showLoginModal.value = true
  }
}

// ⭐ 跳转到个人主页（基于 Token 判断）
const goToProfile = () => {
  if (isLoggedIn.value) {
    // 已登录：跳转到个人主页
    const userId = currentUser.value?.id
    if (userId) {
      router.push(`/profile/${userId}`)
    } else {
      // 如果没有用户ID，先获取用户信息
      userStore.fetchCurrentUser().then(() => {
        if (currentUser.value?.id) {
          router.push(`/profile/${currentUser.value.id}`)
        } else {
          showLoginModal.value = true
        }
      })
    }
  } else {
    // 未登录：打开登录弹窗
    showLoginModal.value = true
  }
}

// ⭐ 发帖前检查登录（基于 Token 判断）
const handlePostClick = () => {
  if (isLoggedIn.value) {
    showPostModal.value = true
  } else {
    showLoginModal.value = true
  }
}

// 发帖成功回调
const handlePostSuccess = (data) => {
  console.log('发帖成功:', data)
  if (data.id) {
    router.push(`/post/${data.id}`)
  }
}

// ⭐ 登录成功回调
const handleLoginSuccess = () => {
  console.log('登录成功，更新用户信息')
  // 刷新用户信息
  getUserAvatar()
  fetchUnreadMessages()
  fetchUnreadNotifications()
  // 可以刷新当前页面数据
}

// 初始化
onMounted(() => {
  // 如果已登录，获取用户信息
  if (isLoggedIn.value) {
    getUserAvatar()
    fetchUnreadMessages()
    fetchUnreadNotifications()

    // 如果 store 中有 token 但没有用户信息，尝试获取
    if (!currentUser.value && userStore.token) {
      userStore.fetchCurrentUser()
    }
  }
})
</script>

<style scoped src="./AppNavbar.css"></style>