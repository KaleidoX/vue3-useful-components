<script setup lang="ts">
import { nextTick, ref, watch, useId, inject, provide } from 'vue'
import type { Editor } from '@tiptap/vue-3'
import { useResizeObserver } from '@vueuse/core'
import ToolButton from './ToolButton.vue'

const props = defineProps<{
  editor: Editor
  label: string
  icon?: string
  disabled?: boolean
  pressed?: boolean
}>()
const emit = defineEmits<{ open: [] }>()
const nested = inject('doc-command-panel', false)
provide('doc-command-panel', true)
const id = useId()
const root = ref<HTMLElement>()
const panel = ref<HTMLElement>()
const open = ref(false)
const left = ref(0)
function dismiss() {
  open.value = false
}
function cancel() {
  dismiss()
  props.editor.view.focus()
}
function outside(event: Event) {
  if (!root.value?.contains(event.target as Node)) dismiss()
}
function place() {
  const el = panel.value
  if (!el || !root.value) return
  const frame = el.offsetParent as HTMLElement
  if (!frame) return
  if (nested) return
  const box = frame.getBoundingClientRect()
  const anchor = root.value.getBoundingClientRect()
  left.value = Math.max(0, Math.min(anchor.left - box.left, box.width - el.offsetWidth))
  el.style.maxHeight = Math.max(90, window.innerHeight - box.bottom - 12) + 'px'
}
useResizeObserver(panel, place)
function navigate(event: KeyboardEvent) {
  if (!['ArrowDown', 'ArrowUp'].includes(event.key) || !(event.target instanceof HTMLButtonElement))
    return
  const buttons = Array.from(
    panel.value?.querySelectorAll<HTMLButtonElement>('button:enabled:not([data-secondary])') ?? []
  )
  if (!buttons.length) return
  event.preventDefault()
  event.stopPropagation()
  const index = buttons.indexOf(event.target)
  buttons[(index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]?.focus()
}
async function toggle() {
  if (open.value) {
    cancel()
    return
  }
  emit('open')
  open.value = true
  await nextTick()
  place()
  const el = panel.value
  const target =
    el?.querySelector<HTMLElement>('[data-initial],button[aria-pressed=true]') ??
    el?.querySelector<HTMLElement>('button:enabled,select:enabled,input:enabled')
  target?.focus({ preventScroll: true })
  if (target && el) el.scrollTop = Math.max(0, target.offsetTop - el.clientHeight / 2)
}
watch(open, (visible, _, cleanup) => {
  if (!visible) return
  const e = props.editor
  document.addEventListener('pointerdown', outside, true)
  document.addEventListener('focusin', outside)
  window.addEventListener('resize', place)
  e.on('selectionUpdate', dismiss)
  cleanup(() => {
    document.removeEventListener('pointerdown', outside, true)
    document.removeEventListener('focusin', outside)
    window.removeEventListener('resize', place)
    e.off('selectionUpdate', dismiss)
  })
})
</script>
<template>
  <div
    ref="root"
    class="doc-anchor"
    :class="{ 'doc-nested': nested }"
    @keydown.esc.stop.prevent="cancel"
  >
    <ToolButton
      :label="label"
      :icon="icon"
      :disabled="disabled"
      :aria-pressed="pressed"
      :aria-expanded="open"
      :aria-controls="open ? id : undefined"
      :class="{ 'doc-menu-entry': nested }"
      @click="toggle"
    >
      <slot name="trigger" /><i class="i-lucide:chevron-down doc-arrow" aria-hidden="true" />
    </ToolButton>
    <div
      v-if="open"
      ref="panel"
      :id="id"
      class="doc-popover"
      :class="{ 'doc-inline': nested }"
      :style="{ left: left + 'px' }"
      role="group"
      :aria-label="label"
      @keydown="navigate"
    >
      <slot :close="cancel" :dismiss="dismiss" />
    </div>
  </div>
</template>
<style scoped>
.doc-anchor {
  display: flex;
  flex: none;
  flex-wrap: wrap;
}
.doc-arrow {
  font-size: 12px;
  color: var(--doc-muted);
  margin-left: 2px;
}
.doc-popover {
  position: absolute;
  top: calc(100% + 2px);
  z-index: 10;
  min-width: min(180px, 100%);
  width: max-content;
  max-width: 100%;
  box-sizing: border-box;
  overflow: auto;
  overscroll-behavior: contain;
  border: 1px solid var(--doc-line);
  border-radius: 8px;
  background: var(--doc-surface);
  padding: 5px;
  box-shadow: var(--doc-popover-shadow);
}
.doc-inline {
  position: static;
  border: none;
  box-shadow: none;
  padding: 0;
}
.doc-nested {
  height: auto;
  display: grid;
  grid-template-columns: 1fr;
}
.doc-menu-entry {
  justify-content: flex-start;
  gap: 9px;
  height: 34px;
  padding: 0;
}
.doc-menu-entry .doc-arrow {
  margin-left: auto;
}
</style>
