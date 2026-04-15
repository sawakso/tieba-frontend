<!-- CommentItem.vue - 修改版 -->
<template>
  <div class="comment-item">
    <!-- 评论主体 -->
    <div class="comment-content">
      <div class="comment-header">
        <strong class="username">{{ comment.username }}</strong>
        <span class="floor">#{{ comment.floor }}楼</span>
        <span class="time">{{ formatTime(comment.createTime || comment.createdAt) }}</span>
      </div>

      <div class="comment-body">
        <span v-if="comment.replyToUserId" class="reply-to">
          回复 @{{ getReplyUsername(comment.replyToUserId) }}:
        </span>
        {{ comment.content }}
      </div>

      <div class="comment-actions">
        <button @click="handleReply">💬 回复</button>
        <button v-if="isAuthor" @click="handleDelete" class="delete-btn">🗑️ 删除</button>
      </div>
    </div>

    <!-- 🔥 子评论：根据 replyToFloor 递归渲染 -->
    <div v-if="getChildComments().length > 0" class="comment-children">
      <CommentItem
          v-for="child in getChildComments()"
          :key="child.id"
          :comment="child"
          :reply-to-user="replyToUser"
          :all-comments="allComments"
          @reply="handleChildReply"
          @delete="$emit('delete', $event)"
      />
    </div>
  </div>
</template>

<script>
export default {
  name: 'CommentItem',
  props: {
    comment: {
      type: Object,
      required: true
    },
    replyToUser: {
      type: Function,
      default: null
    },
    // 🔥 新增：传入所有评论数据，用于查找子评论
    allComments: {
      type: Array,
      default: () => []
    }
  },
  computed: {
    isAuthor() {
      const currentUser = JSON.parse(localStorage.getItem('user') || '{}')
      return this.comment.userId === currentUser.id
    }
  },
  methods: {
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
      return date.toLocaleDateString()
    },

    getReplyUsername(userId) {
      if (this.replyToUser) {
        return this.replyToUser(userId)
      }
      return `用户${userId}`
    },

    // 🔥 获取当前评论的直接子评论
    getChildComments() {
      if (!this.allComments.length) return []
      return this.allComments.filter(c => c.replyToFloor === this.comment.floor)
    },

    handleReply() {
      this.$emit('reply', this.comment)
    },

    handleChildReply(childComment) {
      this.$emit('reply', childComment)
    },

    handleDelete() {
      this.$emit('delete', this.comment.id)
    }
  }
}
</script>

<style scoped src="./CommentItem.css">

</style>