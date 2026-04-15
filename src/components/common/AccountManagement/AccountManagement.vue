<template>
  <div>
    <!-- 账户管理弹窗 -->
    <div class="modal-overlay" v-if="visible" @click.self="handleClose">
      <div class="account-modal">
        <div class="modal-header">
          <h3><i class="fas fa-user-cog"></i> 账户管理</h3>
          <button class="close-btn" @click="handleClose">&times;</button>
        </div>
        <div class="modal-body">
          <!-- 修改密码 -->
          <div class="account-section">
            <div class="section-header" @click="toggleSection('password')">
              <i class="fas fa-key"></i>
              <span>修改密码</span>
              <i :class="activeSection === 'password' ? 'fas fa-chevron-up' : 'fas fa-chevron-down'"></i>
            </div>
            <div class="section-content" v-show="activeSection === 'password'">
              <div class="form-group">
                <label>当前密码</label>
                <input type="password" v-model="passwordForm.currentPassword" placeholder="请输入当前密码">
              </div>
              <div class="form-group">
                <label>新密码</label>
                <input type="password" v-model="passwordForm.newPassword" placeholder="请输入新密码">
              </div>
              <div class="form-group">
                <label>确认新密码</label>
                <input type="password" v-model="passwordForm.confirmPassword" placeholder="请再次输入新密码">
              </div>
              <button class="submit-btn" @click="changePassword">确认修改</button>
              <p class="tip-text">密码长度6-20位，建议包含字母和数字</p>
            </div>
          </div>

          <!-- 找回密码（模拟） -->
          <div class="account-section">
            <div class="section-header" @click="toggleSection('find')">
              <i class="fas fa-question-circle"></i>
              <span>找回密码</span>
              <i :class="activeSection === 'find' ? 'fas fa-chevron-up' : 'fas fa-chevron-down'"></i>
            </div>
            <div class="section-content" v-show="activeSection === 'find'">
              <div class="form-group">
                <label>绑定手机号/邮箱</label>
                <input type="text" v-model="findForm.contact" placeholder="请输入注册时绑定的手机号或邮箱">
              </div>
              <div class="form-group">
                <label>验证码</label>
                <div class="captcha-group">
                  <input type="text" v-model="findForm.captcha" placeholder="请输入验证码">
                  <button class="captcha-btn" @click="sendCaptcha" :disabled="captchaSending">{{ captchaText }}</button>
                </div>
              </div>
              <button class="submit-btn" @click="findPassword">找回密码</button>
              <p class="tip-text">验证通过后，我们将重置您的密码，请记好您的新密码</p>
            </div>
          </div>

          <!-- 编辑个人资料 -->
          <div class="account-section">
            <div class="section-header" @click="toggleSection('profile')">
              <i class="fas fa-id-card"></i>
              <span>编辑个人资料</span>
              <i :class="activeSection === 'profile' ? 'fas fa-chevron-up' : 'fas fa-chevron-down'"></i>
            </div>
            <div class="section-content" v-show="activeSection === 'profile'">
              <div class="form-group">
                <label>昵称</label>
                <input type="text" v-model="profileForm.nickname" placeholder="请输入昵称">
              </div>
              <div class="form-group">
                <label>性别</label>
                <select v-model="profileForm.gender">
                  <option value="">保密</option>
                  <option value="男">男</option>
                  <option value="女">女</option>
                </select>
              </div>
              <div class="form-group">
                <label>生日</label>
                <input type="date" v-model="profileForm.birthday">
              </div>
              <div class="form-group">
                <label>个人简介</label>
                <textarea v-model="profileForm.bio" rows="3" placeholder="介绍一下自己吧~"></textarea>
              </div>
              <div class="form-group">
                <label>所在地</label>
                <input type="text" v-model="profileForm.location" placeholder="请输入所在地">
              </div>
              <div class="form-group">
                <label>个性签名</label>
                <input type="text" v-model="profileForm.signature" placeholder="请输入个性签名">
              </div>
              <button class="submit-btn" @click="saveProfile">保存修改</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, watch } from 'vue'
import { useUserStore } from '@/stores/user'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:visible', 'success'])

