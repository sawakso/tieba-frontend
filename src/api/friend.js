import request from '@/utils/request'

/**
 * 发送好友申请
 * @param {number} toUserId - 对方用户ID
 * @param {string} message - 申请消息（可选）
 */
export const sendFriendRequest = (toUserId, message) => {
    return request.post('/friend/request/send', null, {
        params: { toUserId, message }
    })
}

/**
 * 同意好友申请
 * @param {number} requestId - 申请ID
 */
export const acceptFriendRequest = (requestId) => {
    return request.post(`/friend/request/accept/${requestId}`)
}

/**
 * 拒绝好友申请
 * @param {number} requestId - 申请ID
 */
export const rejectFriendRequest = (requestId) => {
    return request.post(`/friend/request/reject/${requestId}`)
}

/**
 * 获取待处理的好友申请列表
 */
export const getPendingFriendRequests = () => {
    return request.get('/friend/request/pending')
}

/**
 * 获取好友列表
 */
export const getFriendList = () => {
    return request.get('/friend/list')
}

/**
 * 删除好友
 * @param {number} friendId - 好友ID
 */
export const deleteFriend = (friendId) => {
    return request.delete(`/friend/${friendId}`)
}

/**
 * 拉黑好友
 * @param {number} friendId - 好友ID
 */
export const blockFriend = (friendId) => {
    return request.post(`/friend/block/${friendId}`)
}

/**
 * 获取用户信息（通过ID）
 * @param {number} userId - 用户ID
 */
export const getUserById = (userId) => {
    return request.get(`/user/${userId}`)
}