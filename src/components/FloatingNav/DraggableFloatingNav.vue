<template>
  <div
      class="draggable-floating-nav"
      :class="{ expanded: isExpanded, dragging: isDragging }"
      :style="positionStyle"
      @mousedown="startDrag"
      @touchstart="startDrag"
  >
    <!-- 悬浮球 -->
    <div class="floating-ball" @click.stop="toggleExpand">
      <i class="fas fa-compass"></i>
      <span class="badge" v-if="hasNotification">!</span>
    </div>

    <!-- 拖拽提示 -->
    <div class="drag-tip" v-if="showDragTip">
      <i class="fas fa-arrows-alt"></i>
      可拖拽移动
    </div>

    <!-- 展开的菜单 -->
    <transition name="slide-fade">
      <div class="nav-menu" v-show="isExpanded" @click.stop>
        <div class="menu-header">
          <div class="header-icon">
            <i class="fas fa-compass"></i>
          </div>
          <div class="header-text">
            <h4>快捷导航</h4>
            <p>快速跳转</p>
          </div>
          <button class="close-icon" @click="toggleExpand">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <div class="menu-body">
          <!-- 常用操作 -->
          <div class="menu-section">
            <div class="section-title">常用操作</div>
            <div class="menu-grid">
              <div class="grid-item" @click="goBack">
                <i class="fas fa-arrow-left"></i>
                <span>返回</span>
              </div>
              <div class="grid-item" @click="goHome">
                <i class="fas fa-home"></i>
                <span>首页</span>
              </div>
              <div class="grid-item" @click="scrollToTop">
                <i class="fas fa-arrow-up"></i>
                <span>顶部</span>
              </div>
              <div class="grid-item" @click="refreshPage">
                <i class="fas fa-sync-alt"></i>
                <span>刷新</span>
              </div>
            </div>
          </div>

          <!-- 快速入口 -->
          <div class="menu-section">
            <div class="section-title">快速入口</div>
            <div class="menu-list">
              <div class="list-item" @click="goToMessages">
                <i class="far fa-envelope"></i>
                <span>消息中心</span>
                <span class="badge" v-if="unreadCount">{{ unreadCount }}</span>
              </div>
              <div class="list-item" @click="goToNotifications">
                <i class="far fa-bell"></i>
                <span>通知提醒</span>
              </div>
              <div class="list-item" @click="goToFavorites">
                <i class="far fa-star"></i>
                <span>我的收藏</span>
              </div>
              <div class="list-item" @click="goToHistory">
                <i class="far fa-clock"></i>
                <span>浏览历史</span>
              </div>
            </div>
          </div>

          <!-- 快捷发布 -->
          <div class="menu-section">
            <div class="section-title">快捷发布</div>
            <div class="publish-actions">
              <button class="publish-btn" @click="createPost">
                <i class="fas fa-pen"></i>
                发布新帖
              </button>
              <button class="publish-btn" @click="quickShare">
                <i class="fas fa-share-alt"></i>
                分享页面
              </button>
            </div>
          </div>

          <!-- 位置重置按钮 -->
          <div class="menu-section">
            <button class="reset-btn" @click="resetPosition">
              <i class="fas fa-undo-alt"></i>
              重置悬浮窗位置
            </button>
          </div>
        </div>

        <!-- 页面信息 -->
        <div class="menu-footer">
          <div class="page-path">
            <i class="fas fa-map-marker-alt"></i>
            <span>{{ currentPath }}</span>
          </div>
          <div class="scroll-progress">
            <div class="progress-bar" :style="{ width: scrollProgress + '%' }"></div>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'

const router = useRouter()
const route = useRoute()

// 状态变量
const isExpanded = ref(false)
const isDragging = ref(false)
const scrollProgress = ref(0)
const unreadCount = ref(3)
const hasNotification = ref(true)
const showDragTip = ref(true)

// 拖拽相关变量
const dragStartX = ref(0)
const dragStartY = ref(0)
const positionX = ref(20)  // 距离右边距离
const positionY = ref(20)  // 距离底部距离
const isPositionRelative = ref(true) // true: 相对于右下角, false: 相对于左上角

// 窗口尺寸
const windowWidth = ref(window.innerWidth)
const windowHeight = ref(window.innerHeight)
const ballSize = 56 // 悬浮球大小

// 计算位置样式
const positionStyle = computed(() => {
  if (isPositionRelative.value) {
    // 相对于右下角定位
    return {
      bottom: `${positionY.value}px`,
      right: `${positionX.value}px`,
      top: 'auto',
      left: 'auto'
    }
  } else {
    // 相对于左上角定位
    return {
      top: `${positionY.value}px`,
      left: `${positionX.value}px`,
      bottom: 'auto',
      right: 'auto'
    }
  }
})

