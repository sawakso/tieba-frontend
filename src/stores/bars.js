// src/stores/bars.js
import { defineStore } from 'pinia'
import {
    getHotBars,
    getBars,
    getBarsPage,
    getBarById
} from '@/api/bars'
import { getBarPosts } from '@/api/post'  // 确保这个 API 存在

export const useBarsStore = defineStore('bars', {
    state: () => ({
        bars: [],              // 吧列表
        hotBars: [],           // 热门吧
        currentBar: null,      // 当前查看的吧详情
        barPosts: [],          // 当前吧的帖子列表
        barPostsTotal: 0,      // 帖子总数
        loading: false,        // 加载状态
        error: null            // 错误信息
    }),

    getters: {
        // 获取当前吧的帖子是否还有更多
        hasMorePosts: (state) => {
            return state.barPosts.length < state.barPostsTotal
        },

        // 按成员数排序的吧列表
        sortedBarsByMembers: (state) => {
            return [...state.bars].sort((a, b) => (b.memberCount || 0) - (a.memberCount || 0))
        },

        // 获取推荐吧（前10个）
        recommendBars: (state) => {
            return state.bars.slice(0, 10)
        }
    },

    actions: {
        // 获取热门吧
        async fetchHotBars() {
            this.loading = true
            this.error = null

            try {
                const res = await getHotBars()
                console.log('获取热门吧响应:', res)

                if (res.data) {
                    if (res.data.code === 200) {
                        this.hotBars = res.data.data?.records || []
                    } else if (res.data.success) {
                        this.hotBars = res.data.data?.records || []
                    } else if (res.data.records) {
                        this.hotBars = res.data.records
                    } else if (Array.isArray(res.data)) {
                        this.hotBars = res.data
                    }
                }
                return this.hotBars
            } catch (error) {
                console.error('获取热门吧失败:', error)
                this.error = error.message || '获取热门吧失败'
                return []
            } finally {
                this.loading = false
            }
        },

        // 获取所有吧
        async fetchBars() {
            this.loading = true
            this.error = null

            try {
                const res = await getBars()
                console.log('获取吧列表响应:', res)

                if (res.data) {
                    if (res.data.code === 200) {
                        this.bars = res.data.data || []
                    } else if (res.data.success) {
                        this.bars = res.data.data || []
                    } else if (Array.isArray(res.data)) {
                        this.bars = res.data
                    }
                }
                return this.bars
            } catch (error) {
                console.error('获取吧列表失败:', error)
                this.error = error.message || '获取吧列表失败'
                return []
            } finally {
                this.loading = false
            }
        },

        // 分页获取吧（支持搜索）
        async fetchBarsPage(params = {}) {
            this.loading = true
            this.error = null

            try {
                const res = await getBarsPage(params)
                console.log('分页获取吧响应:', res)

                let result = { records: [], total: 0 }

                if (res.data) {
                    if (res.data.code === 200) {
                        result = {
                            records: res.data.data?.records || [],
                            total: res.data.data?.total || 0
                        }
                    } else if (res.data.success) {
                        result = {
                            records: res.data.data?.records || [],
                            total: res.data.data?.total || 0
                        }
                    } else if (res.data.records) {
                        result = {
                            records: res.data.records,
                            total: res.data.total || 0
                        }
                    }
                }

                // 如果是第一页，替换数据；否则追加
                if (params.page === 1) {
                    this.bars = result.records
                } else {
                    this.bars.push(...result.records)
                }

                return result
            } catch (error) {
                console.error('分页获取吧失败:', error)
                this.error = error.message || '分页获取吧失败'
                return { records: [], total: 0 }
            } finally {
                this.loading = false
            }
        },

        // 获取吧详情
        async fetchBarDetail(barId) {
            this.loading = true
            this.error = null

            try {
                const res = await getBarById(barId)
                console.log('获取吧详情响应:', res)

                if (res.data) {
                    if (res.data.code === 200) {
                        this.currentBar = res.data.data || null
                    } else if (res.data.success) {
                        this.currentBar = res.data.data || null
                    } else {
                        this.currentBar = res.data
                    }
                }
                return this.currentBar
            } catch (error) {
                console.error('获取吧详情失败:', error)
                this.error = error.message || '获取吧详情失败'
                return null
            } finally {
                this.loading = false
            }
        },

// src/stores/bars.js

// 获取吧的帖子列表
        async fetchBarPosts(barId, params = {}) {
            this.loading = true
            this.error = null

            try {
                // 注意：getBarPosts 的参数顺序
                const page = params.page || 1
                const size = params.size || 10
                const sort = params.sort || 'new'

                const res = await getBarPosts(barId, page, size, sort)
                console.log('获取吧帖子响应:', res)

                let records = []
                let total = 0

                // 适配你的返回格式
                if (res.data && res.data.success === true) {
                    // data 直接是数组，total 在外层
                    records = res.data.data || []
                    total = res.data.total || 0
                }

                // 如果是第一页，替换数据；否则追加
                if (page === 1) {
                    this.barPosts = records
                } else {
                    this.barPosts.push(...records)
                }

                this.barPostsTotal = total
                console.log(`加载了 ${records.length} 条帖子，总共 ${total} 条`)

                return { records, total }

            } catch (error) {
                console.error('获取吧帖子失败:', error)
                this.error = error.message || '获取吧帖子失败'
                return { records: [], total: 0 }
            } finally {
                this.loading = false
            }
        },

        // 清空当前吧的数据
        clearCurrentBar() {
            this.currentBar = null
            this.barPosts = []
            this.barPostsTotal = 0
            this.error = null
        },

        // 清空错误信息
        clearError() {
            this.error = null
        }
    }
})