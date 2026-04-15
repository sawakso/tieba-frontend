<!-- src/components/common/CollapsibleSidebar/CollapsibleSidebar.vue -->
<template>
  <div
      class="collapsible-sidebar-container"
      :class="{
      'collapsed': isCollapsed,
      'left': position === 'left',
      'right': position === 'right'
    }"
      :style="{ width: isCollapsed ? collapsedWidth : expandedWidth }"
  >
    <!-- 收缩/展开按钮 -->
    <div class="toggle-btn" @click="toggleSidebar">
      <i :class="toggleIcon"></i>
    </div>

    <!-- 侧边栏内容区域 -->
    <div class="sidebar-wrapper" v-show="!isCollapsed">
      <slot></slot>
    </div>

    <!-- 收缩状态下的简化显示 -->
    <div class="collapsed-wrapper" v-show="isCollapsed">
      <div class="collapsed-icons">
        <div
            v-for="item in collapsedIcons"
            :key="item.id"
            class="collapsed-icon"
            @click="item.action"
        >
          <i :class="item.icon"></i>
          <span class="tooltip">{{ item.label }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  position: {
    type: String,
    required: true,
    validator: (value) => ['left', 'right'].includes(value)
  },
  expandedWidth: {
    type: String,
    default: '280px'
  },
  collapsedWidth: {
    type: String,
    default: '60px'
  },
  collapsedIcons: {
    type: Array,
    default: () => []
  },
  defaultCollapsed: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['toggle'])

const isCollapsed = ref(props.defaultCollapsed)

const toggleIcon = computed(() => {
  if (props.position === 'left') {
    return isCollapsed.value ? 'fas fa-chevron-right' : 'fas fa-chevron-left'
  } else {
    return isCollapsed.value ? 'fas fa-chevron-left' : 'fas fa-chevron-right'
  }
})

const toggleSidebar = () => {
  isCollapsed.value = !isCollapsed.value
  emit('toggle', isCollapsed.value)
}
</script>

<style scoped>
.collapsible-sidebar-container {
  position: relative;
  transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  height: fit-content;
  min-height: 500px;
}

/* 收缩/展开按钮 */
.toggle-btn {
  position: absolute;
  top: 20px;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  background: #fff;
  border-radius: 50%;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  z-index: 10;
  transition: all 0.3s;
  border: 1px solid #e8e8e8;
}

.toggle-btn:hover {
  background: #f0f0f0;
  transform: scale(1.05);
}

/* 左侧按钮位置 */
.collapsible-sidebar-container.left .toggle-btn {
  right: -12px;
}

/* 右侧按钮位置 */
.collapsible-sidebar-container.right .toggle-btn {
  left: -12px;
}

/* 内容区域 */
.sidebar-wrapper {
  padding: 16px;
  height: 100%;
  overflow-y: auto;
}

/* 收缩状态样式 */
.collapsed-wrapper {
  padding: 16px 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.collapsed-icons {
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 100%;
  align-items: center;
}

.collapsed-icon {
  position: relative;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border-radius: 8px;
  transition: all 0.3s;
  font-size: 20px;
  color: #666;
}

.collapsed-icon:hover {
  background: #f0f0f0;
  color: #1890ff;
}

.collapsed-icon:hover .tooltip {
  opacity: 1;
  visibility: visible;
  transform: translateX(0);
}

/* 左侧收缩时的提示框 */
.left .collapsed-icon .tooltip {
  position: absolute;
  left: 50px;
  top: 50%;
  transform: translateY(-50%) translateX(-10px);
  background: rgba(0, 0, 0, 0.75);
  color: white;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  white-space: nowrap;
  opacity: 0;
  visibility: hidden;
  transition: all 0.3s;
  pointer-events: none;
  z-index: 100;
}

/* 右侧收缩时的提示框 */
.right .collapsed-icon .tooltip {
  position: absolute;
  right: 50px;
  top: 50%;
  transform: translateY(-50%) translateX(10px);
  background: rgba(0, 0, 0, 0.75);
  color: white;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  white-space: nowrap;
  opacity: 0;
  visibility: hidden;
  transition: all 0.3s;
  pointer-events: none;
  z-index: 100;
}

/* 滚动条样式 */
.sidebar-wrapper::-webkit-scrollbar {
  width: 4px;
}

.sidebar-wrapper::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 2px;
}

.sidebar-wrapper::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 2px;
}

.sidebar-wrapper::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
</style>