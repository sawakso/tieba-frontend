<template>
  <!-- 强制使用深色主题类名 -->
  <div class="app">
    <!-- 动态流光背景 -->
    <canvas id="bgCanvas" ref="canvasRef"></canvas>

    <AppNavbar />

    <div class="app-container">
      <LeftSidebar />

      <main class="main-content custom-scrollbar">
        <div class="content-wrapper">
          <router-view v-slot="{ Component }">
            <transition name="page-fade" mode="out-in">
              <component :is="Component" />
            </transition>
          </router-view>
        </div>
      </main>

      <RightSidebar />
    </div>

    <!-- 移除或禁用切换功能以强制黑色主题 -->
    <FloatingNav />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useUserStore } from '@/stores/user'
import AppNavbar from '@/components/common/AppNavbar/AppNavbar.vue'
import LeftSidebar from '@/components/common/LeftSidebar/LeftSidebar.vue'
import RightSidebar from '@/components/common/RightSidebar/RightSidebar.vue'
import FloatingNav from "@/components/FloatingNav/FloatingNav.vue"

const userStore = useUserStore()
const canvasRef = ref(null)

let animationFrameId = null

const initCanvas = () => {
  const canvas = canvasRef.value
  const ctx = canvas.getContext('2d')
  let width, height

  const resize = () => {
    width = canvas.width = window.innerWidth
    height = canvas.height = window.innerHeight
  }

  // 强制使用深色流光色调
  const colors = ['#0f172a', '#1e1b4b', '#1e3a8a']

  const blobs = Array.from({ length: 4 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: Math.random() * 400 + 300,
    vx: (Math.random() - 0.5) * 0.4,
    vy: (Math.random() - 0.5) * 0.4,
    color: colors[Math.floor(Math.random() * colors.length)]
  }))

  const draw = () => {
    ctx.clearRect(0, 0, width, height)
    ctx.filter = 'blur(80px)'

    blobs.forEach(blob => {
      ctx.fillStyle = blob.color
      ctx.beginPath()
      ctx.arc(blob.x, blob.y, blob.r, 0, Math.PI * 2)
      ctx.fill()

      blob.x += blob.vx
      blob.y += blob.vy

      if (blob.x < -blob.r) blob.x = width + blob.r
      if (blob.x > width + blob.r) blob.x = -blob.r
      if (blob.y < -blob.r) blob.y = height + blob.r
      if (blob.y > height + blob.r) blob.y = -blob.r
    })
    animationFrameId = requestAnimationFrame(draw)
  }

  resize()
  window.addEventListener('resize', resize)
  draw()
}

onMounted(async () => {
  await userStore.initUser()
  initCanvas()
})

onUnmounted(() => {
  cancelAnimationFrame(animationFrameId)
  window.removeEventListener('resize', resize)
})
</script>

<style scoped>
.app {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
  /* 关键：强制底色为深黑，消除白边漏出 */
  background-color: var(--bg-main) !important;
}

#bgCanvas {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 0;
  pointer-events: none;
  /* 微调缩放防止边缘像素空隙 */
  transform: scale(1.05);
}

.app-container {
  display: flex;
  flex: 1;
  overflow: hidden;
  position: relative;
  z-index: 1;
  /* 消除侧边栏与导航栏之间的间隙 */
  gap: 0;
}

.main-content {
  flex: 1;
  overflow-y: auto;
  background: transparent;
}

.content-wrapper {
  max-width: 1000px; /* 适当放宽避免两侧空隙过大 */
  margin: 0 auto;
  width: 100%;
  padding: 24px;
}

/* 页面切换动画 */
.page-fade-enter-active, .page-fade-leave-active {
  transition: opacity 0.2s ease;
}
.page-fade-enter-from, .page-fade-leave-to {
  opacity: 0;
}

/* 滚动条美化 */
.custom-scrollbar::-webkit-scrollbar {
  width: 5px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: var(--glass-border);
  border-radius: 10px;
}
</style>
