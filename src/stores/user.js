import {defineStore} from 'pinia'
import {getCurrentUser, getUserInfo, login, logout, register, sendSmsCode} from '@/api/user'
import request from '@/utils/request';  // 导入自定义的 request 实例

export const useUserStore = defineStore('user', {
    state: () => ({
        token: localStorage.getItem('token') || sessionStorage.getItem('token') || '',
        userInfo: JSON.parse(localStorage.getItem('userInfo')) || null
    }),

    getters: {
        isLoggedIn: (state) => !!state.token,
        userId: (state) => state.userInfo?.id,
        userAvatar: (state) => state.userInfo?.avatar || '',
        username: (state) => state.userInfo?.username || ''
    },

    actions: {
        // 登录
        async login(credentials) {
            try {
                const res = await login({
                    username: credentials.username,
                    password: credentials.password
                });

                console.log('登录响应:', res);

                if (res.data.success === true) {
                    const data = res.data.data;

                    // 存 token
                    this.token = data.token;

                    // 根据 remember 选择存储位置
                    const storage = credentials.remember ? localStorage : sessionStorage;
                    storage.setItem('token', data.token);

                    // ✅ 关键修复：立即存储 userId 和 userName
                    storage.setItem('userId', data.userId);
                    storage.setItem('userName', data.username);

                    // 登录成功后获取用户信息
                    await this.fetchCurrentUser();
                    return true;
                } else {
                    const errorMsg = res.data.errorMsg || '登录失败';
                    throw new Error(errorMsg);
                }
            } catch (error) {
                console.error('登录失败:', error);
                throw error;
            }
        },

        // 获取当前用户信息
        async fetchCurrentUser() {
            if (!this.token) {
                console.warn('没有 token，无法获取用户信息');
                return null;
            }

            console.log('当前 token:', this.token);

            try {
                // ✅ 不要手动传 headers，让 request 拦截器自动加
                const res = await getCurrentUser();

                console.log('获取用户信息响应:', res);

                if (res.data && res.data.success === true) {
                    this.userInfo = res.data.data;
                    localStorage.setItem('userInfo', JSON.stringify(this.userInfo));

                    // ✅ 同时更新 userId 和 userName（以防后端返回的不一致）
                    if (this.userInfo.id) {
                        localStorage.setItem('userId', this.userInfo.id);
                    }
                    if (this.userInfo.username) {
                        localStorage.setItem('userName', this.userInfo.username);
                    }

                    console.log('用户信息获取成功:', this.userInfo);
                    return this.userInfo;
                } else {
                    console.error('获取用户信息失败:', res.data.errorMsg || '未知错误');
                    return null;
                }
            } catch (error) {
                console.error('获取当前用户信息失败:', error);
                return null;
            }
        },
        // 获取指定 id 的用户信息
        async fetchUserById(id) {
            try {
                const res = await getUserInfo(id)  // 调用 getUserInfo 获取指定 id 的用户信息

                if (res.data && res.data.success === true) {
                    this.userInfo = res.data.data
                    localStorage.setItem('userInfo', JSON.stringify(this.userInfo))  // 更新本地存储
                    console.log('获取指定用户信息成功:', this.userInfo)
                    return this.userInfo
                } else {
                    console.error('获取指定用户信息失败:', res.data.errorMsg || '未知错误')
                    return null
                }
            } catch (error) {
                console.error('获取指定用户信息失败:', error)
                return null
            }
        },
        async register({ username, email, password, code }) {
            try {
                // 发送注册请求，使用自定义的 request 实例
                const response = await request.post('/user/register', {
                    username,
                    email,
                    password,
                    code  // 传递验证码
                });

                // 检查 response.data 是否有效
                if (response.data && response.data.success) {
                    return response.data;  // 返回成功的注册结果
                } else {
                    console.error('注册失败:', response.data?.errorMsg || '未知错误');
                    throw new Error('注册失败');
                }
            } catch (error) {
                console.error('注册请求失败:', error);
                throw new Error('注册失败');
            }
        },

        // 登出
        async logout() {
            try {
                await logout();
            } catch (error) {
                console.error('登出失败:', error);
            } finally {
                this.token = '';
                this.userInfo = null;
                localStorage.removeItem('token');
                localStorage.removeItem('userInfo');
                localStorage.removeItem('userId');      // ✅ 清理
                localStorage.removeItem('userName');    // ✅ 清理
                sessionStorage.removeItem('token');
                sessionStorage.removeItem('userInfo');
                sessionStorage.removeItem('userId');    // ✅ 清理
                sessionStorage.removeItem('userName');  // ✅ 清理
            }
        },
// 发送验证码
        async sendVerificationCode(email,key) {
            try {
                return await sendSmsCode(email,key);  // 直接发送请求
            } catch (error) {
                console.error('发送验证码失败:', error);
                throw new Error('发送验证码失败');
            }
        },

        // 初始化用户状态
        async initUser() {
            const token = localStorage.getItem('token') || sessionStorage.getItem('token')
            const userInfo = localStorage.getItem('userInfo')

            if (token) {
                this.token = token;
                if (userInfo) {
                    try {
                        this.userInfo = JSON.parse(userInfo);  // 尝试从 localStorage 恢复用户信息
                        console.log('从本地恢复用户信息:', this.userInfo);
                    } catch (e) {
                        console.error('解析用户信息失败:', e);
                        await this.fetchCurrentUser();  // 如果解析失败，重新请求用户信息
                    }
                } else {
                    await this.fetchCurrentUser();  // 如果没有用户信息，重新请求
                }
            }
        }
    }
})