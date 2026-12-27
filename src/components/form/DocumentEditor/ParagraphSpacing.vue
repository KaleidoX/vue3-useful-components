<script setup lang="ts">
import type { ParagraphFormat } from './formatting'
import { pixels, readLength } from './measure'
import ui from './controls.module.css'

defineProps<{ value: ParagraphFormat; prefix?: string; inherited?: ParagraphFormat }>()
const emit = defineEmits<{ patch: [change: ParagraphFormat] }>()
const spacing = [
  ['marginTop', '段前'],
  ['marginBottom', '段后']
] as const
function update(key: (typeof spacing)[number][0], event: Event) {
  const input = event.target as HTMLInputElement
  if (!input.validity.valid) return
  emit('patch', { [key]: input.value === '' ? undefined : pixels(input.valueAsNumber, 'pt') })
}
</script>
<template>
  <label v-for="[key, label] in spacing" :key="key" :class="ui.panelLabel">
    {{ label }}
    <span :class="ui.number">
      <input
        :aria-label="(prefix ?? '') + label"
        :class="ui.field"
        type="number"
        min="0"
        step="any"
        :placeholder="String(readLength(inherited?.[key], 'pt') ?? '默认')"
        :value="readLength(value[key], 'pt')"
        @input="update(key, $event)"
      />磅
    </span>
  </label>
</template>
