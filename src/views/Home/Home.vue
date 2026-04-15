<template>
  <div class="home">
    <div class="post-list">
      <PostCard
          v-for="post in posts"
          :key="post.id"
          :post="post"
          @click="goToPost(post.id)"
      />
    </div>

    <div v-if="loading" class="loading-more">
      <div class="loading-spinner"></div>
      <span>加载中...</span>
    </div>

    <div v-if="!loading && posts.length === 0" class="no-data">
      <span class="no-data-icon">📝</span>
      <span>暂无帖子，快去发布第一条吧！</span>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import PostCard from '@/components/PostCard/PostCard.vue'

const router = useRouter()
const posts = ref([])
const loading = ref(false)

import { getRandomPosts } from '@/api/post'

const fetchPosts = async () => {
  loading.value = true
  try {
    const res = await getRandomPosts(10)

    if (res.data && res.data.success) {
      posts.value = res.data.data
    }
  } catch (e) {
    console.error('获取帖子失败:', e)
  } finally {
    loading.value = false
  }
}
const goToPost = (id) => {
  router.push(`/post/${id}`)
}

onMounted(() => {
  fetchPosts()
})
</script>

<style scoped>

</style>