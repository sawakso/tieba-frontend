// composables/useLike.js
import { ref, computed, watch } from 'vue'
import { useLikeStore } from '@/stores/like'

export function useLike(postId, initialData = {}) {
    const likeStore = useLikeStore()

    // ✅ 使用 reactive 的方式确保响应式
    const isLiked = ref(initialData.isLiked ?? false)
    const likeCount = ref(initialData.likeCount ?? 0)
    const loading = ref(false)

    const displayLikeCount = computed(() => {
        // 格式化显示
        return likeCount.value > 999 ? '999+' : likeCount.value
    })

    // ✅ 关键：监听 initialData 的变化
    watch(
        () => [initialData.isLiked, initialData.likeCount],
        ([newIsLiked, newLikeCount]) => {
            console.log(`[useLike] postId:${postId} 监听到数据变化:`, {
                newIsLiked,
                newLikeCount
            })

            if (newIsLiked !== undefined) {
                isLiked.value = newIsLiked
            }
            if (newLikeCount !== undefined) {
                likeCount.value = newLikeCount
            }
        },
        { immediate: true, deep: true }
    )

    const toggleLike = async () => {
        if (loading.value) return

        const prevIsLiked = isLiked.value
        const prevLikeCount = likeCount.value

        const newIsLiked = !prevIsLiked
        const newLikeCount = prevLikeCount + (newIsLiked ? 1 : -1)

        // 乐观更新
        isLiked.value = newIsLiked
        likeCount.value = newLikeCount

        loading.value = true

        try {
            const result = await likeStore.togglePostLike(postId)

            if (!result.success) {
                // 失败回滚
                isLiked.value = prevIsLiked
                likeCount.value = prevLikeCount
            } else {
                // 成功后使用服务器返回的真实数据
                if (result.likeCount !== undefined) {
                    likeCount.value = result.likeCount
                }
                if (result.isLiked !== undefined) {
                    isLiked.value = result.isLiked
                }
            }
        } catch (error) {
            console.error('点赞失败:', error)
            isLiked.value = prevIsLiked
            likeCount.value = prevLikeCount
        } finally {
            loading.value = false
        }
    }

    return {
        isLiked,
        likeCount,
        displayLikeCount,
        loading,
        toggleLike
    }
}