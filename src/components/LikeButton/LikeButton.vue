<template>
  <button
      class="like-button"
      :class="{
        'is-liked': isLiked,
        'is-loading': loading
      }"
      :disabled="loading"
      @click.stop="toggleLike"
  >
    <!-- ✅ 添加调试信息 -->
    <span class="action-icon">
      {{ isLiked ? '❤️' : '🤍' }}
    </span>
    <span class="action-count">
      {{ displayLikeCount }}
    </span>
    <!-- 调试用：显示当前状态 -->
    <!-- <span style="font-size: 10px;">{{ isLiked }}</span> -->
  </button>
</template>
<script setup>
import { useLike } from '@/composables/useLike'
import { watch, onMounted } from 'vue'

const props = defineProps({
  postId: {
    type: Number,
    required: true
  },
  initialIsLiked: {
    type: Boolean,
    default: false
  },
  initialLikeCount: {
    type: Number,
    default: 0
  }
})

// 打印接收到的 props
console.log(`[LikeButton ${props.postId}] props:`, {
  initialIsLiked: props.initialIsLiked,
  initialLikeCount: props.initialLikeCount
})

const { isLiked, displayLikeCount, loading, toggleLike } = useLike(
    props.postId,
    {
      isLiked: props.initialIsLiked,
      likeCount: props.initialLikeCount
    }
)

// 监控 isLiked 的变化
watch(() => isLiked.value, (newVal, oldVal) => {
  console.log(`[LikeButton ${props.postId}] isLiked 变化: ${oldVal} -> ${newVal}`)
}, { immediate: true })

onMounted(() => {
  console.log(`[LikeButton ${props.postId}] mounted, isLiked = ${isLiked.value}`)
})
</script>