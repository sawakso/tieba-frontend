<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="visible" class="modal-overlay" @click="handleClose">
        <div class="modal-container" @click.stop>
          <!-- 头部 -->
          <div class="modal-header">
            <h3 class="modal-title">好友申请</h3>
            <button class="close-btn" @click="handleClose">
              <span class="close-icon">✕</span>
            </button>
          </div>

          <!-- 标签切换 -->
          <div class="modal-tabs">
            <div
                class="tab-item"
                :class="{ active: activeTab === 'pending' }"
                @click="activeTab = 'pending'"
            >
              待处理申请
              <span v-if="pendingRequests.length > 0" class="tab-badge">{{ pendingRequests.length }}</span>
            </div>
            <div
                class="tab-item"
                :class="{ active: activeTab === 'send' }"
                @click="activeTab = 'send'"
            >
              添加好友
            </div>
          </div>

          <!-- 主体内容 -->
          <div class="modal-body">
            <!-- 待处理申请列表 -->
            <div v-if="activeTab === 'pending'" class="pending-list">
              <div v-if="loading" class="loading-state">
                <span class="loading-spinner"></span>
                <span>加载中...</span>
              </div>

              <div v-else-if="pendingRequests.length === 0" class="empty-state">
                <span class="empty-icon">📭</span>
                <span>暂无待处理的好友申请</span>
              </div>

              <div v-else class="request-list">
                <div v-for="req in pendingRequests" :key="req.id" class="request-item">
                  <img :src="req.fromUserAvatar || defaultAvatar" class="req-avatar" alt="头像" />
                  <div class="req-info">
                    <div class="req-name">{{ req.fromUserNickname || req.fromUsername || '未知用户' }}</div>
                    <div class="req-message" v-if="req.message">{{ req.message }}</div>
                    <div class="req-time">{{ formatTime(req.createTime) }}</div>
                  </div>
                  <div class="req-actions">
                    <button class="accept-btn" @click="handleAccept(req)" :disabled="processingId === req.id">
                      {{ processingId === req.id ? '处理中' : '接受' }}
                    </button>
                    <button class="reject-btn" @click="handleReject(req)" :disabled="processingId === req.id">
                      拒绝
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- 发送好友申请 -->
            <div v-else class="send-section">
              <div class="form-item">
                <label class="form-label">用户ID</label>
                <input
                    v-model="searchKeyword"
                    type="text"
                    class="search-input"
                    placeholder="输入对方的用户ID（数字）"
                    @keyup.enter="searchUser"
                />
                <button class="search-btn" @click="searchUser" :disabled="searching">
                  {{ searching ? '搜索中...' : '搜索' }}
                </button>
                <p class="input-hint">请输入对方的数字ID，可在用户主页查看</p>
              </div>

              <!-- 搜索结果 -->
              <div v-if="searchResult" class="search-result">
                <div class="result-item">
                  <img :src="searchResult.avatar || defaultAvatar" class="result-avatar" alt="头像" />
                  <div class="result-info">
                    <div class="result-name">{{ searchResult.nickname || searchResult.username }}</div>
                    <div class="result-id">ID: {{ searchResult.id }}</div>
                  </div>
                  <button
                      class="send-request-btn"
                      @click="showMessageInput = true"
                      v-if="!showMessageInput"
                  >
                    添加好友
                  </button>
                </div>

                <!-- 申请消息输入 -->
                <div v-if="showMessageInput" class="message-input-area">
                  <textarea
                      v-model="requestMessage"
                      class="message-input"
                      placeholder="发送好友申请（选填）"
                      maxlength="50"
                      rows="2"
                  ></textarea>
                  <div class="message-actions">
                    <span class="char-count">{{ requestMessage.length }}/50</span>
                    <button class="cancel-btn" @click="resetSearch">取消</button>
                    <button
                        class="confirm-btn"
                        @click="sendRequest"
                        :disabled="sending"
                    >
                      {{ sending ? '发送中...' : '发送申请' }}
                    </button>
                  </div>
                </div>
              </div>

              <div v-else-if="searched && !searchResult" class="no-result">
                <span>未找到该用户</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useUserStore } from '@/stores/user'
