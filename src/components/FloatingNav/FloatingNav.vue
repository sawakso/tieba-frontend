<template>
  <div class="floating-nav" :class="{ expanded: isExpanded, 'show-back': showBackButton }">
    <!-- 展开按钮（悬浮球） -->
    <div class="floating-trigger" @click="toggleExpand" :class="{ active: isExpanded }">
      <i class="fas fa-compass"></i>
      <span class="trigger-text" v-if="isExpanded">快捷导航</span>
    </div>

    <!-- 导航菜单 -->
    <transition name="slide-fade">
      <div class="floating-menu" v-if="isExpanded">
        <div class="menu-header">
          <h3>快捷导航</h3>
          <button class="close-btn" @click="toggleExpand">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <div class="menu-items">
          <div class="menu-item" @click="openAccountManagement" v-if="isLoggedIn">
            <div class="item-icon">
              <i class="fas fa-user-cog"></i>
            </div>
            <div class="item-info">
              <div class="item-title">账户管理</div>
              <div class="item-desc">修改密码、编辑资料</div>
            </div>
          </div>

          <!-- 发布帖子（仅登录后显示） -->
          <div class="menu-item" @click="createPost" v-if="isLoggedIn">
            <div class="item-icon">
              <i class="fas fa-pen-fancy"></i>
            </div>
            <div class="item-info">
              <div class="item-title">发布帖子</div>
              <div class="item-desc">快速发布新帖子</div>
            </div>
          </div>

          <!-- 回到顶部 -->
          <div class="menu-item" @click="scrollToTop" v-if="showScrollTop">
            <div class="item-icon">
              <i class="fas fa-arrow-up"></i>
            </div>
            <div class="item-info">
              <div class="item-title">回到顶部</div>
              <div class="item-desc">快速返回页面顶部</div>
            </div>
          </div>

          <!-- 我的收藏（仅登录后显示） -->
          <div class="menu-item" @click="goToFavorites" v-if="isLoggedIn">
            <div class="item-icon">
              <i class="fas fa-star"></i>
            </div>
            <div class="item-info">
              <div class="item-title">我的收藏</div>
              <div class="item-desc">查看收藏的帖子</div>
            </div>
          </div>

          <!-- 聊天（仅登录后显示） -->
          <div class="menu-item" @click="goToChat" v-if="isLoggedIn">
            <div class="item-icon">
              <i class="fas fa-comments"></i>
            </div>
            <div class="item-info">
              <div class="item-title">聊天</div>
              <div class="item-desc">与好友在线聊天</div>
            </div>
          </div>

          <!-- 返回首页 -->
          <div class="menu-item" @click="goHome">
            <div class="item-icon">
              <i class="fas fa-home"></i>
            </div>
            <div class="item-info">
              <div class="item-title">返回首页</div>
              <div class="item-desc">回到贴吧首页</div>
            </div>
          </div>

          <!-- 返回上一级 -->
          <div class="menu-item" @click="goBack" v-if="showBackButton">
            <div class="item-icon">
              <i class="fas fa-arrow-left"></i>
            </div>
            <div class="item-info">
              <div class="item-title">返回上一级</div>
              <div class="item-desc">回到上一个页面</div>
            </div>
          </div>

          <!-- 登录 / 退出登录 -->
          <div class="menu-item" :class="{ 'logout-item': isLoggedIn }" @click="handleAuthAction">
            <div class="item-icon">
              <i :class="isLoggedIn ? 'fas fa-sign-out-alt' : 'fas fa-sign-in-alt'"></i>
            </div>
            <div class="item-info">
              <div class="item-title">{{ isLoggedIn ? '退出登录' : '登录' }}</div>
              <div class="item-desc">{{ isLoggedIn ? '退出当前账号' : '立即登录享受更多功能' }}</div>
            </div>
          </div>
        </div>

        <!-- 当前页面信息 -->
        <div class="menu-footer">
          <div class="page-info">
            <i class="fas fa-map-marker-alt"></i>
            <span>{{ currentPageName }}</span>
          </div>
          <div class="progress-bar" v-if="scrollProgress > 0">
            <div class="progress-fill" :style="{ width: scrollProgress + '%' }"></div>
          </div>
        </div>
      </div>
    </transition>

    <!-- 退出登录确认弹窗 -->
    <div v-if="showLogoutConfirm" class="logout-confirm-overlay" @click="closeLogoutConfirm">
      <div class="logout-confirm-dialog" @click.stop>
        <div class="confirm-header">
          <i class="fas fa-question-circle"></i>
          <h3>确认退出</h3>
        </div>
        <div class="confirm-body">
          <p>确定要退出登录吗？</p>
        </div>
        <div class="confirm-footer">
          <button class="cancel-btn" @click="closeLogoutConfirm">取消</button>
          <button class="confirm-btn" @click="confirmLogout">确认退出</button>
        </div>
      </div>
    </div>

    <!-- 登录弹窗 -->
    <LoginModal
        v-model:visible="showLoginModal"
        @success="handleLoginSuccess"
    />

    <!-- 全局发帖弹窗 -->
    <PostModal
        :visible="showPostModal"
        @close="closePostModal"
        @success="handlePostSuccess"
    />

    <!-- 账户管理弹窗 -->
    <AccountManagement
        v-model:visible="showAccountManagement"
        @success="handleAccountSuccess"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user'
