import { defineStore } from 'pinia'
import { togglePostLike } from '@/api/like'

export const useLikeStore = defineStore('like', {
    state: () => ({
        likeCache: new Map(),
        loadingMap: new Map()
    }),

    actions: {
        _getCacheKey(type, id) {
            return `${type}_${id}`
        },

        updateLocalLikeStatus(type, id, isLiked, likeCount) {
            const key = this._getCacheKey(type, id)
            this.likeCache.set(key, { isLiked, likeCount, updateTime: Date.now() })
        },

        getLocalLikeStatus(type, id) {
            const key = this._getCacheKey(type, id)
            return this.likeCache.get(key) || null
        },

        async togglePostLike(postId) {
            const loadingKey = `post_${postId}`

            if (this.loadingMap.get(loadingKey)) {
                return { success: false, message: '操作进行中' }
            }

            this.loadingMap.set(loadingKey, true)

            try {
                const res = await togglePostLike(postId)
                console.log('点赞响应:', res)

                if (res.data?.success) {
                    const { isLiked, likeCount } = res.data.data || {}

                    // ⭐ 只更新缓存，不更新 postStore
                    this.updateLocalLikeStatus('post', postId, isLiked, likeCount)
                    return { success: true, isLiked, likeCount }
                } else {
                    return { success: false, message: res.data?.errorMsg || '操作失败' }
                }
            } catch (error) {
                console.error('点赞异常:', error)
                return { success: false, message: '网络错误' }
            } finally {
                this.loadingMap.delete(loadingKey)
            }
        },

        clearCache() {
            this.likeCache.clear()
            this.loadingMap.clear()
        }
    }
})