import defaultAvatar from '@/assets/images/default-avatar.png'
import {
  getPendingFriendRequests,
  acceptFriendRequest,
  rejectFriendRequest,
  sendFriendRequest as sendFriendRequestApi
} from '@/api/friend'
import request from '@/utils/request'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:visible', 'accept', 'reject'])

const userStore = useUserStore()

const activeTab = ref('pending')
const loading = ref(false)
const pendingRequests = ref([])
const processingId = ref(null)

// 搜索相关
const searchKeyword = ref('')
const searching = ref(false)
const searched = ref(false)
const searchResult = ref(null)
const showMessageInput = ref(false)
const requestMessage = ref('')
const sending = ref(false)

// 格式化时间
const formatTime = (timeStr) => {
  if (!timeStr) return ''
  const date = new Date(timeStr)
  const now = new Date()
  const diff = now - date

  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  if (diff < 2592000000) return `${Math.floor(diff / 86400000)}天前`

  return date.toLocaleDateString('zh-CN')
}

// 获取待处理申请
const fetchPendingRequests = async () => {
  loading.value = true
  try {
    const res = await getPendingFriendRequests()
    console.log('好友申请原始响应:', res)

    // 处理 Result 格式 { success, errorMsg, data, total }
    let responseData = res.data

    // 如果 success 为 false，说明请求失败
    if (responseData && responseData.success === false) {
      throw new Error(responseData.errorMsg || '获取好友申请失败')
    }

    // 获取实际数据（可能是 data.data 或直接是 data）
    const listData = responseData?.data || responseData

    console.log('解包后的数据:', listData, '是数组:', Array.isArray(listData))

    // 确保是数组
    if (Array.isArray(listData)) {
      pendingRequests.value = listData.map(item => ({
        id: item.id,
        fromUserId: item.fromUserId || item.from_user_id || item.fromUser?.id,
        fromUsername: item.fromUsername || item.from_user_name || item.fromUser?.username || '未知用户',
        fromUserNickname: item.fromUserNickname || item.from_user_nickname || item.fromUser?.nickname || '',
        fromUserAvatar: item.fromUserAvatar || item.from_user_avatar || item.fromUser?.avatar || '',
        message: item.message || '',
        createTime: item.createTime || item.create_time || item.createdAt || new Date().toISOString(),
        status: item.status
      }))
    } else {
      console.warn('返回数据不是数组:', listData)
      pendingRequests.value = []
    }

    console.log('处理后的申请列表:', pendingRequests.value)
  } catch (error) {
    console.error('获取好友申请失败:', error)
    pendingRequests.value = []

    // 如果是 401，已经在拦截器处理了，这里不重复提示
    if (error.response?.status !== 401) {
      alert(error.message || '获取好友申请失败')
    }
  } finally {
    loading.value = false
  }
}

// 搜索用户
const searchUser = async () => {
  const keyword = searchKeyword.value.trim()
  if (!keyword) {
    alert('请输入用户ID')
    return
  }

  // 验证是否为数字
  if (!/^\d+$/.test(keyword)) {
    alert('用户ID必须是数字')
    return
  }

  searching.value = true
  searched.value = false
  searchResult.value = null

  try {
    // 使用 GET /user/{id} 接口
    const res = await request.get(`/user/${keyword}`)

    const responseData = res.data

    // 处理 Result 格式
    if (responseData && responseData.success === false) {
      throw new Error(responseData.errorMsg || '搜索失败')
    }

    const data = responseData?.data || responseData

    if (data) {
      // 检查是否是当前用户自己
      if (data.id === userStore.userInfo?.id) {
        alert('不能添加自己为好友')
        searched.value = true
        return
      }

      searchResult.value = {
        id: data.id,
        username: data.username || '未知用户',
        nickname: data.nickname || data.username || '未知用户',
        avatar: data.avatar || ''
      }
    }
    searched.value = true
  } catch (error) {
    console.error('搜索用户失败:', error)

    let errorMsg = '搜索失败，请重试'
    if (error.response?.status === 404) {
      errorMsg = '未找到该用户，请检查用户ID是否正确'
    } else if (error.response?.status === 400) {
      errorMsg = '请输入有效的用户ID'
    } else if (error.message) {
      errorMsg = error.message
    }

    alert(errorMsg)
    searched.value = true
  } finally {
    searching.value = false
  }
}

