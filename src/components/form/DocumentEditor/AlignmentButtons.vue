<script setup lang="ts">
import ToolButton from './ToolButton.vue'
import type { ParagraphFormat } from './formatting'
defineProps<{ value?: ParagraphFormat['textAlign']; disabled?: boolean }>()
const emit = defineEmits<{ change: [value: ParagraphFormat['textAlign']] }>()
const buttons = [
  ['left', '居左', 'i-lucide:align-left'],
  ['center', '居中', 'i-lucide:align-center'],
  ['right', '居右', 'i-lucide:align-right'],
  ['justify', '两端对齐', 'i-lucide:align-justify']
] as const
</script>
<template>
  <ToolButton
    v-for="[mode, label, icon] in buttons"
    :key="mode"
    :label="label"
    :icon="icon"
    :aria-pressed="(value ?? 'left') === mode"
    :disabled="disabled"
    @click="emit('change', mode)"
  />
</template>
