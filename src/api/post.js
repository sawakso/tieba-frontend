// src/api/post.js
import request from '@/utils/request'

// 获取帖子列表
export const getPostList = (params) => {
    return request.get('/post/queryPostList', { params })
}

// 获取帖子详情
export const getPostDetail = (postId) => {
    return request.get('/post/queryPostDetail', { params: { id: postId } })
}

// 获取评论列表（分页+排序）
export const getComments = (postId, page = 1, size = 10) => {
    return request.get('/post/queryComments', {
        params: { postId, page, size }
    })
}

// 创建帖子
export const createPost = (data) => {
    return request.post('/post/addMyPost', data)
}

// 更新帖子
export const updatePost = (id, data) => {
    return request.put(`/post/${id}`, data)
}

// 删除帖子
export const deletePost = (id) => {
    return request.delete(`/post/${id}`)
}

// 点赞帖子
export const upvotePost = (postId) => {
    return request.post(`/post/${postId}/upvote`)
}

// 点踩帖子
export const downvotePost = (postId) => {
    return request.post(`/post/${postId}/downvote`)
}

// 取消点赞
export const cancelUpvote = (postId) => {
    return request.delete(`/post/${postId}/upvote`)
}

// 收藏帖子
export const collectPost = (postId) => {
    return request.post(`/post/${postId}/collect`)
}

// 取消收藏
export const cancelCollect = (postId) => {
    return request.delete(`/post/${postId}/collect`)
}

// 检查是否点赞
export const checkUpvoteStatus = (postId) => {
    return request.get(`/post/${postId}/upvote/status`)
}

// 检查是否收藏
export const checkCollectStatus = (postId) => {
    return request.get(`/post/${postId}/collect/status`)
}

// 搜索帖子
export const searchPosts = (keyword, page = 1, size = 10) => {
    return request.get('/post/search', {
        params: { keyword, page, size }
    })
}

// 获取用户的所有帖子
export const getUserPosts = (userId, page = 1, size = 10) => {
    return request.get('/post/queryMyPosts', { params: { id: userId, page, size } })  // 更新为正确的 API 路径
}

// 获取热门帖子
export const getHotPosts = (page = 1, size = 10) => {
    return request.get('/post/hot', {
        params: { page, size }
    })
}

// 获取推荐帖子
export const getRecommendedPosts = (page = 1, size = 10) => {
    return request.get('/post/recommended', {
        params: { page, size }
    })
}

// 获取吧的帖子列表（分页）
export const getBarPosts = (barId, page = 1, size = 10, sort = 'new') => {
    return request.get('/post/queryBarsPost', {
        params: {
            barsId: barId,  // 注意参数名是 barsId
            page,
            size,
            sort
        }
    })
}

// 关注作者
export const followUser = (userId) => {
    return request.post(`/user/${userId}/follow`)
}

// 取消关注作者
export const unfollowUser = (userId) => {
    return request.post(`/user/${userId}/unfollow`)
}

// 检查是否关注
export const checkFollowStatus = (userId) => {
    return request.get(`/user/${userId}/follow/status`)
}
//随机查询帖子
export const getRandomPosts = (size = 10) => {
    return request.get('/post/random', {
        params: { size }
    })
}