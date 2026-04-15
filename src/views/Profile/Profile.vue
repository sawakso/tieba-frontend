<template>
  <div class="profile-page">
    <div class="container">

      <!-- ================= 顶部用户区 ================= -->
      <div class="profile-header">
        <UserInfoCard
            :user="userStore.userInfo"
            :is-own-profile="isOwnProfile"
            @follow="handleFollow"
            @unfollow="handleUnfollow"
        />

        <div class="header-actions">
          <button @click="handleMessage">私信</button>
          <button @click="handleEditProfile">编辑资料</button>
          <button @click="showAccountManagement = true">账户管理</button>
        </div>
      </div>

      <!-- ================= 内容区 ================= -->
      <div class="profile-content">

        <!-- tabs -->
        <div class="profile-tabs">
          <button
              v-for="tab in tabs"
              :key="tab.id"
              :class="['tab-btn', { active: currentTab === tab.id }]"
              @click="switchTab(tab.id)"
          >
            {{ tab.name }}
            <span v-if="tab.count > 0">({{ tab.count }})</span>
          </button>
        </div>

        <!-- ================= 帖子 ================= -->
        <div v-if="currentTab === 'posts'">
          <PostCard
              v-for="post in userPosts"
              :key="post.id"
              :post="post"
              @click="goToPost(post.id)"
          />
          <div v-if="userPosts.length === 0" class="empty-state">
            暂无帖子
          </div>
        </div>

        <!-- ================= 评论（分页） ================= -->
        <div v-if="currentTab === 'comments'">
          <div
              v-for="comment in userComments"
              :key="comment.id"
              class="comment-item"
              @click="goToPost(comment.postId)"
          >
            <!-- 评论内容 -->
            <div class="comment-content">{{ comment.content }}</div>

            <!-- 回复信息 -->
            <div v-if="comment.replyToUserId" class="comment-reply-info">
              <span class="reply-icon">↩️</span>
              回复
              <span class="reply-user">@{{ comment.replyToUserName || '用户' }}</span>
              <span v-if="comment.replyToContent" class="reply-content-preview">
                ："{{ comment.replyToContent }}"
              </span>
            </div>

            <!-- 元信息：帖子标题 + 时间 -->
            <div class="comment-meta">
              <span class="post-title">
                <span class="post-icon">📝</span>
                {{ comment.postTitle || '帖子' }}
              </span>
              <span class="divider">·</span>
              <span class="comment-time">{{ formatTime(comment.createTime) }}</span>
            </div>
          </div>

          <div v-if="userComments.length === 0" class="empty-state">
            暂无评论
          </div>

          <!-- 分页 -->
          <div v-if="totalPages > 1" class="pagination">
            <button
                class="page-btn"
                @click="prevPage"
                :disabled="page === 1"
            >
              上一页
            </button>
            <span class="page-info">{{ page }} / {{ totalPages }}</span>
            <button
                class="page-btn"
                @click="nextPage"
                :disabled="page >= totalPages"
            >
              下一页
            </button>
          </div>
        </div>

        <!-- ================= 点赞 ================= -->
        <div v-if="currentTab === 'likes'">
          <PostCard
              v-for="post in likedPosts"
              :key="post.id"
              :post="post"
              @click="goToPost(post.id)"
          />
          <div v-if="likedPosts.length === 0" class="empty-state">
            暂无点赞
          </div>
        </div>

        <!-- ================= 收藏 ================= -->
        <div v-if="currentTab === 'favorites'">
          <PostCard
              v-for="post in favoritedPosts"
              :key="post.id"
              :post="post"
              @click="goToPost(post.id)"
          />
          <div v-if="favoritedPosts.length === 0" class="empty-state">
            暂无收藏
          </div>
        </div>

      </div>
    </div>

    <AccountManagement v-model:visible="showAccountManagement" />
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import UserInfoCard from '@/components/UserInfoCard/UserInfoCard.vue'
import PostCard from '@/components/PostCard/PostCard.vue'
import AccountManagement from '@/components/common/AccountManagement/AccountManagement.vue'

import { useUserStore } from '@/stores/user'
import { usePostStore } from '@/stores/post'
import { commentApi } from '@/api/comment'

const route = useRoute()
const router = useRouter()
const userId = route.params.id

const userStore = useUserStore()
const postStore = usePostStore()

// ================= 状态 =================
const currentTab = ref('posts')
const showAccountManagement = ref(false)

const userPosts = ref([])
const userComments = ref([])
const likedPosts = ref([])
const favoritedPosts = ref([])

// ================= 评论分页 =================
const page = ref(1)
const size = ref(10)
const total = ref(0)

const totalPages = computed(() => Math.ceil(total.value / size.value))

// ================= tabs =================
const tabs = ref([
  { id: 'posts', name: '帖子', count: 0 },
  { id: 'comments', name: '评论', count: 0 },
  { id: 'likes', name: '点赞', count: 0 },
  { id: 'favorites', name: '收藏', count: 0 }
])

// ================= 是否本人 =================
const isOwnProfile = computed(() => {
  if (userId === 'current') return true
  return userStore.currentUser?.id === userId
})