// 当前页面路径
const currentPath = computed(() => {
  const paths = {
    '/': '首页 > 贴吧',
    '/post': '帖子详情',
    '/profile': '个人主页'
  }
  for (const [path, name] of Object.entries(paths)) {
    if (route.path.startsWith(path)) {
      return name
    }
  }
  return route.path
})

// 保存位置到 localStorage
const savePosition = () => {
  const positionData = {
    x: positionX.value,
    y: positionY.value,
    isRelative: isPositionRelative.value
  }
  localStorage.setItem('floatingNavPosition', JSON.stringify(positionData))
}

// 加载保存的位置
const loadPosition = () => {
  const saved = localStorage.getItem('floatingNavPosition')
  if (saved) {
    try {
      const position = JSON.parse(saved)
      positionX.value = position.x
      positionY.value = position.y
      isPositionRelative.value = position.isRelative
    } catch (e) {
      console.error('加载位置失败:', e)
    }
  }

  // 检查是否显示拖拽提示
  const tipShown = localStorage.getItem('dragTipShown')
  if (tipShown) {
    showDragTip.value = false
  } else {
    // 5秒后自动隐藏提示
    setTimeout(() => {
      showDragTip.value = false
      localStorage.setItem('dragTipShown', 'true')
    }, 5000)
  }
}

// 重置位置
const resetPosition = () => {
  positionX.value = 20
  positionY.value = 20
  isPositionRelative.value = true
  savePosition()
  isExpanded.value = false

  // 显示重置成功提示
  showResetSuccess()
}

