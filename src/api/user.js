// src/api/user.js
import request from '@/utils/request'

// 发送邮箱验证码
export const sendSmsCode = (email, key) => {
    return request.post('/sms/send', null, {
        params: { email, key }  // 同时传递两个参数
    });
};
// 登录请求
// login 请求改成 query 参数
export const login = (data) => {
    const { username, password } = data
    return request.post('/user/login', null, {
        params: { username, password }
    })
}

// 获取当前用户信息
export const getCurrentUser = () => {
    return request.get('/user/current')
}

// 注册请求
export const register = (data) => {
    return request.post('/user/register', data)
}

// 获取指定用户信息
export const getUserInfo = (id) => {
    return request.get(`/user/${id}`)
}

// 更新用户信息
export const updateUserInfo = (data) => {
    return request.put('/user/update', data)
}

// 登出请求
export const logout = () => {
    return request.post('/user/logout')
}