// ================= tab切换 =================
const switchTab = async (tab) => {
  currentTab.value = tab

  if (tab === 'posts') {
    await postStore.fetchUserPosts(userId)
    userPosts.value = postStore.posts
    tabs.value[0].count = userPosts.value.length
  }

  if (tab === 'comments') {
    page.value = 1
    await loadComments()
  }

  if (tab === 'likes') {
    await postStore.fetchUserLikes(userId)
    likedPosts.value = postStore.likedPosts
    tabs.value[2].count = likedPosts.value.length
  }

  if (tab === 'favorites') {
    await loadFavorites()
  }
}

// ================= 评论加载 =================
const loadComments = async () => {
  try {
    const res = await commentApi.myComments({
      page: page.value,
      size: size.value
    })

    console.log('评论返回：', res)

    const result = res?.data || {}

    // 根据实际返回结构解析
    userComments.value = result.data || []
    total.value = result.total || 0

    // 更新 tab 计数
    tabs.value[1].count = total.value

    console.log(`第 ${page.value} 页，获取 ${userComments.value.length} 条，总数 ${total.value}`)

  } catch (error) {
    console.error('加载评论失败:', error)
    userComments.value = []
    total.value = 0
  }
}

// ================= 收藏加载 =================
const loadFavorites = async () => {
  // TODO: 替换为实际的收藏API
  favoritedPosts.value = []
  tabs.value[3].count = 0
}

// ================= 分页 =================
const nextPage = async () => {
  if (page.value < totalPages.value) {
    page.value++
    await loadComments()
    // 滚动到顶部
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

const prevPage = async () => {
  if (page.value > 1) {
    page.value--
    await loadComments()
    // 滚动到顶部
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

// ================= 操作 =================
const handleFollow = () => {
  userStore.userInfo.isFollowing = true
}

const handleUnfollow = () => {
  userStore.userInfo.isFollowing = false
}

const handleMessage = () => {
  alert('私信功能开发中')
}

const handleEditProfile = () => {
  router.push('/profile/edit')
}

const goToPost = (id) => {
  if (id) {
    router.push(`/post/${id}`)
  }
}

const formatTime = (t) => {
  if (!t) return ''
  const date = new Date(t)
  const now = new Date()
  const diff = now - date

  // 小于1分钟
  if (diff < 60000) return '刚刚'
  // 小于1小时
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  // 小于24小时
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  // 小于7天
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}天前`

  // 否则显示日期
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

// ================= 初始化 =================
onMounted(async () => {
  await userStore.fetchUserById(userId)
  await switchTab('posts')
})
</script>

<style scoped>
/* 评论项样式 */
.comment-item {
  padding: 16px;
  background: #fff;
  border-radius: 12px;
  margin-bottom: 12px;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  border: 1px solid #eee;
}

.comment-item:hover {
  background: #f8f9fa;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  border-color: #ddd;
}

/* 评论内容 */
.comment-content {
  font-size: 15px;
  line-height: 1.5;
  color: #1a1a1a;
  margin-bottom: 8px;
  word-break: break-word;
}

/* 回复信息 */
.comment-reply-info {
  font-size: 13px;
  color: #666;
  background: #f5f7fa;
  padding: 8px 12px;
  border-radius: 8px;
  margin: 8px 0;
  border-left: 3px solid #3b82f6;
}

.reply-icon {
  margin-right: 4px;
  color: #3b82f6;
}

.reply-user {
  color: #3b82f6;
  font-weight: 500;
}

.reply-content-preview {
  color: #888;
}

/* 元信息 */
.comment-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #8a8a8a;
  margin-top: 8px;
}

.post-title {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #3b82f6;
}

.post-icon {
  font-size: 12px;
}

.divider {
  color: #ccc;
}

.comment-time {
  color: #999;
}

/* 空状态 */
.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #999;
  font-size: 14px;
}

/* 分页 */
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin-top: 24px;
  padding: 16px 0;
}

.page-btn {
  padding: 8px 16px;
  border: 1px solid #ddd;
  background: #fff;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
}

.page-btn:hover:not(:disabled) {
  background: #3b82f6;
  color: #fff;
  border-color: #3b82f6;
}

.page-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.page-info {
  font-size: 14px;
  color: #666;
}

/* 原有的其他样式保持不变 */
.profile-page {
  min-height: 100vh;
  background: #f5f7fa;
}

.container {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
}

.profile-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 24px;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.header-actions button {
  padding: 8px 16px;
  border: 1px solid #ddd;
  background: #fff;
  border-radius: 20px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
}

.header-actions button:hover {
  background: #f0f0f0;
}

.profile-content {
  background: #fff;
  border-radius: 16px;
  padding: 20px;
}

.profile-tabs {
  display: flex;
  gap: 24px;
  border-bottom: 1px solid #eee;
  margin-bottom: 20px;
}

.tab-btn {
  padding: 12px 0;
  background: none;
  border: none;
  font-size: 16px;
  color: #666;
  cursor: pointer;
  position: relative;
  transition: all 0.2s;
}

.tab-btn:hover {
  color: #3b82f6;
}

.tab-btn.active {
  color: #3b82f6;
  font-weight: 500;
}

.tab-btn.active::after {
  content: '';
  position: absolute;
  bottom: -1px;
  left: 0;
  right: 0;
  height: 2px;
  background: #3b82f6;
}

.tab-btn span {
  margin-left: 4px;
  font-size: 14px;
  color: #999;
}
</style>