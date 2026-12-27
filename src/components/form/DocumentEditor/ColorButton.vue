<script setup lang="ts">
import { createReusableTemplate } from '@vueuse/core'
import { computed, ref, inject, nextTick } from 'vue'
import { documentColors, hex, themeColors, standardColors, highlights } from './colors'
import ColorSpectrum from './ColorSpectrum.vue'
import FloatingPanel from './FloatingPanel.vue'
import ToolButton from './ToolButton.vue'
import ui from './controls.module.css'
const props = defineProps<{
  label: string
  value?: string
  kind?: 'highlight' | 'fill' | 'border'
  disabled?: boolean
  clearLabel?: string
  presets?: string[]
}>()
const emit = defineEmits<{ change: [value?: string] }>()
const used = inject(documentColors)
const highlight = computed(() => props.kind === 'highlight')
const current = computed(() => hex(props.value))
const defaultColor = props.kind === 'fill' ? '#fff2cc' : highlight.value ? '#ffff00' : '#000000'
const last = ref(current.value ?? defaultColor)
const open = ref(false),
  custom = ref(false),
  draft = ref('')
const [DefineCustom, CustomEditor] = createReusableTemplate()
const adjacent = ref(false)
const more = ref<HTMLButtonElement>()
function back() {
  custom.value = false
  nextTick(() => more.value?.focus({ preventScroll: true }))
}
const root = ref<HTMLElement>()
const groups = computed(() =>
  highlight.value
    ? [{ title: '', colors: highlights }]
    : [
        { title: '', colors: themeColors },
        { title: '标准色', colors: standardColors },
        ...(!props.kind ? [{ title: '文档已使用字体颜色', colors: used?.value ?? [] }] : [])
      ]
)
function close() {
  open.value = false
  custom.value = false
}
function choose(value?: string) {
  if (value) last.value = value
  close()
  emit('change', value)
}
function toggle() {
  if (open.value) return close()
  open.value = true
}
function edit(hover = false) {
  if (custom.value) return
  const b = more.value!.getBoundingClientRect()
  adjacent.value = b.left > 344 || innerWidth - b.right > 344
  if (hover && !adjacent.value) return
  draft.value = current.value ?? last.value
  custom.value = true
  if (!hover)
    nextTick(() => root.value?.querySelector<HTMLInputElement>('[aria-label="HEX"]')?.select())
}
const rgb = computed(() =>
  [1, 3, 5].map((i) => parseInt((hex(draft.value) ?? last.value).slice(i, i + 2), 16))
)
function channel(i: number, e: Event) {
  const values = [...rgb.value]
  values[i] = Math.max(0, Math.min(255, Math.round(Number((e.target as HTMLInputElement).value))))
  draft.value = '#' + values.map((n) => n.toString(16).padStart(2, '0')).join('')
}
</script>
<template>
  <div class="doc-color" ref="root" :class="{ 'doc-active': open }">
    <div v-if="presets" class="doc-presets">
      <button
        v-for="color in presets"
        :key="color"
        type="button"
        :class="ui.nativeControl"
        class="doc-swatch"
        :aria-label="label + '预设 ' + color"
        :title="color"
        :aria-pressed="current === color"
        :style="{ backgroundColor: color }"
        @click="choose(color)"
      />
    </div>
    <ToolButton
      :label="label"
      :disabled="disabled"
      :icon="highlight ? 'i-lucide:highlighter' : kind ? 'i-lucide:paint-bucket' : undefined"
      class="doc-apply"
      :style="{ '--ink': kind === 'border' || kind === 'fill' ? current || last : last }"
      @click="choose(kind === 'border' || kind === 'fill' ? current || last : last)"
      ><span v-if="!kind" style="font: 17px Arial">A</span></ToolButton
    >
    <ToolButton
      :label="'选择' + label"
      :disabled="disabled"
      :aria-expanded="open"
      class="doc-arrow"
      :icon="open ? 'i-lucide:chevron-up' : 'i-lucide:chevron-down'"
      @click="toggle"
    />
    <FloatingPanel v-if="open" :aria-label="label + '面板'" @close="close">
      <DefineCustom>
        <div
          class="doc-custom"
          @keydown.esc.stop.prevent="back()"
          @keydown.enter.prevent.stop="hex(draft) && choose(hex(draft))"
        >
          <button type="button" :class="[ui.button, ui.item]" @click="back()">
            <i class="i-lucide:chevron-left" />其他颜色
          </button>
          <ColorSpectrum class="doc-wheel-control" :value="draft" @change="draft = $event" /><label
            >预览<input
              :class="ui.nativeControl"
              type="color"
              :value="hex(draft) || last"
              @input="draft = ($event.target as HTMLInputElement).value"
          /></label>
          <label
            >HEX<input
              :class="ui.field"
              v-model="draft"
              aria-label="HEX"
              maxlength="7"
              :aria-invalid="!hex(draft)"
          /></label>
          <label v-for="(v, i) in rgb" :key="i"
            >{{ ['R', 'G', 'B'][i]
            }}<input
              type="number"
              min="0"
              max="255"
              :class="ui.field"
              :value="v"
              @change="channel(i, $event)"
          /></label>
          <button
            type="button"
            :class="[ui.button, ui.primary]"
            :disabled="!hex(draft)"
            @click="choose(hex(draft))"
          >
            应用颜色
          </button>
        </div>
      </DefineCustom>
      <CustomEditor v-if="custom && !adjacent" />
      <div v-else class="doc-palette" :class="{ 'doc-highlights': highlight }">
        <button
          v-if="kind !== 'border'"
          :class="[ui.button, ui.item]"
          type="button"
          @click="choose()"
        >
          <span class="doc-swatch" :class="{ 'doc-empty': kind }" />{{
            clearLabel || (kind ? '无' : '自动')
          }}
        </button>
        <section v-for="group in groups" :key="group.title">
          <div v-if="group.title">{{ group.title }}</div>
          <div class="doc-grid">
            <button
              v-for="color in group.colors"
              :key="color"
              type="button"
              :class="ui.nativeControl"
              class="doc-swatch"
              :title="color"
              :aria-label="label + ' ' + color"
              :aria-pressed="(current || (!kind ? '#000000' : null)) === color"
              :style="{ backgroundColor: color }"
              @click="choose(color)"
            />
          </div>
          <span v-if="!group.colors.length" class="doc-none">无</span>
        </section>
        <div v-if="!highlight" @mouseenter="edit(true)">
          <button
            ref="more"
            :aria-expanded="custom"
            @keydown.right.prevent="edit()"
            type="button"
            :class="[ui.button, ui.item, 'doc-more']"
            @click="edit()"
          >
            <i />其他颜色<i class="i-lucide:chevron-right" />
          </button>
          <FloatingPanel
            v-if="custom && adjacent"
            flyout
            aria-label="其他颜色"
            @close="custom = false"
            ><CustomEditor
          /></FloatingPanel>
        </div>
      </div>
    </FloatingPanel>
  </div>
