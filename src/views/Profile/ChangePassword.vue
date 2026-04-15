<template>
  <div class="change-password-page">
    <div class="container">
      <div class="password-card">
        <div class="card-header">
          <h2>修改密码</h2>
          <button class="close-btn" @click="router.back()">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <div class="card-body">
          <div class="form-group">
            <label>当前密码</label>
            <div class="password-input">
              <input
                  v-model="form.oldPassword"
                  :type="showOldPassword ? 'text' : 'password'"
                  placeholder="请输入当前密码"
              >
              <i
                  :class="showOldPassword ? 'fas fa-eye-slash' : 'fas fa-eye'"
                  @click="showOldPassword = !showOldPassword"
              ></i>
            </div>
          </div>

          <div class="form-group">
            <label>新密码</label>
            <div class="password-input">
              <input
                  v-model="form.newPassword"
                  :type="showNewPassword ? 'text' : 'password'"
                  placeholder="请输入新密码"
                  @input="validatePassword"
              >
              <i
                  :class="showNewPassword ? 'fas fa-eye-slash' : 'fas fa-eye'"
                  @click="showNewPassword = !showNewPassword"
              ></i>
            </div>
            <div class="password-strength" v-if="form.newPassword">
              <div class="strength-bar">
                <div :class="['strength-level', strengthClass]"></div>
              </div>
              <span class="strength-text">{{ strengthText }}</span>
            </div>
          </div>

          <div class="form-group">
            <label>确认新密码</label>
            <div class="password-input">
              <input
                  v-model="form.confirmPassword"
                  :type="showConfirm ? 'text' : 'password'"
                  placeholder="请再次输入新密码"
              >
              <i
                  :class="showConfirm ? 'fas fa-eye-slash' : 'fas fa-eye'"
                  @click="showConfirm = !showConfirm"
              ></i>
            </div>
            <div class="error-message" v-if="passwordMismatch">
              两次输入的密码不一致
            </div>
          </div>

          <div class="form-actions">
            <button class="cancel-btn" @click="router.back()">取消</button>
            <button
                class="submit-btn"
                @click="handleChangePassword"
                :disabled="!isFormValid || changing"
            >
              {{ changing ? '修改中...' : '确认修改' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessage } from 'element-plus'

const router = useRouter()
const userStore = useUserStore()
const changing = ref(false)

const form = ref({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const showOldPassword = ref(false)
const showNewPassword = ref(false)
const showConfirm = ref(false)

// 密码强度验证
const validatePassword = () => {
  const password = form.value.newPassword
  let strength = 0
  if (password.length >= 8) strength++
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++
  if (/\d/.test(password)) strength++
  if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) strength++
  return strength
}

const strengthClass = computed(() => {
  const strength = validatePassword()
  if (strength === 0) return 'strength-0'
  if (strength === 1) return 'strength-1'
  if (strength === 2) return 'strength-2'
  if (strength === 3) return 'strength-3'
  return 'strength-4'
})

const strengthText = computed(() => {
  const strength = validatePassword()
  if (strength === 0) return '请输入密码'
  if (strength === 1) return '弱'
  if (strength === 2) return '中'
  if (strength === 3) return '强'
  return '非常强'
})

const passwordMismatch = computed(() => {
  return form.value.newPassword && form.value.confirmPassword &&
      form.value.newPassword !== form.value.confirmPassword
})

const isFormValid = computed(() => {
  return form.value.oldPassword &&
      form.value.newPassword &&
      form.value.confirmPassword &&
      !passwordMismatch.value &&
      form.value.newPassword.length >= 6
})

const handleChangePassword = async () => {
  if (!isFormValid.value) return

  changing.value = true
  try {
    const response = await userStore.updatePassword(
        userStore.userInfo.id,
        form.value.oldPassword,
        form.value.newPassword
    )

    if (response.code === 200) {
      ElMessage.success('密码修改成功，请重新登录')
      setTimeout(() => {
        userStore.logout()
        router.push('/login')
      }, 2000)
    } else {
      ElMessage.error(response.message || '密码修改失败')
    }
  } catch (error) {
    console.error('修改密码失败:', error)
    ElMessage.error('修改密码失败，请检查当前密码是否正确')
  } finally {
    changing.value = false
  }
}
</script>

<style scoped src="./ChangePassword.css">

</style>