<script setup lang="ts">
import { onClickOutside, useEventListener } from '@vueuse/core'
import { computed, nextTick, ref, useId, watch } from 'vue'
import { sizeChoices, sizeCss, sizeLabel } from './measure'
import { chineseFonts, latinFonts } from './protocol'
import ui from './controls.module.css'

const props = defineProps<{
  kind: 'font' | 'chinese' | 'latin' | 'size'
  label: string
  inputId?: string
  value?: string | number
  disabled?: boolean
  inherit?: boolean
  layout?: 'toolbar' | 'field'
}>()
const emit = defineEmits<{ change: [value: string] }>()
const size = computed(() => props.kind === 'size')
const current = computed(() => (size.value ? sizeLabel(props.value) : String(props.value ?? '')))
const options = computed(() => {
  if (size.value) {
    return current.value && !sizeChoices.includes(current.value)
      ? [current.value, ...sizeChoices]
      : sizeChoices
  }
  const fonts =
    props.kind === 'chinese'
      ? chineseFonts
      : props.kind === 'latin'
        ? latinFonts
        : [...chineseFonts, ...latinFonts]
  return Array.from(new Set(['', ...fonts, current.value]))
})
function caption(value: string) {
  return value || (size.value ? '' : props.inherit ? '继承正文' : '默认字体')
}

const root = ref<HTMLElement>()
const input = ref<HTMLInputElement>()
const list = ref<HTMLElement>()
const id = useId()
const open = ref(false)
const index = ref(0)
const pending = ref<string>()
const draft = computed({
  get: () => pending.value ?? caption(current.value),
  set(value: string) {
    pending.value = value
    close()
  }
})
watch([current, () => props.disabled], cancel)
onClickOutside(root, close)

function close() {
  open.value = false
  list.value?.hidePopover?.()
}
function cancel() {
  pending.value = undefined
  close()
}
function apply(value: string) {
  // Applying a format returns focus to the editor and can trigger blur synchronously.
  cancel()
  if (size.value) {
    const css = sizeCss(value)
    if (css && sizeLabel(css) !== current.value) emit('change', css)
  } else if (value !== current.value) {
    emit('change', value)
  }
}
function blur() {
  if (pending.value !== undefined) apply(pending.value)
  else close()
}
function place() {
  const el = list.value
  if (!el || !root.value) return
  const box = root.value.getBoundingClientRect()
  if (box.bottom < 0 || box.top > innerHeight) return close()
  const width = Math.min(Math.max(168, box.width), innerWidth - 12)
  const below = innerHeight - box.bottom
  const above = below < 240 && box.top > below
  el.style.width = width + 'px'
  el.style.left = Math.max(6, Math.min(box.left, innerWidth - width - 6)) + 'px'
  el.style.maxHeight = Math.min(340, (above ? box.top : below) - 10) + 'px'
  el.style.top = above ? 'auto' : box.bottom + 4 + 'px'
  el.style.bottom = above ? innerHeight - box.top + 4 + 'px' : 'auto'
}
const viewport = computed(() => (open.value ? window : undefined))
useEventListener(viewport, 'resize', place)
useEventListener(
  viewport,
  'scroll',
  (e) => {
    if (e.target !== list.value) place()
  },
  true
)
function reveal() {
  list.value?.children[index.value]?.scrollIntoView?.({ block: 'nearest' })
}
async function toggle() {
  if (open.value) return close()
  input.value?.focus({ preventScroll: true })
  index.value = Math.max(0, options.value.indexOf(current.value))
  open.value = true
  await nextTick()
  if (!open.value) return
  list.value?.showPopover?.()
  place()
  reveal()
  // WebKit places the caret after the click handler, overriding selection on focus.
  if (size.value) {
    setTimeout(() => {
      if (open.value && input.value === document.activeElement) input.value?.select()
    }, 0)
  }
}
function move(step: number) {
  if (!open.value) return toggle()
  const count = options.value.length
  index.value = (index.value + step + count) % count
  reveal()
}
function enter() {
  if (open.value) apply(options.value[index.value]!)
  else if (pending.value !== undefined) apply(pending.value)
  else toggle()
}
function keydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && (open.value || pending.value !== undefined)) {
    event.stopPropagation()
    event.preventDefault()
    cancel()
  }
  if (size.value || event.altKey || event.ctrlKey || event.metaKey) return
  if (event.key === ' ') {
    event.preventDefault()
    toggle()
  } else if (/^[a-z]$/i.test(event.key)) {
    const match = options.value.findIndex((font) =>
      font.toLowerCase().startsWith(event.key.toLowerCase())
    )
    if (match < 0) return
    if (!open.value) toggle()
    index.value = match
    reveal()
  }
}
</script>
<template>
  <div
    ref="root"
    class="doc-picker"
    :class="[
      layout === 'field' ? [ui.field, 'doc-picker-field'] : 'doc-picker-tool',
      { 'doc-picker-size': size, 'doc-open': open }
    ]"
  >
    <input
      ref="input"
      :id="inputId"
      :class="ui.nativeControl"
      role="combobox"
      :aria-label="label"
      :aria-expanded="open"
      :aria-controls="open ? id : undefined"
      :aria-activedescendant="open ? id + '-' + index : undefined"
      :placeholder="size ? '字号' : undefined"
      :disabled="disabled"
      :readonly="!size"
      v-model="draft"
      @click="toggle"
      @focus="size && input?.select()"
      @blur="blur"
      @keydown.enter.stop.prevent="enter"
      @keydown="keydown"
      @keydown.down.stop.prevent="move(1)"
      @keydown.up.stop.prevent="move(-1)"
    />
    <button
      type="button"
      :class="ui.nativeControl"
      :disabled="disabled"
      :aria-label="'展开' + label"
      data-secondary
      tabindex="-1"
      @mousedown.prevent
      @click="toggle"
    >
      <i class="i-lucide:chevron-down" aria-hidden="true" />
    </button>
    <div
      v-if="open"
      ref="list"
      popover="manual"
      :id="id"
      class="doc-options"
      role="listbox"
      :aria-label="label + '列表'"
      @mousedown.prevent
    >
      <div
        v-for="(value, i) in options"
        :id="id + '-' + i"
        :key="value"
        role="option"
        :aria-selected="value === current"
        :class="{ 'doc-highlight': index === i }"
        @mousemove="index = i"
        @click="apply(value)"
      >
        <i :class="{ 'i-lucide:check': value === current }" aria-hidden="true" />
        <span :style="kind === 'latin' && value ? { fontFamily: value } : undefined">{{
          caption(value)
        }}</span>
      </div>
    </div>
  </div>
