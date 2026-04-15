<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div v-if="visible" class="modal-overlay" @click="handleClose">
        <div class="modal-container" @click.stop>
          <button class="modal-close" @click="handleClose">
            ✕
          </button>

          <div class="modal-header">
            <div class="tabs">
              <button
                  :class="{ active: activeTab === 'login' }"
                  @click="activeTab = 'login'"
              >
                登录
              </button>
              <button
                  :class="{ active: activeTab === 'register' }"
                  @click="activeTab = 'register'"
              >
                注册
              </button>
            </div>
          </div>

          <div class="modal-body">
            <!-- 登录表单 -->
            <form v-if="activeTab === 'login'" @submit.prevent="handleLogin">
              <div class="form-group">
                <input
                    v-model="loginForm.username"
                    type="text"
                    placeholder="用户名"
                    required
                    class="form-input"
                />
              </div>
              <div class="form-group">
                <input
                    v-model="loginForm.password"
                    :type="showPassword ? 'text' : 'password'"
                    placeholder="密码"
                    required
                    class="form-input"
                />
                <span class="password-toggle" @click="showPassword = !showPassword">
                  {{ showPassword ? '👁️' : '👁️‍🗨️' }}
                </span>
              </div>
              <div class="form-options">
                <label class="checkbox">
                  <input type="checkbox" v-model="loginForm.remember"> 记住密码
                </label>
                <a href="#" class="forgot-link" @click.prevent>忘记密码？</a>
              </div>
              <button type="submit" class="submit-btn" :disabled="loading">
                {{ loading ? '登录中...' : '登录' }}
              </button>
            </form>

            <!-- 注册表单 -->
            <form v-else @submit.prevent="handleRegister">
              <div class="form-group">
                <input
                    v-model="registerForm.username"
                    type="text"
                    placeholder="用户名"
                    required
                    class="form-input"
                />
              </div>
              <div class="form-group">
                <input
                    v-model="registerForm.email"
                    type="email"
                    placeholder="邮箱"
                    required
                    class="form-input"
                />
              </div>
              <div class="form-group">
                <input
                    v-model="registerForm.verificationCode"
                    type="text"
                    placeholder="验证码"
                    required
                    class="form-input"
                />
                <button
                    type="button"
                    @click="sendVerificationCode"
                    :disabled="isSendingCode || !registerForm.email"
                    class="captcha-btn"
                >
                  {{ isSendingCode ? '发送中...' : '获取验证码' }}
                </button>
              </div>
              <div class="form-group">
                <input
                    v-model="registerForm.password"
                    :type="showRegPassword ? 'text' : 'password'"
                    placeholder="密码"
                    required
                    class="form-input"
                />
                <span class="password-toggle" @click="showRegPassword = !showRegPassword">
                  {{ showRegPassword ? '👁️' : '👁️‍🗨️' }}
                </span>
              </div>
              <div class="form-group">
                <input
                    v-model="registerForm.confirmPassword"
                    :type="showRegConfirm ? 'text' : 'password'"
                    placeholder="确认密码"
                    required
                    class="form-input"
                />
                <span class="password-toggle" @click="showRegConfirm = !showRegConfirm">
                  {{ showRegConfirm ? '👁️' : '👁️‍🗨️' }}
                </span>
              </div>
              <button type="submit" class="submit-btn" :disabled="loading">
                {{ loading ? '注册中...' : '注册' }}
              </button>
            </form>

            <!-- 第三方登录 -->
            <div class="third-party-login">
              <div class="divider">
                <span>其他登录方式</span>
              </div>
              <div class="social-icons">
                <button class="social-icon wechat" @click="thirdPartyLogin('wechat')">
                  微信
                </button>
                <button class="social-icon qq" @click="thirdPartyLogin('qq')">
                  QQ
                </button>
                <button class="social-icon weibo" @click="thirdPartyLogin('weibo')">
                  微博
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
<script setup>
import { ref, reactive } from 'vue'
import { useUserStore } from '@/stores/user'
import { useRouter } from 'vue-router'  // 添加这一行

// 定义邮箱格式的正则表达式
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:visible', 'success'])

const userStore = useUserStore()
const router = useRouter()  // 添加这一行

const activeTab = ref('login')
const loading = ref(false)
const showPassword = ref(false)
const showRegPassword = ref(false)
const showRegConfirm = ref(false)
const isSendingCode = ref(false)
const codeCountdown = ref(60)  // 添加这一行

