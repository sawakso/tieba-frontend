<template>
  <div class="post-detail">
    <!-- 加载状态 -->
    <div v-if="loading" class="loading">
      <div class="loading-spinner"></div>
      <span>加载中...</span>
    </div>

    <!-- 帖子内容 -->
    <div v-else-if="postDetail" class="post">
      <h2>{{ postDetail.title }}</h2>
      <div class="post-meta">
        <span class="user-name">{{ postDetail.userName || postDetail.user?.name || '匿名' }}</span>
        <span class="post-time">{{ formatTime(postDetail.createdAt) }}</span>
      </div>
      <p class="post-content">{{ postDetail.content }}</p>
    </div>

    <div v-else class="error">
      <span class="error-icon">⚠️</span>
      <span>帖子不存在或加载失败</span>
    </div>

    <!-- 评论区 -->
    <div class="comments-section">
      <div class="comments-header">
        <h3>回复</h3>
        <span class="comments-count">共{{ total }}条回复</span>
      </div>

      <!-- 发布主评论的表单 -->
      <div class="comment-form">
        <textarea
            v-model="newComment"
            placeholder="发表你的看法..."
            rows="3"
            maxlength="1000"
        ></textarea>
        <div class="form-actions">
          <span class="char-count">{{ newComment.length }}/1000</span>
          <button class="publish-btn" @click="submitComment" :disabled="submitting">
            {{ submitting ? '发布中...' : '发布' }}
          </button>
        </div>
      </div>

      <!-- 渲染评论列表 -->
      <div v-if="displayComments.length > 0" class="comments-list">
        <div
            v-for="(comment, index) in displayComments"
            :key="comment.id"
            class="comment-thread"
            :class="{ 'comment-thread-last': index === displayComments.length - 1 }"
        >
          <!-- 主评论 -->
          <div class="comment-main">
            <CommentItem
                :comment="comment"
                @reply="handleReply"
                @like="handleLike"
                @delete="handleDelete"
            />
          </div>

          <!-- 楼中楼区域 - 添加鼠标悬停事件 -->
          <div
              v-if="getReplies(comment.floor).length > 0"
              class="louzhonglou-wrapper"
              @mouseenter="startHoverTimer(comment.floor)"
              @mouseleave="clearHoverTimer(comment.floor)"
          >
            <div class="louzhonglou-title">
              <span class="louzhonglou-icon">{{ isRepliesExpanded(comment.floor) ? '▼' : '▶' }}</span>
              <span>共{{ getReplies(comment.floor).length }}条回复</span>
              <span class="louzhonglou-hint">悬停自动展开</span>
            </div>
            <div v-show="isRepliesExpanded(comment.floor)" class="louzhonglou-list">
              <ReplyItem
                  v-for="reply in getTopLevelReplies(comment.floor)"
                  :key="reply.id"
                  :reply="reply"
                  :get-username-by-id="getUsernameById"
                  :all-replies="getAllRepliesInThread(comment.floor)"
                  :expanded-replies="expandedReplies"
                  :hover-timer-map="hoverTimerMap"
                  @reply="handleReplyToReply"
                  @like="handleLike"
                  @delete="handleDelete"
                  @toggle-reply="toggleSingleReply"
                  @start-hover="startReplyHoverTimer"
                  @clear-hover="clearReplyHoverTimer"
              />
            </div>
          </div>
        </div>
      </div>

      <div v-else-if="comments && comments.length === 0" class="no-comments">
        <span class="no-comments-icon">📝</span>
        <span>暂无评论，快来抢沙发吧~</span>
      </div>
    </div>

    <!-- 回复弹窗 -->
    <div v-if="replyTarget" class="reply-modal" @click.self="cancelReply">
      <div class="reply-modal-content">
        <div class="reply-header">
          <span class="reply-title">回复 {{ replyTarget.type === 'main' ? '@' + replyTarget.comment.username : replyTarget.comment.username }}</span>
          <button class="close-btn" @click="cancelReply">×</button>
        </div>
        <textarea
            v-model="replyContent"
            :placeholder="getReplyPlaceholder()"
            rows="3"
            maxlength="500"
            autofocus
        ></textarea>
        <div class="form-actions">
          <span class="char-count">{{ replyContent.length }}/500</span>
          <div class="reply-buttons">
            <button class="cancel-btn" @click="cancelReply">取消</button>
            <button class="publish-btn" @click="submitReply" :disabled="replying">
              {{ replying ? '发布中...' : '发布' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { usePostStore } from '@/stores/post'
import { useCommentStore } from '@/stores/comment'
import { mapState, mapActions } from 'pinia'
import CommentItem from './CommentItem.vue'
import ReplyItem from './ReplyItem.vue'

export default {
  components: {
    CommentItem,
    ReplyItem
  },

  data() {
    return {
      newComment: '',
      replyTarget: null,
      replyContent: '',
      userMap: new Map(),
      replying: false,
      submitting: false,
      mainComments: [],
      replyMap: new Map(),
      // 展开/收起状态管理
      expandedThreads: new Set(),  // 存储展开的楼中楼线程（主评论的floor）
      expandedReplies: new Set(),   // 存储展开的单条回复的floor
      // 悬停定时器管理
      hoverTimerMap: new Map(),     // 存储楼中楼的悬停定时器
      replyHoverTimerMap: new Map() // 存储回复的悬停定时器
    }
  },

  computed: {
    ...mapState(usePostStore, ['postDetail', 'loading']),
    ...mapState(useCommentStore, ['comments', 'total']),

    displayComments() {
      return this.mainComments.sort((a, b) => a.floor - b.floor)
    }
  },

  async created() {
    await this.loadData()
    // 默认不展开，等待鼠标悬停
    // this.expandAllThreads() // 注释掉，改为悬停展开
  },

  methods: {
    ...mapActions(usePostStore, ['fetchPostDetail']),
    ...mapActions(useCommentStore, ['fetchComments', 'addComment', 'replyComment', 'deleteComment', 'likeComment', 'clearComments']),

    // 格式化时间
    formatTime(timestamp) {
      if (!timestamp) return '刚刚'
      const date = new Date(timestamp)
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
    },

    getReplies(floor) {
      const replies = this.replyMap.get(floor) || []
      return replies.sort((a, b) => a.floor - b.floor)
    },

    getUsernameById(userId) {
      return this.userMap.get(userId) || `用户${userId}`
    },

    buildTiebaStructure(comments) {
      if (!comments || !Array.isArray(comments)) return

      this.mainComments = []
      this.replyMap.clear()
      this.userMap.clear()

      const sorted = [...comments].sort((a, b) => a.floor - b.floor)

      sorted.forEach(comment => {
        if (comment.userId && comment.username) {
          this.userMap.set(comment.userId, comment.username)
        }
      })

      sorted.forEach(comment => {
        if (!comment.replyToFloor) {
          this.mainComments.push(comment)
        } else {
          const targetFloor = comment.replyToFloor
          if (!this.replyMap.has(targetFloor)) {
            this.replyMap.set(targetFloor, [])
          }
          this.replyMap.get(targetFloor).push(comment)
        }
      })

      console.log('主评论:', this.mainComments)
      console.log('楼中楼映射:', this.replyMap)
    },

    async loadData() {
      const postId = this.$route.params.id

      try {
        await this.fetchPostDetail(postId)
        await this.fetchComments(postId)

        console.log('原始评论数据:', this.comments)

        this.buildTiebaStructure(this.comments)

      } catch (error) {
        console.error('加载数据时出错:', error)
      }
    },

    getTopLevelReplies(parentFloor) {
      const allReplies = this.replyMap.get(parentFloor) || []
      return allReplies.filter(r => r.replyToFloor === parentFloor)
    },

    getAllRepliesInThread(parentFloor) {
      const result = []

      const collect = (floor) => {
        const replies = this.replyMap.get(floor) || []
        replies.forEach(reply => {
          result.push(reply)
          collect(reply.floor)
        })
      }

      collect(parentFloor)
      return result
    },

    // 楼中楼悬停展开/收起
    startHoverTimer(floor) {
      // 清除之前的定时器
      if (this.hoverTimerMap.has(floor)) {
        clearTimeout(this.hoverTimerMap.get(floor))
        this.hoverTimerMap.delete(floor)
      }

      // 延迟200ms展开，避免误触
      const timer = setTimeout(() => {
        if (!this.expandedThreads.has(floor)) {
          this.expandedThreads.add(floor)
          this.expandedThreads = new Set(this.expandedThreads)
        }
        this.hoverTimerMap.delete(floor)
      }, 200)

      this.hoverTimerMap.set(floor, timer)
    },

    clearHoverTimer(floor) {
      // 清除展开定时器
      if (this.hoverTimerMap.has(floor)) {
        clearTimeout(this.hoverTimerMap.get(floor))
        this.hoverTimerMap.delete(floor)
      }

      // 延迟300ms收起，给用户移动到楼中楼内容区域的时间
      const timer = setTimeout(() => {
        if (this.expandedThreads.has(floor)) {
          this.expandedThreads.delete(floor)
          this.expandedThreads = new Set(this.expandedThreads)
        }
        this.hoverTimerMap.delete(floor)
      }, 300)

      this.hoverTimerMap.set(floor, timer)
    },

    // 回复的悬停展开/收起
    startReplyHoverTimer(floor) {
      if (this.replyHoverTimerMap.has(floor)) {
        clearTimeout(this.replyHoverTimerMap.get(floor))
        this.replyHoverTimerMap.delete(floor)
      }

      const timer = setTimeout(() => {
        if (!this.expandedReplies.has(floor)) {
          this.expandedReplies.add(floor)
          this.expandedReplies = new Set(this.expandedReplies)
        }
        this.replyHoverTimerMap.delete(floor)
      }, 200)

      this.replyHoverTimerMap.set(floor, timer)
    },

    clearReplyHoverTimer(floor) {
      if (this.replyHoverTimerMap.has(floor)) {
        clearTimeout(this.replyHoverTimerMap.get(floor))
        this.replyHoverTimerMap.delete(floor)
      }

      const timer = setTimeout(() => {
        if (this.expandedReplies.has(floor)) {
          this.expandedReplies.delete(floor)
          this.expandedReplies = new Set(this.expandedReplies)
        }
        this.replyHoverTimerMap.delete(floor)
      }, 300)

      this.replyHoverTimerMap.set(floor, timer)
    },

    // 手动点击切换（保留点击功能）
    toggleReplies(floor) {
      // 清除悬停定时器
      if (this.hoverTimerMap.has(floor)) {
        clearTimeout(this.hoverTimerMap.get(floor))
        this.hoverTimerMap.delete(floor)
      }

      if (this.expandedThreads.has(floor)) {
        this.expandedThreads.delete(floor)
      } else {
        this.expandedThreads.add(floor)
      }
      this.expandedThreads = new Set(this.expandedThreads)
    },

    isRepliesExpanded(floor) {
      return this.expandedThreads.has(floor)
    },

    toggleSingleReply(floor) {
      // 清除悬停定时器
      if (this.replyHoverTimerMap.has(floor)) {
        clearTimeout(this.replyHoverTimerMap.get(floor))
        this.replyHoverTimerMap.delete(floor)
      }

      if (this.expandedReplies.has(floor)) {
        this.expandedReplies.delete(floor)
      } else {
        this.expandedReplies.add(floor)
      }
      this.expandedReplies = new Set(this.expandedReplies)
    },

    isReplyExpanded(floor) {
      return this.expandedReplies.has(floor)
    },

    getReplyPlaceholder() {
      if (!this.replyTarget) return '请输入回复内容'
      return `回复 @${this.replyTarget.comment.username}：`
    },

    handleReply(comment) {
      this.replyTarget = {
        type: 'main',
        comment: comment
      }
      this.replyContent = ''
    },

    handleReplyToReply(reply) {
      this.replyTarget = {
        type: 'reply',
        comment: reply
      }
      this.replyContent = ''
    },

    cancelReply() {
      this.replyTarget = null
      this.replyContent = ''
    },

    async submitComment() {
      if (!this.newComment.trim()) {
        alert('请输入评论内容')
        return
      }

      const postId = this.$route.params.id
      const result = await this.addComment(postId, this.newComment.trim())

      if (result.success) {
        this.newComment = ''
        alert('评论发布成功！')
        await this.loadData()
      } else {
        alert(result.error || '发布失败')
      }
    },

    async submitReply() {
      if (!this.replyContent.trim()) {
        alert('请输入回复内容')
        return
      }

      const postId = this.$route.params.id
      const targetComment = this.replyTarget.comment

      const result = await this.replyComment(
          postId,
          targetComment,
          this.replyContent.trim()
      )

      if (result.success) {
        this.cancelReply()
        alert('回复发布成功！')
        await this.loadData()
      } else {
        alert(result.error || '回复失败')
      }
    },

    async handleLike(comment) {
      const result = await this.likeComment(comment.id)
      if (!result.success) {
        alert(result.error || '点赞失败')
      }
    },

    async handleDelete(commentId) {
      if (!confirm('确定删除这条评论吗？')) return

      const postId = this.$route.params.id
      const result = await this.deleteComment(postId, commentId)

      if (result.success) {
        alert('删除成功')
        await this.loadData()
      } else {
        alert(result.error || '删除失败')
      }
    }
  },

  beforeUnmount() {
    this.clearComments()
    // 清理所有定时器
    this.hoverTimerMap.forEach(timer => clearTimeout(timer))
    this.replyHoverTimerMap.forEach(timer => clearTimeout(timer))
  }
}
</script>

<style scoped src="./PostDetail.css">
</style>