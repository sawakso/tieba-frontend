<template>
  <div class="post-detail">
    <!-- 加载状态 -->
    <div v-if="loadingPost" class="loading-container">
      <div class="loading-spinner"></div>
      <p>加载中...</p>
    </div>

    <!-- 帖子内容 -->
    <div class="container" v-else-if="post">
      <!-- 帖子头部 -->
      <div class="post-header">
        <div class="post-author">
          <div class="avatar">
            <img :src="defaultAvatar" alt="头像">
          </div>
          <div class="author-info">
            <div class="author-name">{{ post.author || '匿名用户' }}</div>
            <div class="post-meta">
              <span>{{ formatTime(post.createTime) }}</span>
              <span v-if="post.ipLocation">IP属地：{{ post.ipLocation }}</span>
            </div>
          </div>
        </div>

        <div class="post-actions">
          <button class="action-btn" @click="handleLike">
            <i class="icon-like"></i>
            <span>{{ post.likes || 0 }}</span>
          </button>
          <button class="action-btn" @click="handleShare">
            <i class="icon-share"></i>
            <span>分享</span>
          </button>
          <button v-if="isAuthor" class="action-btn" @click="handleDelete">
            <i class="icon-delete"></i>
            <span>删除</span>
          </button>
        </div>
      </div>

      <!-- 帖子标题 -->
      <h1 class="post-title">{{ post.title }}</h1>

      <!-- 帖子内容 -->
      <div class="post-content" v-html="post.content"></div>

      <!-- 帖子底部信息 -->
      <div class="post-footer">
        <span class="view-count">{{ post.viewCount || 0 }}阅读</span>
        <span class="comment-count">{{ comments.length }}回复</span>
      </div>

      <!-- 评论区域 -->
      <div class="comments-section">
        <div class="comments-header">
          <h3>全部回复</h3>
          <div class="sort-buttons">
            <button
                :class="['sort-btn', { active: currentSort === 'newest' }]"
                @click="changeSort('newest')"
            >
              最新
            </button>
            <button
                :class="['sort-btn', { active: currentSort === 'hot' }]"
                @click="changeSort('hot')"
            >
              热门
            </button>
            <button
                :class="['sort-btn', { active: currentSort === 'oldest' }]"
                @click="changeSort('oldest')"
            >
              最早
            </button>
          </div>
        </div>

        <!-- 评论输入框 -->
        <div class="comment-input-wrapper">
          <div class="comment-avatar">
            <img :src="defaultAvatar" alt="头像">
          </div>
          <div class="comment-input-area">
            <textarea
                v-model="newComment"
                placeholder="发表你的看法..."
                rows="3"
                maxlength="500"
            ></textarea>
            <div class="input-footer">
              <span class="char-count">{{ newComment.length }}/500</span>
              <button
                  class="submit-btn"
                  @click="submitComment"
                  :disabled="!newComment.trim()"
              >
                发布
              </button>
            </div>
          </div>
        </div>

        <!-- 评论列表 -->
        <div class="comments-list">
          <Comment
              v-for="comment in sortedComments"
              :key="comment.id"
              :comment="comment"
              @reply="handleReply"
              @like="handleCommentLike"
              @delete="handleDeleteComment"
          />
        </div>

        <!-- 加载更多 -->
        <div class="load-more" v-if="hasMoreComments">
          <button
              @click="loadMoreComments"
              :disabled="loadingComments"
              class="load-more-btn"
          >
            {{ loadingComments ? '加载中...' : '加载更多回复' }}
          </button>
        </div>

        <!-- 暂无评论 -->
        <div class="no-comments" v-else-if="comments.length === 0">
          <p>暂无评论，快来抢沙发吧~</p>
        </div>
      </div>
    </div>

    <!-- 帖子不存在 -->
    <div v-else class="error-container">
      <p>帖子不存在或已被删除</p>
      <button @click="$router.back()" class="back-btn">返回上一页</button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Comment from '../../components/Comment/Comment.vue'
import { getPostDetail, getComments } from '@/api/post.js'
import defaultAvatar from '@/assets/images/default-avatar.png'

const route = useRoute()
const router = useRouter()
const postId = route.params.id || route.query.id

const post = ref(null)
const comments = ref([])
const loadingPost = ref(true)
const loadingComments = ref(false)
const hasMoreComments = ref(true)
const commentPage = ref(1)
const newComment = ref('')
const currentSort = ref('newest')
const totalComments = ref(0) // 添加总评论数

// 判断是否为作者
const isAuthor = computed(() => {
  const currentUser = JSON.parse(localStorage.getItem('user') || '{}')
  return post.value && post.value.userId === currentUser.id
})

