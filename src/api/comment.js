// src/api/comment.js
import request from '@/utils/request'

export const commentApi = {
    // 获取帖子评论
    listByPost(postId) {
        return request.get('/post/comment/listByPost', {
            params: { postId }
        })
    },

    // 添加评论
    add(commentData) {
        return request.post('/post/comment/add', commentData)
    },

    // 删除评论
    delete(commentId) {
        return request.delete('/post/comment/delete', {
            params: { commentId }
        })
    },

    // ⭐ 当前用户评论（分页）【修复重点】
    myComments(params) {
        return request.get('/post/comment/user', {
            params
        })
    }
}