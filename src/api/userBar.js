// src/api/userBar.js
import request from '@/utils/request'

// 关注（params）
export const followBar = (userId, barId) => {
    return request.post('/userBar/follow', null, {
        params: { userId, barId }
    })
}

// 取消关注（DELETE + params）
export const unfollowBar = (userId, barId) => {
    return request.delete('/userBar/unfollow', {
        params: { userId, barId }
    })
}

// 是否关注
export const checkFollow = (userId, barId) => {
    return request.get('/userBars/check', {
        params: { userId, barId }
    })
}

// 用户关注的吧
export const getUserFollowedBars = (userId, page = 1, size = 10) => {
    return request.get(`/userBar/user/${userId}/bars`, {
        params: { page, size }
    })
}

// 吧的粉丝
export const getBarFollowers = (barId, page = 1, size = 10) => {
    return request.get(`/userBar/bar/${barId}/users`, {
        params: { page, size }
    })
}

// 关注数量
export const getUserFollowCount = (userId) => {
    return request.get(`/userBar/user/${userId}/count`)
}