// 重置搜索
const resetSearch = () => {
  searchKeyword.value = ''
  searchResult.value = null
  searched.value = false
  showMessageInput.value = false
  requestMessage.value = ''
}

// 发送好友申请
const sendRequest = async () => {
  if (!searchResult.value) return

  sending.value = true
  try {
    const res = await sendFriendRequestApi(searchResult.value.id, requestMessage.value)

    // 处理 Result 格式
    const responseData = res.data
    if (responseData && responseData.success === false) {
      throw new Error(responseData.errorMsg || '发送失败')
    }

    resetSearch()
    alert('好友申请已发送')
    emit('update:visible', false)
  } catch (error) {
    console.error('发送好友申请失败:', error)

    // 获取具体错误信息
    let errorMsg = '发送失败，请重试'

    if (error.response?.data) {
      const data = error.response.data
      if (data.errorMsg) {
        errorMsg = data.errorMsg
      } else if (data.message) {
        errorMsg = data.message
      }
    } else if (error.message) {
      errorMsg = error.message
    }

    alert(errorMsg)
  } finally {
    sending.value = false
  }
}

// 接受申请
const handleAccept = async (req) => {
  processingId.value = req.id
  try {
    const res = await acceptFriendRequest(req.id)

    // 处理 Result 格式
    const responseData = res.data
    if (responseData && responseData.success === false) {
      throw new Error(responseData.errorMsg || '操作失败')
    }

    pendingRequests.value = pendingRequests.value.filter(r => r.id !== req.id)
    emit('accept', req)
  } catch (error) {
    console.error('接受申请失败:', error)

    let errorMsg = '操作失败，请重试'
    if (error.response?.data?.errorMsg) {
      errorMsg = error.response.data.errorMsg
    } else if (error.message) {
      errorMsg = error.message
    }

    alert(errorMsg)
  } finally {
    processingId.value = null
  }
}

// 拒绝申请
const handleReject = async (req) => {
  processingId.value = req.id
  try {
    const res = await rejectFriendRequest(req.id)

    // 处理 Result 格式
    const responseData = res.data
    if (responseData && responseData.success === false) {
      throw new Error(responseData.errorMsg || '操作失败')
    }

    pendingRequests.value = pendingRequests.value.filter(r => r.id !== req.id)
    emit('reject', req)
  } catch (error) {
    console.error('拒绝申请失败:', error)

    let errorMsg = '操作失败，请重试'
    if (error.response?.data?.errorMsg) {
      errorMsg = error.response.data.errorMsg
    } else if (error.message) {
      errorMsg = error.message
    }

    alert(errorMsg)
  } finally {
    processingId.value = null
  }
}

// 关闭弹窗
const handleClose = () => {
  emit('update:visible', false)
  activeTab.value = 'pending'
  resetSearch()
}

// 监听 visible 变化
watch(() => props.visible, (newVal) => {
  if (newVal) {
    fetchPendingRequests()
  }
})
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 99999;
}

.modal-container {
  width: 90%;
  max-width: 480px;
  max-height: 80vh;
  background: #1a1a1a;
  border-radius: 20px;
  border: 1px solid #333;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 18px 20px;
  border-bottom: 1px solid #333;
}

.modal-title {
  font-size: 18px;
  font-weight: 600;
  color: #fff;
  margin: 0;
}

.close-btn {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  border-radius: 50%;
  cursor: pointer;
  color: #999;
  transition: all 0.2s;
}

.close-btn:hover {
  background-color: #333;
  color: #fff;
}

.close-icon {
  font-size: 18px;
}

/* 标签切换 */
.modal-tabs {
  display: flex;
  padding: 0 20px;
  border-bottom: 1px solid #333;
}

.tab-item {
  flex: 1;
  padding: 14px 0;
  text-align: center;
  font-size: 14px;
  color: #999;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.tab-item:hover {
  color: #ccc;
}

.tab-item.active {
  color: #00a1d6;
  border-bottom-color: #00a1d6;
}

