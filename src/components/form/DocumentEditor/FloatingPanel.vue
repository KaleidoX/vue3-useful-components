<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useEventListener, useResizeObserver } from '@vueuse/core'
const props = defineProps<{ side?: boolean; flyout?: boolean }>()
const emit = defineEmits<{ close: [] }>()
const root = ref<HTMLElement>()
function place() {
  const el = root.value
  if (!el) return
  const rect = el.parentElement!.getBoundingClientRect()
  if (props.flyout) {
    const box = el.parentElement!.closest<HTMLElement>('[popover]')?.getBoundingClientRect() ?? rect
    const x =
      box.right + el.offsetWidth + 6 <= innerWidth ? box.right + 2 : box.left - el.offsetWidth - 2
    Object.assign(el.style, {
      left: Math.max(4, Math.min(innerWidth - el.offsetWidth - 4, x)) + 'px',
      top: Math.max(4, Math.min(innerHeight - el.offsetHeight - 4, rect.top - 6)) + 'px',
      maxHeight: innerHeight - 8 + 'px'
    })
    return
  }
  if (props.side) {
    const scale = el.getBoundingClientRect().width / el.offsetWidth || 1
    const w = el.getBoundingClientRect().width
    const left =
      rect.left > w + 10 ? rect.left - w - 6 : Math.min(innerWidth - w - 5, rect.right + 6)
    const panelHeight = el.getBoundingClientRect().height
    const top =
      rect.left > w + 10
        ? rect.top
        : rect.bottom + panelHeight + 6 < innerHeight
          ? rect.bottom + 4
          : rect.top - panelHeight - 4
    Object.assign(el.style, {
      left: left / scale + 'px',
      top: Math.max(5, Math.min(innerHeight - panelHeight - 5, top)) / scale + 'px',
      maxHeight: (innerHeight - 10) / scale + 'px'
    })
    return
  }
  const below = innerHeight - rect.bottom - 8
  const above = rect.top - 8
  const flip =
    (below < el.scrollHeight + 4 && above > below) ||
    (el.closest('.doc-bubble') && above > el.scrollHeight + 4)
  Object.assign(el.style, {
    left:
      Math.max(
        4,
        Math.min(
          innerWidth - el.offsetWidth - 4,
          rect.left + el.offsetWidth > innerWidth ? rect.right - el.offsetWidth : rect.left
        )
      ) + 'px',
    maxHeight: Math.max(60, flip ? above : below) + 'px',
    top: flip ? 'auto' : rect.bottom + 4 + 'px',
    bottom: flip ? innerHeight - rect.top + 4 + 'px' : 'auto'
  })
}
function outside(e: Event) {
  if (!root.value?.parentElement?.contains(e.target as Node)) emit('close')
}
useEventListener(document, 'pointerdown', outside, true)
useEventListener(document, 'focusin', outside)
useEventListener(window, 'resize', place)
useEventListener(window, 'scroll', place, true)
useResizeObserver(root, place)
onMounted(() => {
  const el = root.value!
  el.showPopover?.()
  place()
  el.focus({ preventScroll: true })
})
</script>
<template>
  <div
    popover="manual"
    ref="root"
    tabindex="-1"
    role="group"
    class="doc-float"
    @keydown.esc.stop.prevent="emit('close')"
    @mousedown="($event.target as Element).closest('button') && $event.preventDefault()"
  >
    <slot />
  </div>
</template>
<style scoped>
.doc-float {
  position: fixed;
  inset: auto;
  margin: 0;
  z-index: 20;
  outline: none;
  width: max-content;
  max-width: calc(100vw - 8px);
  box-sizing: border-box;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 6px;
  border-radius: 8px;
  border: 1px solid var(--doc-line);
  background: var(--doc-surface);
  color: var(--doc-ink);
  font:
    13px/1.5 system-ui,
    sans-serif;
  box-shadow: var(--doc-popover-shadow);
}
</style>
