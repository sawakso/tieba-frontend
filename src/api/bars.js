// src/api/bars.js
import request from '@/utils/request'

// 获取热门吧（使用分页接口，按成员数排序）
export const getHotBars = () => {
    return request.get('/bars/page', {
        params: { page: 1, size: 10 }
    })
}

// 获取全部吧
export const getBars = () => {
    return request.get('/bars/list')
}

// 分页 + 搜索
export const getBarsPage = (params) => {
    return request.get('/bars/page', { params })
}

// 获取详情 - 使用新增的接口
export const getBarById = (id) => {
    return request.get(`/bars/${id}`)
}

// 加入吧
export const joinBar = (id) => {
    return request.post(`/bars/${id}/join`)
}

// 退出吧
export const leaveBar = (id) => {
    return request.post(`/bars/${id}/quit`)
}