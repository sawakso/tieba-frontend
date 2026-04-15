import request from '@/utils/request'

/**
 * 点赞/取消点赞帖子
 * @param {number} postId - 帖子ID
 * @returns {Promise}
 */
export const togglePostLike = (postId) => {
    return request({
        url: '/likes/post',
        method: 'POST',
        params: { postId }
    })
    // 👇 删除 .then(res => res.data)，让调用方能拿到完整的 success、data 等字段
}