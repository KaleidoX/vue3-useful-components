<script setup lang="ts">
import ToolButton from './ToolButton.vue'
import ui from './controls.module.css'
defineProps<{
  bold: boolean
  italic: boolean
  underline: boolean
  prefix?: string
  disabled?: boolean
}>()
defineEmits<{ bold: []; italic: []; underline: [] }>()
</script>
<template>
  <div :class="ui.group" role="group" :aria-label="(prefix || '常用') + '格式'">
    <ToolButton
      :label="(prefix || '') + '加粗'"
      :disabled="disabled"
      icon="i-lucide:bold"
      :aria-pressed="bold"
      @click="$emit('bold')"
    />
    <ToolButton
      :label="(prefix || '') + '斜体'"
      :disabled="disabled"
      icon="i-lucide:italic"
      :aria-pressed="italic"
      @click="$emit('italic')"
    />
    <ToolButton
      :label="(prefix || '') + '下划线'"
      :disabled="disabled"
      icon="i-lucide:underline"
      :aria-pressed="underline"
      @click="$emit('underline')"
    />
  </div>
</template>
