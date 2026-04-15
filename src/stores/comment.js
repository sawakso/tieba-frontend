// src/stores/comment.js
import { defineStore } from 'pinia'
import { commentApi } from '@/api/comment'

export const useCommentStore = defineStore('comment', {
    state: () => ({
        comments: [],
        total: 0,
        loading: false,
        submitting: false
    }),

    getters: {
        getTotalCount: (state) => {
            const countChildren = (comments) => {
                let count = comments.length
                comments.forEach(comment => {
                    if (comment.children && comment.children.length) {
                        count += countChildren(comment.children)
                    }
                })
                return count
            }
            return countChildren(state.comments)
        },

        findCommentById: (state) => (commentId) => {
            const search = (comments) => {
                for (const comment of comments) {
                    if (comment.id === commentId) return comment
                    if (comment.children && comment.children.length) {
                        const found = search(comment.children)
                        if (found) return found
                    }
                }
                return null
            }
            return search(state.comments)
        }
    },

    actions: {
        // 构建评论树形结构
        buildCommentTree(flatComments) {
            if (!flatComments || flatComments.length === 0) return []

            const commentMap = new Map()
            const roots = []

            // 建立映射
            flatComments.forEach(comment => {
                commentMap.set(comment.id, {
                    ...comment,
                    children: []
                })
            })

            // 构建树
            flatComments.forEach(comment => {
                const node = commentMap.get(comment.id)

                // 检查是否有 parentId 且父节点存在
                if (comment.parentId && comment.parentId !== 0 && commentMap.has(comment.parentId)) {
                    const parent = commentMap.get(comment.parentId)
                    parent.children.push(node)
                } else {
                    // 没有父节点或者是根评论
                    roots.push(node)
                }
            })

            // 排序：根评论按楼层排序，子评论按时间排序
            roots.sort((a, b) => (a.floor || 0) - (b.floor || 0))

            const sortChildren = (items) => {
                items.forEach(item => {
                    if (item.children && item.children.length) {
                        item.children.sort((a, b) => new Date(a.createTime || a.createdAt) - new Date(b.createTime || b.createdAt))
                        sortChildren(item.children)
                    }
                })
            }
            sortChildren(roots)

            return roots
        },

        // 获取评论
        async fetchComments(postId) {
            this.loading = true
            try {
                const response = await commentApi.listByPost(postId)
                console.log('API响应:', response)

                let rawData = []

                // 提取数据
                if (response.data && response.data.success === true) {
                    rawData = response.data.data || []
                    this.total = response.data.total || 0
                } else if (response.success === true) {
                    rawData = response.data || []
                    this.total = response.total || 0
                } else if (Array.isArray(response.data)) {
                    rawData = response.data
                    this.total = rawData.length
                }

                console.log('原始数据（扁平）:', rawData)

                // 构建树形结构
                if (rawData.length > 0) {
                    this.comments = this.buildCommentTree(rawData)
                    console.log('构建后的树形数据:', this.comments)
                } else {
                    this.comments = []
                }

                return this.comments
            } catch (error) {
                console.error('获取评论失败:', error)
                this.comments = []
                throw error
            } finally {
                this.loading = false
            }
        },

// 添加主评论
        async addComment(postId, content) {
            this.submitting = true
            try {
                const commentData = {
                    postId: postId,
                    content: content,
                    // 主评论不需要 replyToFloor 和 replyToUserId
                }
                const response = await commentApi.add(commentData)
                console.log('添加评论响应:', response)

                if (response.data && response.data.success) {
                    await this.fetchComments(postId)
                    return { success: true, data: response.data.data }
                } else {
                    const errorMsg = response.data?.errorMsg || '添加评论失败'
                    return { success: false, error: errorMsg }
                }
            } catch (error) {
                console.error('添加评论错误:', error)
                return { success: false, error: error.message }
            } finally {
                this.submitting = false
            }
        },

// 回复评论（添加子评论）- 关键修改
        async replyComment(postId, parentComment, content) {
            this.submitting = true
            try {
                const replyData = {
                    postId: postId,
                    content: content,
                    replyToFloor: parentComment.floor,
                    replyToUserId: parentComment.userId
                }
                const response = await commentApi.add(replyData)
                console.log('回复评论响应:', response)

                if (response.data && response.data.success) {
                    // ✅ 关键：重新获取评论列表以更新树形结构
                    await this.fetchComments(postId)
                    return { success: true, data: response.data.data }
                } else {
                    return { success: false, error: response.data?.errorMsg || '回复失败' }
                }
            } catch (error) {
                console.error('回复错误:', error)
                return { success: false, error: error.message }
            } finally {
                this.submitting = false
            }
        },

        // 删除评论
        async deleteComment(postId, commentId) {
            try {
                const response = await commentApi.delete(commentId)
                console.log('删除评论响应:', response)

                if (response.data && response.data.success) {
                    await this.fetchComments(postId)
                    return { success: true }
                } else {
                    return { success: false, error: response.data?.errorMsg || '删除失败' }
                }
            } catch (error) {
                console.error('删除错误:', error)
                return { success: false, error: error.message }
            }
        },

        // 清空评论
        clearComments() {
            this.comments = []
            this.total = 0
            this.loading = false
            this.submitting = false
        }
    }
})