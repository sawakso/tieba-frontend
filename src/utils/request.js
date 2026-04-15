// src/utils/request.js
import axios from 'axios'

// 判断是否为开发环境，开发环境直接请求后端地址，绕过 Vite 代理
const isDev = import.meta.env.DEV
// ⚠️ 请确认你的后端端口是 3000，如果不是请修改
const BACKEND_PORT = 3000
// 获取当前访问的 hostname（支持 localhost 和局域网 IP）
const hostname = window.location.hostname
// 开发环境动态构建 baseURL
const baseURL = isDev
    ? `http://${hostname}:${BACKEND_PORT}/api`
    : '/api'

console.log(`[Request] baseURL: ${baseURL}`)

// 创建 axios 实例
const request = axios.create({
    baseURL: baseURL,
    timeout: 10000,
    headers: { 'Content-Type': 'application/json' }
})

// 请求拦截器
request.interceptors.request.use(
    config => {
        const token = localStorage.getItem('token')

        // 登录、注册、发送短信接口不需要携带 token
        const publicEndpoints = ['/user/login', '/user/register', '/sms/send']
        const isPublicEndpoint = publicEndpoints.some(endpoint =>
            config.url?.includes(endpoint)
        )

        if (!isPublicEndpoint && token) {
            config.headers['Authorization'] = `Bearer ${token}`
        }

        // 携带用户 ID 和用户名（如果存在）
        const userId = localStorage.getItem('userId')
        const userName = localStorage.getItem('userName')
        if (userId) config.headers['X-User-Id'] = userId
        if (userName) config.headers['X-User-Name'] = encodeURIComponent(userName)

        // 开发环境打印请求信息
        if (import.meta.env.DEV) {
            console.log(`[API Request] ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`,
                config.data || config.params || '')
        }

        return config
    },
    error => Promise.reject(error)
)

// 响应拦截器
request.interceptors.response.use(
    response => {
        if (import.meta.env.DEV) {
            console.log(`[API Response] ${response.config.url}`, response.data)
        }
        return response
    },
    error => {
        console.error('[API Error]', error.response?.data || error.message)

        // 401 未授权，清除本地存储的登录信息
        if (error.response && error.response.status === 401) {
            console.warn('[Auth] Token 过期或无效，请重新登录')
            localStorage.removeItem('token')
            localStorage.removeItem('userId')
            localStorage.removeItem('userName')

            // 可选：跳转到首页或打开登录弹窗
            // window.location.href = '/'
        }

        return Promise.reject(error)
    }
)

export default request