.tab-badge {
  background-color: #ef4444;
  color: #fff;
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 10px;
}

/* 主体内容 */
.modal-body {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

/* 加载状态 */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
  color: #999;
  gap: 12px;
}

.loading-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid #333;
  border-top-color: #00a1d6;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
  color: #999;
  gap: 8px;
}

.empty-icon {
  font-size: 48px;
}

/* 申请列表 */
.request-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.request-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: #222;
  border-radius: 12px;
  border: 1px solid #333;
}

.req-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  object-fit: cover;
  background: #333;
}

.req-info {
  flex: 1;
}

.req-name {
  font-size: 15px;
  font-weight: 600;
  color: #fff;
  margin-bottom: 4px;
}

.req-message {
  font-size: 13px;
  color: #00a1d6;
  margin-bottom: 4px;
}

.req-time {
  font-size: 11px;
  color: #777;
}

.req-actions {
  display: flex;
  gap: 8px;
}

.accept-btn,
.reject-btn {
  padding: 6px 14px;
  border-radius: 20px;
  font-size: 12px;
  cursor: pointer;
  border: none;
  transition: all 0.2s;
}

.accept-btn {
  background: #00a1d6;
  color: #fff;
}

.accept-btn:hover:not(:disabled) {
  background: #0088b3;
}

.reject-btn {
  background: #333;
  color: #ccc;
}

.reject-btn:hover:not(:disabled) {
  background: #444;
}

.accept-btn:disabled,
.reject-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 发送申请区域 */
.send-section {
  padding: 8px 0;
}

.form-item {
  margin-bottom: 20px;
}

.form-label {
  display: block;
  font-size: 14px;
  color: #ccc;
  margin-bottom: 8px;
}

.search-input {
  width: 100%;
  padding: 12px 16px;
  background: #222;
  border: 1px solid #333;
  border-radius: 12px;
  color: #fff;
  font-size: 14px;
  outline: none;
  transition: border 0.2s;
  margin-bottom: 12px;
}

.search-input:focus {
  border-color: #00a1d6;
}

.search-btn {
  width: 100%;
  padding: 12px;
  background: #00a1d6;
  color: #fff;
  border: none;
  border-radius: 12px;
  font-size: 14px;
  cursor: pointer;
  transition: background 0.2s;
}

.search-btn:hover:not(:disabled) {
  background: #0088b3;
}

.search-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 搜索结果 */
.search-result {
  margin-top: 16px;
}

.result-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: #222;
  border-radius: 12px;
  border: 1px solid #333;
}

.result-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  object-fit: cover;
  background: #333;
}

.result-info {
  flex: 1;
}

.result-name {
  font-size: 15px;
  font-weight: 600;
  color: #fff;
  margin-bottom: 4px;
}

.result-id {
  font-size: 12px;
  color: #777;
}

.send-request-btn {
  padding: 8px 16px;
  background: #00a1d6;
  color: #fff;
  border: none;
  border-radius: 20px;
  font-size: 13px;
  cursor: pointer;
  transition: background 0.2s;
}

.send-request-btn:hover {
  background: #0088b3;
}

/* 申请消息输入 */
.message-input-area {
  margin-top: 16px;
}

.message-input {
  width: 100%;
  padding: 12px;
  background: #222;
  border: 1px solid #333;
  border-radius: 12px;
  color: #fff;
  font-size: 14px;
  outline: none;
  resize: vertical;
  font-family: inherit;
}

.message-input:focus {
  border-color: #00a1d6;
}

.message-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 12px;
}

.char-count {
  font-size: 12px;
  color: #777;
  margin-right: auto;
}

.cancel-btn,
.confirm-btn {
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 13px;
  cursor: pointer;
  border: none;
  transition: all 0.2s;
}

.cancel-btn {
  background: #333;
  color: #ccc;
}

.cancel-btn:hover {
  background: #444;
}

.confirm-btn {
  background: #00a1d6;
  color: #fff;
}

.confirm-btn:hover:not(:disabled) {
  background: #0088b3;
}

.confirm-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 无结果 */
.no-result {
  text-align: center;
  padding: 40px;
  color: #999;
}

/* 动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>