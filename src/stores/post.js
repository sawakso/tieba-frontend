import { defineStore } from 'pinia';
import { getUserPosts, getPostDetail, createPost, updatePost, deletePost } from '@/api/post';  // 导入你的 API 方法

export const usePostStore = defineStore('post', {
    state: () => ({
        posts: [],  // 存储用户的帖子列表
        postDetail: null,  // 存储某个帖子的详细信息
    }),

    actions: {
        // 获取用户的所有帖子
        async fetchUserPosts(userId, page = 1, size = 10) {
            try {
                const res = await getUserPosts(userId, page, size);  // 调用 API 获取用户的帖子数据
                console.log('获取用户帖子响应:', res);

                if (res.data && res.data.success === true) {
                    this.posts = res.data.data;  // 假设帖子数据在 res.data.data 中
                    return this.posts;
                } else {
                    console.error('获取用户帖子失败:', res.data.errorMsg || '未知错误');
                    return [];
                }
            } catch (error) {
                console.error('获取用户帖子失败:', error);
                return [];
            }
        },

        // 获取帖子详情
        async fetchPostDetail(postId) {
            try {
                const res = await getPostDetail(postId);  // 获取帖子详情
                console.log('获取帖子详情响应:', res);

                if (res.data && res.data.success === true) {
                    this.postDetail = res.data.data;  // 假设帖子详情在 res.data.data 中
                    return this.postDetail;
                } else {
                    console.error('获取帖子详情失败:', res.data.errorMsg || '未知错误');
                    return null;
                }
            } catch (error) {
                console.error('获取帖子详情失败:', error);
                return null;
            }
        },

        // 创建帖子
        async createPost(postData) {
            try {
                const res = await createPost(postData);  // 调用 API 创建帖子
                console.log('创建帖子响应:', res);

                if (res.data && res.data.success === true) {
                    this.posts.push(res.data.data);  // 将新帖子添加到现有帖子列表中
                    return res.data.data;  // 返回新增的帖子数据
                } else {
                    console.error('创建帖子失败:', res.data.errorMsg || '未知错误');
                    return null;
                }
            } catch (error) {
                console.error('创建帖子失败:', error);
                return null;
            }
        },

        // 更新帖子
        async updatePost(postId, postData) {
            try {
                const res = await updatePost(postId, postData);  // 调用 API 更新帖子
                console.log('更新帖子响应:', res);

                if (res.data && res.data.success === true) {
                    const index = this.posts.findIndex(post => post.id === postId);
                    if (index !== -1) {
                        this.posts[index] = res.data.data;  // 更新本地帖子的内容
                    }
                    return res.data.data;  // 返回更新后的帖子数据
                } else {
                    console.error('更新帖子失败:', res.data.errorMsg || '未知错误');
                    return null;
                }
            } catch (error) {
                console.error('更新帖子失败:', error);
                return null;
            }
        },

        // 删除帖子
        async deletePost(postId) {
            try {
                const res = await deletePost(postId);  // 调用 API 删除帖子
                console.log('删除帖子响应:', res);

                if (res.data && res.data.success === true) {
                    this.posts = this.posts.filter(post => post.id !== postId);  // 从本地列表中删除
                    return true;
                } else {
                    console.error('删除帖子失败:', res.data.errorMsg || '未知错误');
                    return false;
                }
            } catch (error) {
                console.error('删除帖子失败:', error);
                return false;
            }
        }
    }
});