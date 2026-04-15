<template>
  <div
      class="reply-item"
      :class="{ 'reply-item-nested': level > 0 }"
      @mouseenter="handleMouseEnter"
      @mouseleave="handleMouseLeave"
  >
    <div class="reply-content">
      <div class="reply-meta">
        <span class="reply-username">{{ reply.username }}</span>
        <span class="reply-floor">{{ reply.floor }}楼</span>
        <span class="reply-time">{{ formatTime(reply.createdAt) }}</span>
      </div>
      <div class="reply-text">
        <template v-if="reply.replyToUserName">
          <span class="reply-to">回复 @{{ reply.replyToUserName }}：</span>
        </template>
        {{ reply.content }}
      </div>
      <div class="reply-actions">
        <button class="reply-action-btn" @click="$emit('reply', reply)">回复</button>
        <button class="reply-action-btn like-btn" @click="$emit('like', reply)">
          👍 {{ reply.likeCount || 0 }}
        </button>
        <button v-if="canDelete" class="reply-action-btn delete-btn" @click="$emit('delete', reply.id)">
          删除
        </button>
      </div>
    </div>

    <!-- 子回复列表（递归） -->
    <div v-if="childReplies.length > 0" class="reply-children">
      <div class="reply-children-toggle" @click="toggleExpand">
        <span class="toggle-icon">{{ isExpanded ? '▼' : '▶' }}</span>
        <span class="toggle-text">{{ isExpanded ? '收起' : '展开' }} {{ childReplies.length }} 条回复</span>
        <span class="reply-hint">悬停自动展开</span>
      </div>
      <div v-show="isExpanded" class="reply-children-list">
        <ReplyItem
            v-for="childReply in childReplies"
            :key="childReply.id"
            :reply="childReply"
            :level="level + 1"
            :get-username-by-id="getUsernameById"
            :all-replies="allReplies"
            :expanded-replies="expandedReplies"
            @reply="$emit('reply', $event)"
            @like="$emit('like', $event)"
            @delete="$emit('delete', $event)"
            @toggle-reply="$emit('toggle-reply', $event)"
            @start-hover="$emit('start-hover', $event)"
            @clear-hover="$emit('clear-hover', $event)"
        />
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'ReplyItem',
  props: {
    reply: {
      type: Object,
      required: true
    },
    level: {
      type: Number,
      default: 0
    },
    getUsernameById: {
      type: Function,
      required: true
    },
    allReplies: {
      type: Array,
      default: () => []
    },
    expandedReplies: {
      type: Set,
      default: () => new Set()
    },
    hoverTimerMap: {
      type: Map,
      default: () => new Map()
    }
  },
  computed: {
    canDelete() {
      return this.reply.canDelete || false
    },
    childReplies() {
      return this.allReplies.filter(r => r.replyToFloor === this.reply.floor)
    },
    isExpanded() {
      return this.expandedReplies.has(this.reply.floor)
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
      return `${date.getMonth() + 1}月${date.getDate()}日`
    },
    handleMouseEnter() {
      if (this.childReplies.length > 0) {
        this.$emit('start-hover', this.reply.floor)
      }
    },
    handleMouseLeave() {
      if (this.childReplies.length > 0) {
        this.$emit('clear-hover', this.reply.floor)
      }
    },
    toggleExpand() {
      this.$emit('toggle-reply', this.reply.floor)
    }
  }
}
</script>

<style scoped src="./ReplyItem.css">
</style>