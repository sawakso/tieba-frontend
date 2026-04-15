<template>
  <Teleport to="body">
  <!-- 遮罩层 -->
  <Transition name="fade">
    <div v-if="visible" class="modal-overlay" @click="handleClose">
      <!-- 弹窗内容 -->
      <div class="modal-container" @click.stop>
        <div class="modal-header">
          <h3 class="modal-title">发布新帖子</h3>
          <button class="close-btn" @click="handleClose">
            <span class="close-icon">✕</span>
          </button>
        </div>

        <div class="modal-body">
          <!-- 贴吧选择 - 支持手动输入 -->
          <div class="form-item">
            <label class="form-label">
              <span class="required">*</span>
              选择贴吧
            </label>
            <div class="forum-selector-wrapper">
              <div class="forum-input-group">
                <input
                    v-model="forumInputValue"
                    type="text"
                    class="forum-input"
                    placeholder="输入吧名或选择已有贴吧"
                    @focus="showForumDropdown = true"
                    @input="handleForumInput"
                    @keydown.enter.prevent="createNewForum"
                />
                <button
                    v-if="forumInputValue && !isExistingForum"
                    class="create-forum-btn"
                    @click="createNewForum"
                    title="创建新贴吧"
                >
                  <i class="fas fa-plus"></i> 创建
                </button>
              </div>

              <!-- 贴吧下拉列表 -->
              <Transition name="dropdown">
                <div v-if="showForumDropdown && (filteredForums.length > 0 || forumInputValue)" class="forum-dropdown">
                  <!-- 搜索结果 -->
                  <div v-if="forumInputValue && !isExistingForum" class="dropdown-tip">
                    未找到 "{{ forumInputValue }}"，点击上方按钮创建
                  </div>

                  <!-- 我的贴吧列表 -->
                  <div v-for="forum in filteredForums" :key="forum.id" class="forum-option" @click="selectForum(forum)">
                    <img v-if="forum.avatar" :src="forum.avatar" class="forum-avatar" />
                    <div class="forum-info">
                      <span class="forum-name">{{ forum.name }}</span>
                      <span class="forum-member-count">{{ forum.memberCount || 0 }}人关注</span>
                    </div>
                    <span v-if="forum.isFollowed" class="followed-badge">已关注</span>
                  </div>

                  <!-- 加载更多 -->
                  <div v-if="hasMore" class="forum-option more-option" @click="loadMoreForums">
                    加载更多贴吧...
                  </div>
                </div>
              </Transition>
            </div>
          </div>

          <!-- 标题输入 -->
          <div class="form-item">
            <label class="form-label">
              <span class="required">*</span>
              标题
            </label>
            <input
                v-model="formData.title"
                type="text"
                class="title-input"
                placeholder="请填写标题（最多30字）"
                maxlength="30"
                @input="validateTitle"
            />
            <div class="char-count">{{ formData.title.length }}/30</div>
          </div>

          <!-- 内容输入 -->
          <div class="form-item">
            <label class="form-label">
              <span class="required">*</span>
              内容
            </label>
            <textarea
                v-model="formData.content"
                class="content-input"
                placeholder="请填写内容（最多5000字）"
                rows="8"
                maxlength="5000"
                @input="validateContent"
            ></textarea>
            <div class="char-count">{{ formData.content.length }}/5000</div>
          </div>

          <!-- 图片上传 -->
          <div class="form-item">
            <label class="form-label">图片</label>
            <div class="image-upload">
              <div
                  v-for="(img, index) in formData.images"
                  :key="index"
                  class="image-preview"
              >
                <img :src="img.url || img" class="preview-img" />
                <button class="remove-img" @click="removeImage(index)">✕</button>
              </div>
              <div v-if="formData.images.length < 9" class="upload-btn" @click="triggerUpload">
                <span class="upload-icon">+</span>
                <span class="upload-text">添加图片</span>
                <input
                    ref="fileInput"
                    type="file"
                    accept="image/*"
                    multiple
                    class="file-input"
                    @change="handleImageUpload"
                />
              </div>
            </div>
            <div class="upload-tip">最多上传9张图片，支持jpg、png格式</div>
          </div>

          <!-- 附加选项 -->
          <div class="form-item">
            <label class="form-label">附加选项</label>
            <div class="options">
              <label class="option-item">
                <input type="checkbox" v-model="formData.isAnonymous" />
                <span>匿名发帖</span>
              </label>
              <label class="option-item">
                <input type="checkbox" v-model="formData.disableComment" />
                <span>禁止回复</span>
              </label>
            </div>
          </div>

          <!-- 用户信息提示 -->
          <div class="user-info-tip" v-if="currentUser">
            <i class="fas fa-user-circle"></i>
            <span>发帖账号：{{ currentUser.nickname || currentUser.username }}</span>
            <span v-if="formData.isAnonymous" class="anonymous-tag">（匿名模式）</span>
          </div>

          <!-- 错误提示 -->
          <div v-if="errors.length" class="error-messages">
            <div v-for="error in errors" :key="error" class="error-item">
              <span class="error-icon">⚠️</span>
              <span>{{ error }}</span>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button class="cancel-btn" @click="handleClose">取消</button>
          <button
              class="submit-btn"
              @click="submitPost"
              :disabled="!isValid || submitting"
          >
            {{ submitting ? '发布中...' : '发布' }}
          </button>
        </div>
      </div>
    </div>
  </Transition>
  </Teleport>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user' // 导入 user store