const userStore = useUserStore()

const activeSection = ref('password')

// 表单数据
const passwordForm = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const findForm = reactive({
  contact: '',
  captcha: ''
})

const profileForm = reactive({
  nickname: '',
  gender: '',
  birthday: '',
  bio: '',
  location: '',
  signature: ''
})

// 找回密码验证码相关
const captchaSending = ref(false)
const captchaText = ref('获取验证码')
let countdownTimer = null

// 监听弹窗打开，加载用户资料
watch(() => props.visible, (newVal) => {
  if (newVal && userStore.userInfo) {
    profileForm.nickname = userStore.userInfo.nickname || ''
    profileForm.gender = userStore.userInfo.gender || ''
    profileForm.birthday = userStore.userInfo.birthday || ''
    profileForm.bio = userStore.userInfo.bio || ''
    profileForm.location = userStore.userInfo.location || ''
    profileForm.signature = userStore.userInfo.signature || ''
  }
})

const handleClose = () => {
  emit('update:visible', false)
  // 重置表单
  passwordForm.currentPassword = ''
  passwordForm.newPassword = ''
  passwordForm.confirmPassword = ''
  findForm.contact = ''
  findForm.captcha = ''
  if (countdownTimer) {
    clearInterval(countdownTimer)
  }
  captchaSending.value = false
  captchaText.value = '获取验证码'
}

const toggleSection = (section) => {
  if (activeSection.value === section) {
    activeSection.value = null
  } else {
    activeSection.value = section
  }
}

// 修改密码逻辑
const changePassword = () => {
  if (!passwordForm.currentPassword) {
    alert('请输入当前密码')
    return
  }
  if (!passwordForm.newPassword) {
    alert('请输入新密码')
    return
  }
  if (passwordForm.newPassword.length < 6 || passwordForm.newPassword.length > 20) {
    alert('密码长度需为6-20位')
    return
  }
  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    alert('两次输入的新密码不一致')
    return
  }
  // 模拟验证当前密码
  if (passwordForm.currentPassword !== '123456') {
    alert('当前密码错误')
    return
  }
  alert('密码修改成功！请重新登录')
  passwordForm.currentPassword = ''
  passwordForm.newPassword = ''
  passwordForm.confirmPassword = ''
  emit('success', { type: 'password' })
}

// 找回密码 - 发送验证码
const sendCaptcha = () => {
  if (!findForm.contact) {
    alert('请输入手机号或邮箱')
    return
  }
  if (captchaSending.value) return

  captchaSending.value = true
  let countdown = 60
  captchaText.value = `${countdown}秒后重试`

  countdownTimer = setInterval(() => {
    countdown--
    if (countdown <= 0) {
      clearInterval(countdownTimer)
      captchaSending.value = false
      captchaText.value = '获取验证码'
    } else {
      captchaText.value = `${countdown}秒后重试`
    }
  }, 1000)

  setTimeout(() => {
    alert(`验证码已发送至 ${findForm.contact}，演示验证码为：123456`)
  }, 500)
}

const findPassword = () => {
  if (!findForm.contact) {
    alert('请输入手机号或邮箱')
    return
  }
  if (!findForm.captcha) {
    alert('请输入验证码')
    return
  }
  if (findForm.captcha !== '123456') {
    alert('验证码错误')
    return
  }
  alert(`验证码已发送至 ${findForm.contact}，请查收`)
  findForm.contact = ''
  findForm.captcha = ''
  activeSection.value = null
  emit('success', { type: 'findPassword' })
}

// 保存个人资料
const saveProfile = () => {
  if (!profileForm.nickname) {
    alert('昵称不能为空')
    return
  }
  // 更新userStore中的用户信息
  userStore.userInfo.nickname = profileForm.nickname
  userStore.userInfo.gender = profileForm.gender
  userStore.userInfo.birthday = profileForm.birthday
  userStore.userInfo.bio = profileForm.bio
  userStore.userInfo.location = profileForm.location
  userStore.userInfo.signature = profileForm.signature

  alert('个人资料修改成功！')
  emit('success', { type: 'profile', data: profileForm })
}
</script>

<style scoped src="./AccountManagement.css"></style>