</template>
<style scoped>
.doc-color {
  display: flex;
  align-items: center;
  border-radius: 5px;
  flex: none;
}
.doc-active,
.doc-color:has(> .doc-apply):hover {
  background: var(--doc-hover);
}
.doc-apply {
  padding: 0 5px 4px;
  min-width: 25px;
}
.doc-apply::after {
  content: '';
  position: absolute;
  bottom: 4px;
  width: 16px;
  height: 3px;
  border-radius: 2px;
  background: var(--ink);
  box-shadow: 0 0 0 1px #0002;
}
.doc-arrow {
  --doc-icon: 12px;
  min-width: 15px;
  padding: 0;
  color: var(--doc-muted);
}
.doc-active .doc-arrow {
  border-left: 1px solid var(--doc-line);
  border-radius: 0 4px 4px 0;
}
.doc-palette {
  width: min(292px, calc(100vw - 24px));
  padding: 0 2px;
  box-sizing: border-box;
}
.doc-highlights {
  width: 158px;
}
.doc-palette section {
  padding: 6px 8px 14px;
}
.doc-grid {
  display: grid;
  grid-template-columns: repeat(10, minmax(0, 1fr));
  gap: 8px;
  margin-top: 8px;
}
.doc-grid:empty {
  display: none;
}
.doc-highlights .doc-grid {
  grid-template-columns: repeat(5, 1fr);
  gap: 10px;
}
.doc-swatch {
  display: block;
  background: black;
  box-shadow: none;
  border: 1px solid #0002;
  appearance: none;
  cursor: pointer;
  border-radius: 4px;
  width: min(20px, 100%);
  aspect-ratio: 1;
  padding: 0;
}
.doc-presets {
  display: flex;
  gap: 10px;
  margin-right: 12px;
  padding: 4px;
}
.doc-presets .doc-swatch {
  width: 21px;
}
button.doc-swatch {
  position: relative;
}
button.doc-swatch:is(:hover, :focus-visible)::after,
button.doc-swatch[aria-pressed='true']::after {
  content: '';
  position: absolute;
  inset: 0;
  margin: auto;
  width: 5px;
  height: 5px;
  background: white;
  border-radius: 50%;
  filter: drop-shadow(0 0 1px black);
}
button.doc-swatch[aria-pressed='true']::after {
  height: 9px;
  background: none;
  border: solid white;
  border-width: 0 2px 2px 0;
  border-radius: 0;
  transform: translateY(-1px) rotate(45deg);
}
.doc-grid .doc-swatch:nth-child(-n + 10) {
  margin-bottom: 4px;
}
.doc-empty {
  background: linear-gradient(45deg, transparent 47%, #cf3434 50%, transparent 53%);
}
.doc-none {
  color: var(--doc-muted);
}
.doc-palette .doc-more {
  border-top: 1px solid var(--doc-line);
  border-radius: 0;
  height: 40px;
}
.doc-more i:first-child {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: conic-gradient(#f44, #f4c, #55f, #0cf, #0d6, #fc0, #f44);
}
.doc-more i:last-child {
  margin-left: auto;
}
.doc-custom {
  display: grid;
  gap: 8px;
  grid-template-columns: minmax(0, 1fr) 128px;
  width: min(296px, calc(100vw - 38px));
  padding: 6px;
}
.doc-custom button {
  grid-column: 1/-1;
}
.doc-custom .doc-wheel-control {
  grid-row: span 5;
}
.doc-custom label {
  display: grid;
  align-items: center;
  grid-template-columns: 36px minmax(0, 1fr);
}
.doc-custom input {
  width: 100%;
}
.doc-custom input[type='color'] {
  border: 1px solid var(--doc-line);
  border-radius: 5px;
  background: white;
}
</style>