const loginForm = reactive({
  username: '',
  password: '',
  remember: false
})

const registerForm = reactive({
  username: '',
  email: '',
  verificationCode: '',
  password: '',
  confirmPassword: ''
})

const showMessage = (message, type = 'warning') => {
  if (type === 'success') {
    alert('✓ ' + message)
  } else if (type === 'error') {
    alert('✗ ' + message)
  } else {
    alert(message)
  }
  console.log(`[${type}]`, message)
}

const handleClose = () => {
  emit('update:visible', false)
}

// 在 handleRegister 之前添加这个函数
const handleLogin = async () => {
  // 表单验证
  if (!loginForm.username || !loginForm.password) {
    showMessage('请填写用户名/邮箱和密码', 'error');
    return;
  }

  loading.value = true;

  try {
    // 调用 store 的 login 方法
    const success = await userStore.login({
      username: loginForm.username,
      password: loginForm.password,
      remember: loginForm.remember
    });

    if (success) {
      showMessage('登录成功', 'success');

      // 关闭弹窗
      emit('update:visible', false);

      // 触发成功事件
      emit('success', { type: 'login', user: userStore.userInfo });

      // 延迟跳转到首页
      setTimeout(() => {
        router.push('/');
      }, 1000);
    }
  } catch (error) {
    console.error('登录失败:', error);
    showMessage(error.message || '登录失败，请检查用户名或密码', 'error');
  } finally {
    loading.value = false;
  }
};

//注册
const handleRegister = async () => {
  // 表单验证
  if (!registerForm.username || !registerForm.email || !registerForm.password || !registerForm.confirmPassword || !registerForm.verificationCode) {
    showMessage('请填写完整信息', 'error');
    return;
  }

  // 密码确认检查
  if (registerForm.password !== registerForm.confirmPassword) {
    showMessage('密码与确认密码不一致', 'error');
    return;
  }

  // 密码强度验证
  const passwordStrengthRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/;
  if (!passwordStrengthRegex.test(registerForm.password)) {
    showMessage('密码至少包含8个字符，并且包含字母和数字', 'error');
    return;
  }

  // 注册请求
  try {
    const res = await userStore.register({
      username: registerForm.username,
      email: registerForm.email,
      password: registerForm.password,
      code: registerForm.verificationCode
    });

    // 打印响应内容
    console.log('注册响应:', res);
    console.log('res.success:', res.success);  // 👈 加这行
    if (res && res.success) {
      showMessage('注册成功', 'success');
      // 关闭弹窗（如果有）
      emit('update:visible', false)
      // 延迟一小段时间再跳转，让用户看到成功提示
      setTimeout(() => {
        // 跳转到登录页（根据你的路由配置调整路径）
        router.push('/')

        // 或者跳转到首页
        // router.push('/')

        // 或者替换当前页面（不能返回）
        // router.replace('/login')
      }, 1500) // 1.5秒后跳转
    } else {
      console.error('注册失败:', res.data);  // 输出失败响应数据
      showMessage('注册失败', 'error');
    }
  } catch (error) {
    console.error('注册请求失败:', error);
    showMessage('注册失败，请稍后重试', 'error');
  }
};
const sendVerificationCode = async () => {
  if (isSendingCode.value) return;

  const email = registerForm.email;
  if (!email || !emailRegex.test(email)) {
    showMessage('请输入有效的邮箱地址');
    return;
  }

  isSendingCode.value = true;

  try {
    const res = await userStore.sendVerificationCode(email, 'register');  // 调用 Pinia store 中的 sendVerificationCode 方法
    if (res.data.success) {
      showMessage('验证码已发送，请查收');
      startCountdown();
    } else {
      showMessage('验证码发送失败，请稍后重试', 'error');
    }
  } catch (err) {
    console.error('发送验证码失败:', err);
    showMessage('发送验证码失败，请稍后重试', 'error');
  } finally {
    isSendingCode.value = false;
  }
};

const startCountdown = () => {
  const interval = setInterval(() => {
    if (codeCountdown.value <= 1) {  // 改成 <= 1
      clearInterval(interval)
      codeCountdown.value = 60  // 重置为60
      isSendingCode.value = false  // 重置发送按钮状态
    } else {
      codeCountdown.value--
    }
  }, 1000)
}

const thirdPartyLogin = (provider) => {
  showMessage(`${provider} 登录功能开发中...`)
}
</script>

<style scoped src="./LoginModal.css">
</style>