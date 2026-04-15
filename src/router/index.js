import { createRouter, createWebHistory } from 'vue-router'

const routes = [
    {
        path: '/',
        name: 'Home',
        component: () => import('@/views/Home/Home.vue'),
        meta: { layout: 'default' }
    },
    {
        path: '/post/:id',
        name: 'PostDetail',
        component: () => import('@/views/Post/PostDetail.vue'),
        meta: { layout: 'default' }
    },
    {
        path: '/profile/:id',
        name: 'Profile',
        component: () => import('@/views/Profile/Profile.vue'),
        meta: { layout: 'default' }
    },

    // 添加消息页面路由
    {
        path: '/messages',
        name: 'Messages',
        component: () => import('@/views/Messages/Messages.vue'),
        meta: { layout: 'default' }
    },
    //吧路由
    {
        path: '/bar/:id',
        name: 'BarDetail',
        component: () => import('@/views/BarDetail/BarDetail.vue'),  // 注意这里
        meta: { layout: 'default' }
    },
    // 添加通知页面路由
    {
        path: '/notifications',
        name: 'Notifications',
        component: () => import('@/views/Notifications/Notifications.vue'),
        meta: { layout: 'default' }
    },
    // 添加搜索页面路由
    {
        path: '/search',
        name: 'Search',
        component: () => import('@/views/Search/Search.vue'),
        meta: { layout: 'default' }
    },
    // 添加登录路由
    {
        path: '/login',
        name: 'Login',
        component: () => import('../components/LoginModal/LoginModal.vue'),
        meta: { layout: 'blank' }  // 使用空白布局，不显示导航栏
    },
    // 添加通讯路由
    {
        path: '/chat',
        name: 'Chat',
        component: () => import('@/views/Chat/Chat.vue'),
        meta: { requiresAuth: true }
    }
]

const router = createRouter({
    history: createWebHistory(),
    routes
})

export default router