import request from '@/utils/request'
import { getUserFollowedBars } from '@/api/userBar'


const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close', 'success'])

const router = useRouter()
const userStore = useUserStore() // 使用 user store
const fileInput = ref(null)
const submitting = ref(false)
const showForumDropdown = ref(false)
const forumInputValue = ref('')
const searchTimer = ref(null)

// 表单数据
const formData = reactive({
  forumId: null,
  forumName: '',
  title: '',
  content: '',
  images: [],
  isAnonymous: false,
  disableComment: false
})

// 错误信息
const errors = ref([])

// 贴吧列表相关
const myForums = ref([])
const searchForums = ref([])
const forumPage = ref(1)
const hasMore = ref(false)
const isSearching = ref(false)

// 【修改】当前登录用户 - 直接从 store 获取
const currentUser = computed(() => userStore.userInfo)

// 【修改】检查是否登录
const isLoggedIn = computed(() => userStore.isLoggedIn)

// 过滤后的贴吧列表
const filteredForums = computed(() => {
  if (forumInputValue.value && isSearching.value) {
    return searchForums.value
  }
  return myForums.value
})

// 检查是否是已存在的贴吧
const isExistingForum = computed(() => {
  if (!forumInputValue.value) return false
  return [...myForums.value, ...searchForums.value].some(
      forum => forum.name === forumInputValue.value
  )
})

// 选中的贴吧
const selectedForum = computed(() => {
  if (formData.forumId) {
    const forum = [...myForums.value, ...searchForums.value].find(f => f.id === formData.forumId)
    if (forum) return forum
  }
  if (formData.forumName) {
    return { id: null, name: formData.forumName }
  }
  return null
})

// 表单验证
const isValid = computed(() => {
  return (formData.forumId || formData.forumName) &&
      formData.title.trim() &&
      formData.content.trim()
})

// 验证标题
const validateTitle = () => {
  if (formData.title.length > 30) {
    formData.title = formData.title.slice(0, 30)
  }
}

// 验证内容
const validateContent = () => {
  if (formData.content.length > 5000) {
    formData.content = formData.content.slice(0, 5000)
  }
}

// 处理贴吧输入
const handleForumInput = () => {
  formData.forumId = null
  formData.forumName = ''

  if (searchTimer.value) clearTimeout(searchTimer.value)

  if (forumInputValue.value.trim()) {
    searchTimer.value = setTimeout(() => {
      searchForumsByName()
    }, 300)
  } else {
    searchForums.value = []
    isSearching.value = false
  }
}

// 搜索贴吧
const searchForumsByName = async () => {
  if (!forumInputValue.value.trim()) return

  isSearching.value = true
  try {
    const res = await request.get('/bars/page', {
      params: {
        page: 1,
        size: 20,
        name: forumInputValue.value
      }
    })

    searchForums.value = res.data?.data?.records || []
    hasMore.value = res.data?.data?.pages > 1

  } catch (error) {
    console.error('搜索贴吧失败:', error)
    searchForums.value = []
  }
}

// 加载更多贴吧
const loadMoreForums = async () => {
  if (!isSearching.value) return

  forumPage.value++
  try {
    const response = await request.get('/forums/search', {
      params: {
        keyword: forumInputValue.value,
        page: forumPage.value,
        limit: 20
      }
    })
    const newForums = response.data?.data || response.data || []
    searchForums.value.push(...newForums)
    hasMore.value = response.hasMore || false
  } catch (error) {
    console.error('加载更多失败:', error)
  }
}

// 创建新贴吧
const createNewForum = async () => {
  const forumName = forumInputValue.value.trim()
  if (!forumName) {
    errors.value.push('请输入贴吧名称')
    return
  }

  if (forumName.length > 20) {
    errors.value.push('贴吧名称不能超过20个字符')
    return
  }

  try {
    const response = await request.post('/forums/create', {
      name: forumName
    })

    const newForum = response.data?.data || response.data
    formData.forumId = newForum.id
    formData.forumName = newForum.name
    forumInputValue.value = newForum.name

    myForums.value.unshift(newForum)
    showForumDropdown.value = false
    errors.value = []

  } catch (error) {
    console.error('创建贴吧失败:', error)
    errors.value.push(error.response?.data?.message || '创建贴吧失败，请重试')
  }
}

