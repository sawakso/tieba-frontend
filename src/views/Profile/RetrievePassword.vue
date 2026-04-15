<template>
  <div class="retrieve-password-page">
    <div class="container">
      <div class="retrieve-card">
        <div class="card-header">
          <h2>找回密码</h2>
        </div>

        <div class="card-body">
          <div class="step-indicator">
            <div :class="['step', { active: currentStep === 1 }]">
              <span class="step-number">1</span>
              <span class="step-text">验证邮箱</span>
            </div>
            <div class="step-line"></div>
            <div :class="['step', { active: currentStep === 2 }]">
              <span class="step-number">2</span>
              <span class="step-text">设置新密码</span>
            </div>
          </div>

          <!-- 步骤1：验证邮箱 -->
          <div v-if="currentStep === 1" class="step-content">
            <div class="form-group">
              <label>邮箱地址</label>
              <input
                  v-model="form.email"
                  type="email"
                  placeholder="请输入注册邮箱"
                  :disabled="sending"
              >
            </div>

            <div class="form-group">
              <label>验证码</label>
              <div class="code-input">
                <input
                    v-model="form.code"
                    type="text"
                    placeholder="请输入验证码"
                    :disabled="verifying"
                >
                <button
                    class="send-code-btn"
                    @click="sendCode"
                    :disabled="codeSending || countdown > 0"
                >
                  {{ countdown > 0 ? `${countdown}秒后重试` : '发送验证码' }}
                </button>
              </div>
            </div>

            <div class="form-actions">
              <button class="cancel-btn" @click="router.back()">返回登录</button>
              <button class="next-btn" @click="verifyCode" :disabled="!canVerify">
                下一步
              </button>
            </div>
          </div>

          <!-- 步骤2：设置新密码 -->
          <div v-if="currentStep === 2" class="step-content">
            <div class="form-group">
              <label>新密码</label>
              <div class="password-input">
                <input
                    v-model="form.newPassword"
                    :type="showNewPassword ? 'text' : 'password'"
                    placeholder="请输入新密码"
                >
                <i
                    :class="showNewPassword ? 'fas fa-eye-slash' : 'fas fa-eye'"
                    @click="showNewPassword = !showNewPassword"
                ></i>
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
            </div>

            <div class="form-actions">
              <button class="cancel-btn" @click="currentStep = 1">上一步</button>
              <button class="submit-btn" @click="resetPassword" :disabled="!canReset">
                确认重置
              </button>
            </div>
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

const currentStep = ref(1)
const codeSending = ref(false)
const verifying = ref(false)
const countdown = ref(0)
let timer = null

const form = ref({
  email: '',
  code: '',
  newPassword: '',
  confirmPassword: ''
})

const showNewPassword = ref(false)
const showConfirm = ref(false)

const canVerify = computed(() => {
  return form.value.email && form.value.code
})

const canReset = computed(() => {
  return form.value.newPassword &&
      form.value.confirmPassword &&
      form.value.newPassword === form.value.confirmPassword &&
      form.value.newPassword.length >= 6
})

// 发送验证码
const sendCode = async () => {
  if (!form.value.email) {
    ElMessage.warning('请输入邮箱地址')
    return
  }

  codeSending.value = true
  try {
    const response = await userStore.sendCode(form.value.email, 'retrieve')
    if (response.code === 200) {
      ElMessage.success('验证码已发送到您的邮箱')
      startCountdown()
    } else {
      ElMessage.error(response.message || '发送失败')
    }
  } catch (error) {
    console.error('发送验证码失败:', error)
    ElMessage.error('发送失败，请稍后重试')
  } finally {
    codeSending.value = false
  }
}

// 开始倒计时
const startCountdown = () => {
  countdown.value = 60
  if (timer) clearInterval(timer)
  timer = setInterval(() => {
    if (countdown.value > 0) {
      countdown.value--
    } else {
      clearInterval(timer)
    }
  }, 1000)
}

// 验证验证码
const verifyCode = async () => {
  verifying.value = true
  try {
    // 这里可以调用验证验证码的接口
    // 暂时直接进入下一步
    currentStep.value = 2
  } catch (error) {
    ElMessage.error('验证码错误')
  } finally {
    verifying.value = false
  }
}

// 重置密码
const resetPassword = async () => {
  if (!canReset.value) return

  try {
    const response = await userStore.resetPassword(
        form.value.newPassword,
        form.value.code,
        form.value.email
    )

    if (response.code === 200) {
      ElMessage.success('密码重置成功，请重新登录')
      setTimeout(() => {
        router.push('/login')
      }, 2000)
    } else {
      ElMessage.error(response.message || '重置失败')
    }
  } catch (error) {
    console.error('重置密码失败:', error)
    ElMessage.error('重置失败，请稍后重试')
  }
}
</script>

<style scoped>
.retrieve-password-page {
  padding: 40px 0;
  background-color: #f5f5f5;
  min-height: calc(100vh - 60px);
}

.retrieve-card {
  max-width: 500px;
  margin: 0 auto;
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.card-header {
  padding: 20px 24px;
  border-bottom: 1px solid #e5e5e5;
  text-align: center;
}

.card-header h2 {
  font-size: 20px;
  font-weight: 600;
  color: #333;
}

.card-body {
  padding: 24px;
}

.step-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 32px;
}

.step {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
}

.step-number {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background-color: #f0f0f0;
  color: #999;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  margin-bottom: 8px;
}

.step.active .step-number {
  background-color: #1890ff;
  color: white;
}

.step-text {
  font-size: 12px;
  color: #999;
}

.step.active .step-text {
  color: #1890ff;
}

.step-line {
  width: 100px;
  height: 1px;
  background-color: #e5e5e5;
  margin: 0 16px 24px;
}

.form-group {
  margin-bottom: 24px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #333;
}

.form-group input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 14px;
}

.code-input {
  display: flex;
  gap: 12px;
}

.code-input input {
  flex: 1;
}

.send-code-btn {
  padding: 0 16px;
  background-color: #1890ff;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  white-space: nowrap;
}

.send-code-btn:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}

.password-input {
  position: relative;
}

.password-input input {
  padding-right: 40px;
}

.password-input i {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  cursor: pointer;
  color: #999;
}

.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 32px;
}

.cancel-btn,
.next-btn,
.submit-btn {
  padding: 10px 24px;
  border-radius: 6px;
  border: none;
  cursor: pointer;
  font-size: 14px;
}

.cancel-btn {
  background: #f5f5f5;
  color: #666;
}

.next-btn,
.submit-btn {
  background: #1890ff;
  color: white;
}

.next-btn:disabled,
.submit-btn:disabled {
  background: #ccc;
  cursor: not-allowed;
}
</style>