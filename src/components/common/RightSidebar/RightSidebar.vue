<template>
</template>

<script setup>
import { ref } from 'vue'

const recommendPosts = ref([
  { id: 1, rank: 1, title: 'Vue3 新特性全面解析' },
  { id: 2, rank: 2, title: '前端性能优化实战' },
  { id: 3, rank: 3, title: 'TypeScript 高级技巧' },
  { id: 4, rank: 4, title: 'Git 工作流最佳实践' },
  { id: 5, rank: 5, title: 'TailwindCSS 入门指南' }
])

const hotList = ref([
  { id: 1, rank: 1, name: '编程吧', score: 98 },
  { id: 2, rank: 2, name: 'Vue.js', score: 95 },
  { id: 3, rank: 3, name: 'React', score: 92 },
  { id: 4, rank: 4, name: '技术交流', score: 88 },
  { id: 5, rank: 5, name: '闲聊吧', score: 85 }
])

const getRankClass = (rank) => {
  if (rank === 1) return 'rank-first'
  if (rank === 2) return 'rank-second'
  if (rank === 3) return 'rank-third'
  return ''
}
</script>

<style scoped src="./RightSidebar.css"></style>