// 显示重置成功提示
const showResetSuccess = () => {
  const tip = document.createElement('div')
  tip.textContent = '✓ 位置已重置'
  tip.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: rgba(0, 0, 0, 0.8);
    color: white;
    padding: 12px 24px;
    border-radius: 40px;
    font-size: 14px;
    z-index: 10000;
    animation: fadeOut 2s ease forwards;
  `
  document.body.appendChild(tip)
  setTimeout(() => tip.remove(), 2000)
}

// 开始拖拽
const startDrag = (e) => {
  // 如果点击的是菜单内部，不启动拖拽
  if (e.target.closest('.nav-menu')) return

  e.preventDefault()
  isDragging.value = true

  // 获取初始鼠标/触摸位置
  const clientX = e.clientX || (e.touches && e.touches[0].clientX)
  const clientY = e.clientY || (e.touches && e.touches[0].clientY)

  dragStartX.value = clientX
  dragStartY.value = clientY

  // 获取当前元素的位置信息
  const element = e.currentTarget
  const rect = element.getBoundingClientRect()

  // 记录初始位置
  if (isPositionRelative.value) {
    // 从右下角位置转换为绝对位置
    positionX.value = windowWidth.value - rect.right
    positionY.value = windowHeight.value - rect.bottom
  } else {
    positionX.value = rect.left
    positionY.value = rect.top
  }

  // 添加全局事件监听
  document.addEventListener('mousemove', onDrag)
  document.addEventListener('mouseup', stopDrag)
  document.addEventListener('touchmove', onDrag)
  document.addEventListener('touchend', stopDrag)

  // 添加拖拽时的样式
  document.body.style.userSelect = 'none'
}

// 拖拽中
const onDrag = (e) => {
  if (!isDragging.value) return

  e.preventDefault()

  const clientX = e.clientX || (e.touches && e.touches[0].clientX)
  const clientY = e.clientY || (e.touches && e.touches[0].clientY)

  const deltaX = dragStartX.value - clientX
  const deltaY = dragStartY.value - clientY

  let newX = positionX.value + deltaX
  let newY = positionY.value + deltaY

  // 边界检测
  const maxX = windowWidth.value - ballSize - 10
  const maxY = windowHeight.value - ballSize - 10
  const minX = 10
  const minY = 10

  newX = Math.max(minX, Math.min(maxX, newX))
  newY = Math.max(minY, Math.min(maxY, newY))

  // 判断应该使用哪种定位方式
  // 如果拖拽到靠近边缘，切换定位方式以获得更好的体验
  const useRelative = newX > windowWidth.value / 2

  if (useRelative !== isPositionRelative.value) {
    // 切换定位方式
    if (useRelative) {
      // 转换为右下角定位
      newX = windowWidth.value - newX - ballSize
    } else {
      // 转换为左上角定位
      newX = windowWidth.value - newX - ballSize
    }
    isPositionRelative.value = useRelative
  }

  positionX.value = newX
  positionY.value = newY

  // 更新起始位置
  dragStartX.value = clientX
  dragStartY.value = clientY
}

// 停止拖拽
const stopDrag = () => {
  if (!isDragging.value) return

  isDragging.value = false

  // 保存位置
  savePosition()

  // 移除全局事件监听
  document.removeEventListener('mousemove', onDrag)
  document.removeEventListener('mouseup', stopDrag)
  document.removeEventListener('touchmove', onDrag)
  document.removeEventListener('touchend', stopDrag)

  // 恢复样式
  document.body.style.userSelect = ''
}

// 窗口大小改变时重新计算边界
const handleResize = () => {
  windowWidth.value = window.innerWidth
  windowHeight.value = window.innerHeight

  // 确保位置不超出边界
  const maxX = windowWidth.value - ballSize - 10
  const maxY = windowHeight.value - ballSize - 10
  const minX = 10
  const minY = 10

  let newX = positionX.value
  let newY = positionY.value

  if (isPositionRelative.value) {
    newX = Math.max(minX, Math.min(maxX, newX))
    newY = Math.max(minY, Math.min(maxY, newY))
  } else {
    newX = Math.max(minX, Math.min(maxX, newX))
    newY = Math.max(minY, Math.min(maxY, newY))
  }

  if (newX !== positionX.value || newY !== positionY.value) {
    positionX.value = newX
    positionY.value = newY
    savePosition()
  }
}

// 切换展开/收起
const toggleExpand = () => {
  isExpanded.value = !isExpanded.value
}

// 导航方法
const goBack = () => {
  router.back()
  isExpanded.value = false
}

const goHome = () => {
  router.push('/')
  isExpanded.value = false
}

const scrollToTop = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' })
  isExpanded.value = false
}

const refreshPage = () => {
  window.location.reload()
}

const createPost = () => {
  router.push('/create')
  isExpanded.value = false
}

const quickShare = () => {
  if (navigator.share) {
    navigator.share({
      title: document.title,
      url: window.location.href
    })
  } else {
    navigator.clipboard.writeText(window.location.href)
    alert('链接已复制到剪贴板')
  }
  isExpanded.value = false
}

const goToMessages = () => {
  router.push('/messages')
  isExpanded.value = false
}

const goToNotifications = () => {
  router.push('/notifications')
  isExpanded.value = false
}

const goToFavorites = () => {
  router.push('/favorites')
  isExpanded.value = false
}

const goToHistory = () => {
  router.push('/history')
  isExpanded.value = false
}

// 监听滚动
const handleScroll = () => {
  const scrollTop = window.pageYOffset || document.documentElement.scrollTop
  const scrollHeight = document.documentElement.scrollHeight - window.innerHeight
  scrollProgress.value = (scrollTop / scrollHeight) * 100
}

// 点击外部关闭菜单
const handleClickOutside = (event) => {
  const floatingNav = document.querySelector('.draggable-floating-nav')
  if (floatingNav && !floatingNav.contains(event.target) && isExpanded.value && !isDragging.value) {
    isExpanded.value = false
  }
}

// 键盘快捷键
const handleKeydown = (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key === 'h') {
    event.preventDefault()
    goHome()
  }
  if ((event.metaKey || event.ctrlKey) && event.key === 'r') {
    event.preventDefault()
    refreshPage()
  }
  if ((event.metaKey || event.ctrlKey) && event.key === 'n') {
    event.preventDefault()
    createPost()
  }
  if (event.key === 'Escape' && isExpanded.value) {
    isExpanded.value = false
  }
}

onMounted(() => {
  loadPosition()
  window.addEventListener('scroll', handleScroll)
  window.addEventListener('resize', handleResize)
  document.addEventListener('click', handleClickOutside)
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
  window.removeEventListener('resize', handleResize)
  document.removeEventListener('click', handleClickOutside)
  window.removeEventListener('keydown', handleKeydown)
  document.removeEventListener('mousemove', onDrag)
  document.removeEventListener('mouseup', stopDrag)
})
</script>

<style scoped>
.draggable-floating-nav {
  position: fixed;
  z-index: 1000;
  cursor: grab;
  transition: transform 0.1s ease;
}

.draggable-floating-nav:active {
  cursor: grabbing;
}

.draggable-floating-nav.dragging {
  cursor: grabbing;
  opacity: 0.9;
  transition: none;
}

/* 悬浮球 */
.floating-ball {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: grab;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
  transition: all 0.3s;
  position: relative;
}

.dragging .floating-ball {
  cursor: grabbing;
}

.floating-ball:hover {
  transform: scale(1.05);
  box-shadow: 0 8px 25px rgba(102, 126, 234, 0.5);
}

.floating-ball i {
  font-size: 1.5rem;
  pointer-events: none;
}

.badge {
  position: absolute;
  top: -5px;
  right: -5px;
  background: #ef4444;
  color: white;
  font-size: 0.7rem;
  padding: 2px 6px;
  border-radius: 20px;
  animation: pulse 2s infinite;
}

/* 拖拽提示 */
.drag-tip {
  position: absolute;
  top: -30px;
  left: 50%;
  transform: translateX(-50%);
  white-space: nowrap;
  background: rgba(0, 0, 0, 0.7);
  color: white;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 0.7rem;
  pointer-events: none;
  animation: fadeInOut 5s ease forwards;
}

/* 菜单面板 */
.nav-menu {
  position: absolute;
  bottom: 70px;
  right: 0;
  width: 340px;
  background: white;
  border-radius: 20px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
  overflow: hidden;
  animation: slideUp 0.3s ease;
  cursor: default;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes fadeInOut {
  0%, 100% {
    opacity: 0;
    transform: translateX(-50%) translateY(5px);
  }
  10%, 80% {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

@keyframes pulse {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.1);
  }
}

@keyframes fadeOut {
  0% {
    opacity: 1;
    transform: translate(-50%, -50%);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.9);
  }
}

/* 菜单头部 */
.menu-header {
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  gap: 12px;
  position: relative;
}

.header-icon {
  width: 48px;
  height: 48px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
}

.header-text h4 {
  margin: 0 0 4px 0;
  font-size: 1rem;
}

.header-text p {
  margin: 0;
  font-size: 0.7rem;
  opacity: 0.8;
}

.close-icon {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  border: none;
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.close-icon:hover {
  background: rgba(255, 255, 255, 0.3);
}

/* 菜单主体 */
.menu-body {
  padding: 16px;
  max-height: 400px;
  overflow-y: auto;
}

.menu-section {
  margin-bottom: 20px;
}

.section-title {
  font-size: 0.75rem;
  font-weight: 600;
  color: #94a3b8;
  margin-bottom: 12px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.menu-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.grid-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 10px;
  background: #f8fafc;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.grid-item:hover {
  background: #e0e7ff;
  transform: translateY(-2px);
}

.grid-item i {
  font-size: 1.2rem;
  color: #4f46e5;
}

.grid-item span {
  font-size: 0.7rem;
  color: #475569;
}

.menu-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.list-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s;
  position: relative;
}

.list-item:hover {
  background: #f8fafc;
  transform: translateX(4px);
}

.list-item i {
  width: 24px;
  color: #64748b;
}

.list-item span {
  flex: 1;
  font-size: 0.85rem;
  color: #1e293b;
}

.list-item .badge {
  position: static;
  background: #ef4444;
  font-size: 0.65rem;
  padding: 2px 6px;
}

.publish-actions {
  display: flex;
  gap: 12px;
}

.publish-btn {
  flex: 1;
  padding: 10px;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 0.85rem;
  transition: all 0.2s;
}

.publish-btn:first-child {
  background: linear-gradient(135deg, #2563eb, #4f46e5);
  color: white;
}

.publish-btn:last-child {
  background: #f1f5f9;
  color: #475569;
}

.publish-btn:hover {
  transform: translateY(-2px);
}

/* 重置按钮 */
.reset-btn {
  width: 100%;
  padding: 10px;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 0.85rem;
  color: #475569;
  transition: all 0.2s;
}

.reset-btn:hover {
  background: #e2e8f0;
  transform: translateY(-1px);
}

/* 菜单底部 */
.menu-footer {
  padding: 12px 16px;
  background: #f8fafc;
  border-top: 1px solid #e2e8f0;
}

.page-path {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.7rem;
  color: #64748b;
  margin-bottom: 8px;
}

.scroll-progress {
  height: 3px;
  background: #e2e8f0;
  border-radius: 2px;
  overflow: hidden;
}

.progress-bar {
  height: 100%;
  background: linear-gradient(90deg, #667eea, #764ba2);
  border-radius: 2px;
  transition: width 0.3s;
}

/* 动画 */
.slide-fade-enter-active,
.slide-fade-leave-active {
  transition: all 0.3s ease;
}

.slide-fade-enter-from,
.slide-fade-leave-to {
  opacity: 0;
  transform: translateY(20px);
}

/* 响应式 */
@media (max-width: 768px) {
  .floating-ball {
    width: 48px;
    height: 48px;
  }

  .floating-ball i {
    font-size: 1.2rem;
  }

  .nav-menu {
    width: 300px;
    bottom: 60px;
  }

  .drag-tip {
    font-size: 0.6rem;
    top: -25px;
  }
}
</style>