</template>
<style scoped>
.doc-picker {
  display: flex;
  align-items: center;
  border-radius: var(--doc-radius);
  padding-inline: 0;
}
.doc-picker-tool {
  flex: none;
  width: 98px;
  height: var(--doc-control);
  --doc-field-arrow: 20px;
}
.doc-picker-tool.doc-picker-size {
  width: 66px;
}
.doc-picker:has(:disabled) {
  opacity: 0.38;
}
.doc-picker:has(> :where(:enabled):hover) {
  background-color: var(--doc-hover);
}
.doc-picker:focus-within,
.doc-picker.doc-open {
  background-color: var(--doc-focus);
}
.doc-picker > input,
.doc-picker > button {
  appearance: none;
  box-sizing: border-box;
  color: inherit;
  font: inherit;
  height: 100%;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  background: transparent;
}
.doc-picker > input {
  flex: 1;
  padding-inline-start: var(--doc-toolbar-padding);
  text-overflow: ellipsis;
}
/* Keep type-to-replace while showing one highlight for the entire open picker. */
@media (forced-colors: none) {
  .doc-open > input::selection {
    background: transparent;
    color: inherit;
  }
}
.doc-picker-field > input {
  padding-inline-start: var(--doc-field-padding);
}
.doc-picker > input:read-only,
.doc-picker > button {
  cursor: pointer;
}
.doc-picker > button {
  display: grid;
  place-items: center;
  flex: 0 0 var(--doc-field-arrow);
  font-size: 14px;
  color: var(--doc-muted);
}
.doc-picker > :disabled {
  cursor: default;
}
.doc-options {
  position: fixed;
  box-sizing: border-box;
  margin: 0;
  padding: 5px;
  border: 1px solid var(--doc-line);
  background: var(--doc-surface);
  color: var(--doc-ink);
  border-radius: 7px;
  box-shadow: var(--doc-popover-shadow);
  overflow: auto;
  overscroll-behavior: contain;
  font-size: 14px;
}
.doc-options div {
  display: flex;
  gap: 8px;
  align-items: center;
  cursor: pointer;
  border-radius: 5px;
  padding: 6px;
}
.doc-options i {
  flex: none;
  width: 16px;
  color: var(--doc-accent);
}
.doc-options span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.doc-highlight {
  background: var(--doc-hover);
}
</style>