import PostModal from '@/components/common/PostModal/PostModal.vue'
import AccountManagement from '@/components/common/AccountManagement/AccountManagement.vue'
import LoginModal from '@/components/LoginModal/LoginModal.vue'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const isExpanded = ref(false)
const showScrollTop = ref(false)
const scrollProgress = ref(0)
const showPostModal = ref(false)
const showLogoutConfirm = ref(false)
const showAccountManagement = ref(false)
const showLoginModal = ref(false)

// 使用 userStore 的 isLoggedIn getter
const isLoggedIn = computed(() => userStore.isLoggedIn)

// 是否显示返回上一级按钮
const showBackButton = computed(() => {
  return window.history.length > 1
})

// 当前页面名称
const currentPageName = computed(() => {
  const pageNames = {
    '/': '首页',
    '/post': '帖子详情',
    '/profile': '个人主页',
    '/chat': '聊天'
  }

  for (const [path, name] of Object.entries(pageNames)) {
    if (route.path.startsWith(path)) {
      return name
    }
  }
  return '贴吧'
})

// 统一处理登录/退出登录点击
const handleAuthAction = () => {
  if (isLoggedIn.value) {
    // 已登录：显示退出确认弹窗
    isExpanded.value = false
    showLogoutConfirm.value = true
  } else {
    // 未登录：打开登录弹窗
    isExpanded.value = false
    showLoginModal.value = true
  }
}

// 登录成功回调
const handleLoginSuccess = () => {
  console.log('登录成功')
  showLoginModal.value = false
  // 可以刷新用户状态等
}

// 打开账户管理
const openAccountManagement = () => {
  showAccountManagement.value = true
  isExpanded.value = false
}

// 处理账户操作成功
const handleAccountSuccess = (data) => {
  console.log('账户操作成功:', data)
  if (data.type === 'password') {
    setTimeout(() => {
      userStore.logout()
      showAccountManagement.value = false
    }, 1500)
  }
}

// 切换展开/收起
const toggleExpand = () => {
  isExpanded.value = !isExpanded.value
}

// 返回上一级
const goBack = () => {
  router.back()
  isExpanded.value = false
}

// 返回首页
const goHome = () => {
  router.push('/')
  isExpanded.value = false
}

// 回到顶部
const scrollToTop = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' })
  isExpanded.value = false
}

// 发布帖子 - 打开弹窗
const createPost = () => {
  if (!isLoggedIn.value) {
    showLoginModal.value = true
    isExpanded.value = false
    return
  }
  showPostModal.value = true
  isExpanded.value = false
}

// 关闭发帖弹窗
const closePostModal = () => {
  showPostModal.value = false
}

// 发帖成功回调
const handlePostSuccess = (data) => {
  console.log('发帖成功:', data)
}

// 跳转到我的收藏
const goToFavorites = () => {
  if (!isLoggedIn.value) {
    showLoginModal.value = true
    isExpanded.value = false
    return
  }
  router.push('/favorites')
  isExpanded.value = false
}

// 跳转到聊天
const goToChat = () => {
  if (!isLoggedIn.value) {
    showLoginModal.value = true
    isExpanded.value = false
    return
  }
  router.push('/chat')
  isExpanded.value = false
}

// 关闭退出确认弹窗
const closeLogoutConfirm = () => {
  showLogoutConfirm.value = false
}

// 确认退出登录
const confirmLogout = async () => {
  try {
    await userStore.logout()
    console.log('退出登录成功')
    showLogoutConfirm.value = false
    router.push('/')
  } catch (error) {
    console.error('退出登录失败:', error)
    userStore.token = ''
    userStore.userInfo = null
    localStorage.removeItem('token')
    localStorage.removeItem('userInfo')
    sessionStorage.removeItem('token')
    sessionStorage.removeItem('userInfo')
    showLogoutConfirm.value = false
    router.push('/')
  }
}

// 监听滚动事件
const handleScroll = () => {
  const scrollTop = window.pageYOffset || document.documentElement.scrollTop
  const scrollHeight = document.documentElement.scrollHeight - window.innerHeight
  showScrollTop.value = scrollTop > 300
  scrollProgress.value = (scrollTop / scrollHeight) * 100
}

// 点击外部关闭菜单
const handleClickOutside = (event) => {
  const floatingNav = document.querySelector('.floating-nav')
  if (floatingNav && !floatingNav.contains(event.target) && isExpanded.value) {
    isExpanded.value = false
  }
}

// ESC 关闭菜单
const handleKeydown = (event) => {
  if (event.key === 'Escape' && isExpanded.value) {
    isExpanded.value = false
  }
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll)
  document.addEventListener('click', handleClickOutside)
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
  document.removeEventListener('click', handleClickOutside)
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<style scoped src="./FloatingNav.css"></style>