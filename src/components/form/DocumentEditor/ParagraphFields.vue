<script setup lang="ts">
import { computed } from 'vue'
import { type ParagraphFormat, lineLabel, lineSpacings } from './formatting'
import { readLength, pixels } from './measure'
import AlignmentButtons from './AlignmentButtons.vue'
import ui from './controls.module.css'
const props = defineProps<{ value: ParagraphFormat }>()
const emit = defineEmits<{ patch: [value: ParagraphFormat] }>()
const fixed = computed(() => readLength(props.value.lineHeight, 'pt'))
const indent = computed(() => parseFloat(String(props.value.textIndent)) || 0)
const mode = computed(() => (indent.value < 0 ? 'hanging' : indent.value > 0 ? 'first' : 'none'))
const fields = [
  ['marginInlineStart', '文本之前'],
  ['marginInlineEnd', '文本之后']
] as const
const spacing = [
  ['marginTop', '段前'],
  ['marginBottom', '段后']
] as const
function amount(e: Event) {
  const el = e.target as HTMLInputElement
  return el.value === '' || !el.validity.valid ? undefined : el.valueAsNumber
}
function units(key: keyof ParagraphFormat, e: Event, unit: 'pt' | 'em') {
  const n = amount(e)
  emit('patch', { [key]: n === undefined ? undefined : unit === 'pt' ? pixels(n, 'pt') : n + 'em' })
}
function special(type: string, n: number) {
  const sign = type === 'hanging' ? -1 : 1
  emit('patch', {
    textIndent: type === 'none' ? '0em' : sign * n + 'em',
    paddingInlineStart: type === 'hanging' ? n + 'em' : '0em'
  })
}
function line(e: Event) {
  const choice = (e.target as HTMLSelectElement).value
  emit('patch', { lineHeight: choice === 'fixed' ? pixels(20, 'pt') : choice || undefined })
}
</script>
<template>
  <div class="doc-paragraph-fields">
    <strong>对齐方式</strong>
    <div class="doc-buttons">
      <AlignmentButtons :value="value.textAlign" @change="emit('patch', { textAlign: $event })" />
    </div>
    <label
      >文字方向<select
        :class="ui.field"
        :value="value.direction ?? 'ltr'"
        @change="
          emit('patch', { direction: ($event.target as HTMLSelectElement).value as 'ltr' | 'rtl' })
        "
      >
        <option value="ltr">从左到右</option>
        <option value="rtl">从右到左</option>
      </select></label
    >
    <strong>缩进</strong>
    <label v-for="[key, label] in fields" :key="key"
      >{{ label
      }}<span :class="ui.number"
        ><input
          type="number"
          :aria-label="label"
          min="0"
          step="any"
          :class="ui.field"
          :value="parseFloat(String(value[key])) || 0"
          @input="units(key, $event, 'em')"
        />字符</span
      ></label
    >
    <label
      >特殊格式<select
        :class="ui.field"
        :value="mode"
        @change="special(($event.target as HTMLSelectElement).value, Math.abs(indent) || 2)"
      >
        <option value="none">无</option>
        <option value="first">首行缩进</option>
        <option value="hanging">悬挂缩进</option>
      </select></label
    >
    <label v-if="mode !== 'none'"
      >缩进量<span :class="ui.number"
        ><input
          type="number"
          min="0.01"
          step="any"
          required
          :class="ui.field"
          :value="Math.abs(indent)"
          @input="amount($event) && special(mode, amount($event)!)"
        />字符</span
      ></label
    >
    <strong>间距</strong>
    <label
      >行距<select
        aria-label="行距"
        :class="ui.field"
        :value="fixed === undefined ? (value.lineHeight ?? '') : 'fixed'"
        @change="line"
      >
        <option value="">默认</option>
        <option v-for="n in lineSpacings" :key="n" :value="n">{{ lineLabel(n) }}</option>
        <option value="fixed">固定值</option>
      </select></label
    >
    <label v-if="fixed !== undefined"
      >设置值<span :class="ui.number"
        ><input
          type="number"
          :class="ui.field"
          min="1"
          step="any"
          required
          :value="fixed"
          @change="units('lineHeight', $event, 'pt')"
        />磅</span
      ></label
    >
    <label v-for="[key, label] in spacing" :key="key"
      >{{ label
      }}<span :class="ui.number"
        ><input
          :aria-label="label"
          :class="ui.field"
          type="number"
          min="0"
          step="any"
          placeholder="默认"
          :value="readLength(value[key], 'pt')"
          @input="units(key, $event, 'pt')"
        />磅</span
      ></label
    >
  </div>
</template>
<style scoped>
.doc-paragraph-fields {
  display: grid;
  gap: 10px;
}
strong {
  margin-top: 4px;
}
label {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr);
  align-items: center;
}
.doc-buttons {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  background: white;
  border: 1px solid var(--doc-line);
  border-radius: 5px;
  padding: 2px;
}
</style>
