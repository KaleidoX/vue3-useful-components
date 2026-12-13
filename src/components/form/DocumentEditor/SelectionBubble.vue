<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useEventListener, useResizeObserver } from '@vueuse/core'
import { TextSelection } from '@tiptap/pm/state'
import { CellSelection } from '@tiptap/pm/tables'
import type { Editor } from '@tiptap/vue-3'
import TextTools from './TextTools.vue'
import CellTools from './CellTools.vue'
import ui from './controls.module.css'
const props = defineProps<{ editor: Editor; workspace: HTMLElement }>()
const root = ref<HTMLElement>()
const visible = ref(false)
const dragging = ref(false)
const dismissed = ref(false)
const cells = computed(() => props.editor.state.selection instanceof CellSelection)
function place() {
  const { state, view } = props.editor
  const sel = state.selection
  const frame = props.workspace
  const bounds = frame.getBoundingClientRect()
  let rect: DOMRect | undefined
  let tableTop: number | undefined
  if (cells.value) {
    tableTop = view.dom
      .querySelector('.selectedCell')
      ?.closest('table')
      ?.getBoundingClientRect().top
    const list = Array.from(view.dom.querySelectorAll('.selectedCell'), (el) =>
      el.getBoundingClientRect()
    )
    if (list.length) {
      const x = Math.min(...list.map((r) => r.left)),
        y = Math.min(...list.map((r) => r.top))
      rect = new DOMRect(
        x,
        y,
        Math.max(...list.map((r) => r.right)) - x,
        Math.max(...list.map((r) => r.bottom)) - y
      )
    }
  } else if (
    sel instanceof TextSelection &&
    !sel.empty &&
    state.doc.textBetween(sel.from, sel.to) &&
    props.editor.can().toggleBold()
  ) {
    const range = document.createRange()
    const start = view.domAtPos(sel.from),
      end = view.domAtPos(sel.to)
    range.setStart(start.node, start.offset)
    range.setEnd(end.node, end.offset)
    rect = range.getBoundingClientRect?.()
  }
  visible.value =
    !!rect &&
    rect.bottom > bounds.top &&
    rect.top < bounds.top + frame.clientHeight &&
    rect.right >= bounds.left &&
    rect.left <= bounds.left + frame.clientWidth
  if (!visible.value || !root.value || !rect) return
  const origin = root.value.offsetParent?.getBoundingClientRect()
  if (!origin) return
  const w = root.value.offsetWidth,
    h = root.value.offsetHeight
  const above =
    tableTop !== undefined && rect.top - tableTop < 125 && tableTop - bounds.top > h + 20
      ? tableTop - 18
      : rect.top - 8
  const top = above - bounds.top - h
  const bottom = rect.bottom - bounds.top + 8
  const y = top >= 4 ? top : Math.min(bottom, frame.clientHeight - h - 4)
  const x = Math.max(
    4,
    Math.min((rect.left + rect.right - w) / 2 - bounds.left, frame.clientWidth - w - 4)
  )
  root.value.style.left = bounds.left - origin.left + x + 'px'
  root.value.style.top = bounds.top - origin.top + Math.max(4, y) + 'px'
}
watch(
  () => props.editor.state.selection,
  (next, prev) => {
    if (!prev || !next.eq(prev)) dismissed.value = false
    place()
  },
  { flush: 'post', immediate: true }
)
watch([root, () => props.editor.state.doc], place, { flush: 'post' })
useResizeObserver([root, () => props.workspace, props.editor.view.dom], place)
useEventListener(() => props.workspace, 'scroll', place, true)
useEventListener(document, 'pointerdown', (e) => {
  if (root.value?.contains(e.target as Node)) return
  const band =
    e.target instanceof Element &&
    !!e.target.closest('.doc-overlay') &&
    props.workspace.parentElement?.contains(e.target)
  dragging.value = props.workspace.contains(e.target as Node)
  dismissed.value = !dragging.value && !band
})
function release() {
  if (dragging.value) {
    dragging.value = false
    place()
  }
}
useEventListener(window, 'pointerup', release)
useEventListener(window, 'pointercancel', release)
useEventListener(document, 'keydown', (e) => {
  if (
    e.key === 'Escape' &&
    (root.value?.contains(e.target as Node) || props.workspace.contains(e.target as Node))
  )
    dismissed.value = true
})
</script>
<template>
  <div
    v-if="visible && !dragging && !dismissed"
    ref="root"
    class="doc-bubble"
    role="toolbar"
    :aria-label="cells ? '单元格快捷工具' : '选中文字快捷工具'"
    @mousedown="($event.target as Element).closest('button') && $event.preventDefault()"
  >
    <TextTools :editor="editor" prefix="选区" />
    <template v-if="cells"
      ><span :class="[ui.divider, 'doc-separator']" /><CellTools :editor="editor"
    /></template>
  </div>
</template>
<style scoped>
.doc-bubble {
  position: absolute;
  z-index: 4;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 2px;
  width: max-content;
  max-width: calc(100% - 10px);
  font-size: 13px;
  padding: 4px;
  box-sizing: border-box;
  border-radius: 8px;
  background: var(--doc-surface);
  border: 1px solid var(--doc-line);
  box-shadow: var(--doc-popover-shadow);
}
@container doc-editor (max-width:470px) {
  .doc-separator {
    display: none;
  }
  .doc-bubble {
    max-width: min(260px, calc(100% - 10px));
    gap: 3px;
  }
}
@container doc-editor (max-width:360px) {
  .doc-bubble {
    --doc-control: 24px;
    --doc-icon: 14px;
  }
}
</style>