// 选择已有贴吧
const selectForum = (forum) => {
  formData.forumId = forum.id
  formData.forumName = forum.name
  forumInputValue.value = forum.name
  showForumDropdown.value = false
  isSearching.value = false
  searchForums.value = []
}

// 获取我的贴吧列表
const fetchMyForums = async () => {
  try {
    const userId = currentUser.value.id
    const res = await getUserFollowedBars(userId)

    myForums.value = res.data?.data?.records || res.data?.data || []
  } catch (e) {
    console.error(e)
    myForums.value = []
  }
}

// 【修改】不再需要单独的 fetchCurrentUser，直接从 store 获取
// 只需要确保 store 已经初始化了用户信息

// 触发文件上传
const triggerUpload = () => {
  fileInput.value.click()
}

// 处理图片上传
const handleImageUpload = async (e) => {
  const files = Array.from(e.target.files)
  const maxSize = 5 * 1024 * 1024

  for (const file of files) {
    if (file.size > maxSize) {
      errors.value.push(`${file.name} 超过5MB限制`)
      continue
    }

    if (!file.type.startsWith('image/')) {
      errors.value.push(`${file.name} 不是图片文件`)
      continue
    }

    try {
      const formDataImg = new FormData()
      formDataImg.append('image', file)

      const response = await request.post('/upload/image', formDataImg, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })

      formData.images.push({
        url: response.data?.data?.url || response.data?.url,
        file: file
      })
    } catch (error) {
      console.error('图片上传失败:', error)
      errors.value.push(`${file.name} 上传失败`)
    }
  }

  e.target.value = ''
}

// 移除图片
const removeImage = (index) => {
  formData.images.splice(index, 1)
}

// 关闭弹窗
const handleClose = () => {
  if (submitting.value) return
  resetForm()
  emit('close')
}

// 重置表单
const resetForm = () => {
  formData.title = ''
  formData.content = ''
  formData.images = []
  formData.isAnonymous = false
  formData.disableComment = false
  formData.forumId = null
  formData.forumName = ''
  forumInputValue.value = ''
  errors.value = []
  showForumDropdown.value = false
  isSearching.value = false
  searchForums.value = []
}

// 【修改】提交帖子 - 使用 store 中的用户信息
const submitPost = async () => {
  // 验证
  errors.value = []

  // 【关键】检查是否登录
  if (!isLoggedIn.value || !currentUser.value) {
    errors.value.push('请先登录')
    // 可以触发登录弹窗
    setTimeout(() => {
      router.push('/login')
    }, 1500)
    return
  }

  if (!formData.forumId && !formData.forumName) {
    errors.value.push('请选择或输入贴吧名称')
  }
  if (!formData.title.trim()) {
    errors.value.push('请填写标题')
  }
  if (formData.title.length > 30) {
    errors.value.push('标题不能超过30个字')
  }
  if (!formData.content.trim()) {
    errors.value.push('请填写内容')
  }
  if (formData.content.length > 5000) {
    errors.value.push('内容不能超过5000个字')
  }

  if (errors.value.length > 0) return

  submitting.value = true

  try {
    const submitData = {
      forumId: formData.forumId,
      forumName: formData.forumName,
      title: formData.title.trim(),
      content: formData.content.trim(),
      images: formData.images.map(img => img.url || img),
      isAnonymous: formData.isAnonymous,
      disableComment: formData.disableComment,
      userId: currentUser.value.id  // 从 store 获取用户ID
    }

    const response = await request.post('/post/addMyPost', {
      barId: formData.forumId,   // ❗改字段名
      title: formData.title.trim(),
      content: formData.content.trim(),
      userId: currentUser.value.id
    })

    resetForm()
    emit('close')

  } catch (error) {
    console.error('发布失败:', error)
    errors.value.push(error.response?.data?.message || '发布失败，请重试')
  } finally {
    submitting.value = false
  }
}

// 点击外部关闭下拉菜单
const handleClickOutside = (e) => {
  if (!e.target.closest('.forum-selector-wrapper')) {
    showForumDropdown.value = false
  }
}

// 【修改】监听 visible 变化
watch(() => props.visible, async (newVal) => {
  if (newVal) {
    // 检查登录状态
    if (!isLoggedIn.value) {
      errors.value.push('请先登录后再发帖')
      setTimeout(() => {
        handleClose()
        router.push('/login')
      }, 1500)
      return
    }

    // 确保有用户信息
    if (!currentUser.value) {
      // 尝试从 store 初始化或重新获取
      await userStore.initUser()
      if (!currentUser.value) {
        errors.value.push('获取用户信息失败，请重新登录')
        setTimeout(() => {
          handleClose()
          router.push('/login')
        }, 1500)
        return
      }
    }

    // 获取贴吧列表
    await fetchMyForums()
  } else {
    resetForm()
  }
})

// 生命周期
onMounted(() => {
  window.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  window.removeEventListener('click', handleClickOutside)
  if (searchTimer.value) clearTimeout(searchTimer.value)
})
</script>

<style scoped src="./PostModal.css"></style>
