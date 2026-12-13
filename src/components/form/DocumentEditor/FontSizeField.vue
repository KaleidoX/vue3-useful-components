<script setup lang="ts">
import { onClickOutside } from '@vueuse/core'
import { computed, ref, useId, watch } from 'vue'
import { sizeChoices, sizeCss, sizeLabel } from './measure'
import ui from './controls.module.css'
const props = defineProps<{ value?: string | number; disabled?: boolean; label?: string }>()
const emit = defineEmits<{ change: [value: string] }>()
const text = computed(() => sizeLabel(props.value))
const draft = ref('')
const root = ref<HTMLElement>()
onClickOutside(root, close)
const input = ref<HTMLInputElement>()
const choices = ref<HTMLElement>()
const id = useId()
const open = ref(false)
const index = ref(0)
watch(
  text,
  (value) => {
    draft.value = value
  },
  { immediate: true }
)
function close() {
  open.value = false
  choices.value?.hidePopover?.()
}
function apply(value: string) {
  close()
  const css = sizeCss(value)
  if (!css) {
    draft.value = text.value
    return
  }
  draft.value = sizeLabel(css)
  if (draft.value !== text.value) emit('change', css)
}
function blur() {
  if (draft.value !== text.value) apply(draft.value)
  close()
}
function reveal() {
  choices.value?.children[index.value]?.scrollIntoView?.({ block: 'nearest' })
}
function toggle() {
  if (open.value) {
    close()
    return
  }
  const el = choices.value!
  const rect = input.value!.getBoundingClientRect()
  input.value!.focus({ preventScroll: true })
  index.value = Math.max(0, sizeChoices.indexOf(text.value))
  el.style.left = Math.min(rect.left, window.innerWidth - 122) + 'px'
  const below = innerHeight - rect.bottom
  const above = below < 240 && rect.top > below
  el.style.maxHeight = Math.min(340, (above ? rect.top : below) - 10) + 'px'
  el.style.top = above ? 'auto' : rect.bottom + 4 + 'px'
  el.style.bottom = above ? innerHeight - rect.top + 4 + 'px' : 'auto'
  el.showPopover()
  open.value = true
  reveal()
}
function move(step: number) {
  if (!open.value) {
    toggle()
    return
  }
  index.value = (index.value + step + sizeChoices.length) % sizeChoices.length
  reveal()
}
function cancel() {
  draft.value = text.value
  close()
}
</script>
<template>
  <div ref="root" class="doc-size">
    <input
      ref="input"
      :class="ui.field"
      role="combobox"
      :aria-label="label || '字号'"
      :aria-expanded="open"
      :aria-controls="id"
      :aria-activedescendant="open ? id + '-' + index : undefined"
      title="字号（磅）"
      placeholder="字号"
      :disabled="disabled"
      v-model="draft"
      @input="close"
      @focus="input?.select()"
      @blur="blur"
      @keydown.enter.stop.prevent="apply(open ? sizeChoices[index]! : draft)"
      @keydown.esc.stop="cancel"
      @keydown.down.prevent="move(1)"
      @keydown.up.prevent="move(-1)"
    />
    <button
      type="button"
      :class="ui.button"
      :disabled="disabled"
      aria-label="展开字号"
      @mousedown.prevent
      @click="toggle"
    >
      <i class="i-lucide:chevron-down" />
    </button>
    <div
      ref="choices"
      popover="manual"
      :id="id"
      class="doc-sizes"
      role="listbox"
      aria-label="字号列表"
      @mousedown.prevent
    >
      <div
        v-for="(name, i) in sizeChoices"
        :id="id + '-' + i"
        role="option"
        :aria-selected="name === text"
        :key="name"
        :class="{ 'doc-highlight': index === i }"
        @mousemove="index = i"
        @click="apply(name)"
      >
        <i :class="{ 'i-lucide:check': name === text }" />{{ name }}
      </div>
    </div>
  </div>
</template>
<style scoped>
.doc-size {
  display: flex;
  align-items: center;
  border-radius: var(--doc-radius);
  min-width: 66px;
}
.doc-size:hover {
  background: var(--doc-hover);
}
.doc-size input {
  width: 46px;
  flex: 1;
  height: var(--doc-control);
  background: transparent;
  border: 0;
  padding-inline: 5px;
}
.doc-size button {
  min-width: 20px;
  padding: 0;
}
.doc-sizes {
  position: fixed;
  margin: 0;
  padding: 5px;
  border: 1px solid var(--doc-line);
  background: var(--doc-surface);
  color: var(--doc-ink);
  border-radius: 7px;
  box-shadow: var(--doc-popover-shadow);
  width: 112px;
  overflow: auto;
  overscroll-behavior: contain;
  font-size: 14px;
}
.doc-sizes div {
  display: flex;
  gap: 8px;
  align-items: center;
  cursor: pointer;
  border-radius: 5px;
  padding: 6px;
}
.doc-sizes i {
  width: 16px;
  color: var(--doc-accent);
}
.doc-highlight {
  background: var(--doc-hover);
}
</style>