// 评论排序 - 由于数据结构改变，排序函数需要调整
const sortedComments = computed(() => {
  if (!comments.value?.length) return []
  let sorted = [...comments.value]
  if (currentSort.value === 'hot') {
    // 热门排序：根据点赞数排序（如果有点赞字段）
    sorted.sort((a, b) => (b.likes || 0) - (a.likes || 0))
  } else if (currentSort.value === 'newest') {
    sorted.sort((a, b) => new Date(b.createTime) - new Date(a.createTime))
  } else if (currentSort.value === 'oldest') {
    sorted.sort((a, b) => new Date(a.createTime) - new Date(b.createTime))
  }
  return sorted
})

// 格式化时间
const formatTime = (time) => {
  if (!time) return '刚刚'
  const date = new Date(time.replace(/-/g, '/')) // ✅改这里
  const now = new Date()
  const diff = now - date
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes}分钟前`
  if (hours < 24) return `${hours}小时前`
  if (days < 7) return `${days}天前`
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

// 切换排序
const changeSort = (sort) => {
  currentSort.value = sort
  commentPage.value = 1
  fetchComments()
}

// 获取帖子详情
const fetchPost = async () => {
  if (!postId) return
  loadingPost.value = true
  try {
    const res = await getPostDetail(postId)
    // 根据你的后端返回结构调整
    if (res?.data?.success && res?.data?.data) {
      post.value = res.data.data
    } else if (res?.data) {
      post.value = res.data
    } else {
      post.value = null
    }
  } catch (e) {
    console.error(e)
    post.value = null
  } finally {
    loadingPost.value = false
  }
}

// 获取评论 - 修改这里以适应新的数据结构
// 修改 fetchComments 函数
const fetchComments = async () => {
  if (!post.value?.id) return
  loadingComments.value = true
  try {
    const res = await getComments(post.value.id, commentPage.value, currentSort.value)
    console.log('评论数据:', res) // 调试用

    // 统一处理各种可能的返回格式
    let commentsData = []
    let total = 0

    if (res?.data?.success) {
      commentsData = res.data.data || []
      total = res.data.total || 0
    } else if (res?.data && Array.isArray(res.data)) {
      commentsData = res.data
      total = commentsData.length
    } else if (res?.data?.data && Array.isArray(res.data.data)) {
      commentsData = res.data.data
      total = res.data.total || commentsData.length
    } else if (Array.isArray(res)) {
      commentsData = res
      total = commentsData.length
    }

    console.log('处理后的评论数据:', commentsData) // 调试用
    console.log('是否有children:', commentsData[0]?.children) // 检查嵌套数据

    if (commentPage.value === 1) {
      comments.value = commentsData
    } else {
      comments.value = [...comments.value, ...commentsData]
    }

    totalComments.value = total
    hasMoreComments.value = comments.value.length < totalComments.value

  } catch (e) {
    console.error('获取评论失败:', e)
  } finally {
    loadingComments.value = false
  }
}

// 加载更多
const loadMoreComments = () => {
  if (!hasMoreComments.value || loadingComments.value) return
  commentPage.value++
  fetchComments()
}

// 提交评论
const submitComment = async () => {
  if (!newComment.value.trim()) return

  // TODO: 调用API提交评论
  // 临时模拟提交
  const tempComment = {
    id: Date.now(),
    postId: post.value.id,
    userId: JSON.parse(localStorage.getItem('user') || '{}').id,
    parentId: null,
    rootId: null,
    content: newComment.value,
    author: JSON.parse(localStorage.getItem('user') || '{}').username || '我',
    createTime: new Date().toISOString(),
    updateTime: new Date().toISOString(),
    children: []
  }

  comments.value.unshift(tempComment)
  newComment.value = ''
}

// 评论操作
const handleReply = (comment) => {
  console.log('回复评论:', comment)
  // 可以在这里打开回复输入框
}

const handleCommentLike = (comment) => {
  console.log('点赞评论:', comment)
  // TODO: 调用API点赞
}

const handleDeleteComment = (comment) => {
  if (confirm('确定要删除这条评论吗？')) {
    // 递归删除评论及其子评论
    const deleteCommentById = (commentsList, commentId) => {
      return commentsList.filter(item => {
        if (item.id === commentId) {
          return false
        }
        if (item.children && item.children.length) {
          item.children = deleteCommentById(item.children, commentId)
        }
        return true
      })
    }
    comments.value = deleteCommentById(comments.value, comment.id)
  }
}

// 帖子操作
const handleLike = () => {
  console.log('点赞帖子')
}

const handleShare = () => {
  console.log('分享帖子')
}

const handleDelete = () => {
  if (confirm('确定要删除这个帖子吗？')) {
    console.log('删除帖子')
    router.back()
  }
}

// 初始化
onMounted(async () => {
  await fetchPost()
  if (post.value) {
    await fetchComments()
  }
})
</script>

<style scoped src="./Post.css"></style>