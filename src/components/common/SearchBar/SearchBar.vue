<template>
  <div class="search-wrapper" :class="{ expanded: isExpanded }">
    <i class="fas fa-search"></i>
    <input
        type="text"
        :value="modelValue"
        @input="handleInput"
        :placeholder="placeholder"
        class="search-input"
        @focus="isExpanded = true"
        @blur="handleBlur"
    >
    <button v-if="modelValue" class="clear-btn" @click="clearSearch">
      <i class="fas fa-times"></i>
    </button>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  },
  placeholder: {
    type: String,
    default: '搜索你感兴趣的内容...'
  }
})

const emit = defineEmits(['update:modelValue', 'search'])

const isExpanded = ref(false)

const handleInput = (e) => {
  emit('update:modelValue', e.target.value)
  emit('search', e.target.value)
}

const clearSearch = () => {
  emit('update:modelValue', '')
  emit('search', '')
}

const handleBlur = () => {
  setTimeout(() => {
    isExpanded.value = false
  }, 200)
}
</script>


<style scoped src="./SearchBar.css"></style>