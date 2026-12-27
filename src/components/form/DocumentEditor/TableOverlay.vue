<script setup lang="ts">
import { computed, ref, shallowRef, watch, onMounted } from 'vue'
import { useEventListener, useResizeObserver } from '@vueuse/core'
import type { Editor } from '@tiptap/vue-3'
import { CellSelection, TableMap, isInTable, selectedRect } from '@tiptap/pm/tables'
import ui from './controls.module.css'
const props = defineProps<{ editor: Editor; panel?: string }>()

const root = ref<HTMLElement>()
const workspace = shallowRef<HTMLElement>()
const table = shallowRef<HTMLTableElement>()
const at = ref(-1)
const busy = ref(false)
const box = ref({ x: 0, y: 0, w: 0, h: 0 })
type Band = { start: number; end: number; active: boolean }
const rows = ref<Band[]>([]),
  columns = ref<Band[]>([])
const axes = computed(() => [
  { name: '行', bands: rows.value },
  { name: '列', bands: columns.value }
])
function locate() {
  const { view, state } = props.editor
  if (!isInTable(state)) {
    table.value = undefined
    return
  }
  const pos = selectedRect(state).tableStart - 1
  const dom = view.nodeDOM(pos)
  at.value = pos
  table.value = dom instanceof HTMLElement ? (dom.querySelector('table') ?? undefined) : undefined
  measure()
}
function hover(event: MouseEvent) {
  if (busy.value || props.panel || props.editor.state.selection instanceof CellSelection) return
  const el = (event.target as HTMLElement).closest('table')
  if (!el) {
    if (table.value && !isInTable(props.editor.state)) {
      const b = table.value.getBoundingClientRect()
      if (
        event.clientY < b.top - 20 ||
        event.clientY > b.bottom + 8 ||
        event.clientX < b.left - 30 ||
        event.clientX > b.right + 8
      )
        table.value = undefined
    }
    return
  }
  if (el === table.value || !el.rows[0]?.cells[0]) return
  const { state, view } = props.editor
  const resolved = state.doc.resolve(view.posAtDOM(el.rows[0].cells[0], 0))
  for (let i = resolved.depth; i > 0; i--)
    if (resolved.node(i).type.name === 'table') {
      at.value = resolved.before(i)
      table.value = el
      measure()
      break
    }
}
function measure() {
  const el = table.value,
    frame = workspace.value
  if (!el?.isConnected || !frame || !root.value) return
  const bounds = frame.getBoundingClientRect(),
    origin = root.value.parentElement!.getBoundingClientRect()
  const r = el.getBoundingClientRect()
  Object.assign(root.value.style, {
    left: bounds.left - origin.left + 'px',
    top: bounds.top - origin.top + 'px',
    width: frame.clientWidth + 'px',
    height: frame.clientHeight + 'px'
  })
  const x = r.left - bounds.left,
    y = r.top - bounds.top
  box.value = { x, y, w: r.width, h: r.height }
  const { state } = props.editor
  const sel =
    state.selection instanceof CellSelection && isInTable(state) ? selectedRect(state) : undefined
  rows.value = Array.from(el.rows, (row, i) => {
    const b = row.getBoundingClientRect()
    return {
      start: b.top - r.top,
      end: b.bottom - r.top,
      active:
        !!sel && sel.left === 0 && sel.right === sel.map.width && i >= sel.top && i < sel.bottom
    }
  })
  columns.value = Array.from(el.querySelectorAll('col'), (col, i) => {
    const b = col.getBoundingClientRect()
    return {
      start: b.left - r.left,
      end: b.right - r.left,
      active:
        !!sel && sel.top === 0 && sel.bottom === sel.map.height && i >= sel.left && i < sel.right
    }
  })
}
function select(axis?: string, index = 0, insert = false) {
  const { state, view } = props.editor
  const pos = at.value
  const node = state.doc.nodeAt(pos)
  if (node?.type.name !== 'table') return
  const map = TableMap.get(node)
  const first = axis === '行' ? index * map.width : axis === '列' ? index : 0
  const last =
    axis === '行'
      ? first + map.width - 1
      : axis === '列'
        ? first + (map.height - 1) * map.width
        : map.map.length - 1
  const cell = (i: number) => state.doc.resolve(pos + 1 + map.map[i]!)
  const selection =
    axis === '行'
      ? CellSelection.rowSelection(cell(first), cell(last))
      : axis === '列'
        ? CellSelection.colSelection(cell(first), cell(last))
        : new CellSelection(cell(first), cell(last))
  view.dispatch(state.tr.setSelection(selection))
  if (insert) {
    if (axis === '行') props.editor.commands.addRowAfter()
    else props.editor.commands.addColumnAfter()
  }
  view.focus()
  measure()
}
function context(e: MouseEvent) {
  const cell = (e.target as HTMLElement).closest('td,th')
  if (!cell || !props.editor.view.dom.contains(cell)) return
  const selection = props.editor.state.selection
  if (
    !selection.empty &&
    !(selection instanceof CellSelection) &&
    cell.contains(window.getSelection()?.anchorNode ?? null)
  )
    return
  e.preventDefault()
  const { view, state } = props.editor
  if (!cell.classList.contains('selectedCell')) {
    const pos = view.posAtDOM(cell, 0) - 1
    view.dispatch(state.tr.setSelection(CellSelection.create(state.doc, pos)))
  }
  locate()
}
onMounted(() => {
  workspace.value = root.value!.parentElement!.querySelector<HTMLElement>('.doc-workspace')!
  locate()
})
watch(
  () => props.editor.state.selection,
  () => {
    locate()
  },
  { flush: 'post' }
)
watch([() => props.editor.state.doc, () => props.panel], locate, { flush: 'post' })
useResizeObserver([workspace, table, props.editor.view.dom], measure)
useEventListener(workspace, 'scroll', measure, true)
useEventListener(workspace, 'mousemove', hover)
useEventListener(workspace, 'contextmenu', context)
useEventListener(workspace, 'pointerdown', () => {
  busy.value = true
})
useEventListener(window, 'pointerup', () => {
  busy.value = false
})
useEventListener(window, 'pointercancel', () => {
  busy.value = false
})
</script>
<template>
  <div
    ref="root"
    class="doc-overlay"
    @mousedown="($event.target as Element).closest('button') && $event.preventDefault()"
  >
    <div
      v-if="table && !panel && !busy"
      class="doc-track"
      :style="{ left: box.x + 'px', top: box.y + 'px', width: box.w + 'px', height: box.h + 'px' }"
    >
      <div class="doc-menu-anchor">
        <button
          type="button"
          class="doc-corner"
          :class="ui.nativeControl"
          title="选择整个表格"
          aria-label="选择整个表格"
          @click="select()"
        >
          <i class="i-lucide:grip" />
        </button>
      </div>
      <div
        v-for="axis in axes"
        :key="axis.name"
        :class="axis.name === '行' ? 'doc-rows' : 'doc-cols'"
      >
        <template v-for="(band, i) in axis.bands" :key="i">
          <button
            type="button"
            class="doc-band"
            :class="ui.nativeControl"
            :aria-pressed="band.active"
            :aria-label="'选择第 ' + (i + 1) + ' ' + axis.name"
            :title="'选择第 ' + (i + 1) + ' ' + axis.name"
            :style="{ '--start': band.start + 'px', '--size': band.end - band.start + 'px' }"
            @click="select(axis.name, i)"
          />
          <button
            type="button"
            class="doc-insert"
            :class="ui.nativeControl"
            :aria-label="'第 ' + (i + 1) + ' ' + axis.name + '后插入'"
            :title="'第 ' + (i + 1) + ' ' + axis.name + '后插入'"
            :style="{ '--end': band.end + 'px' }"
            @click="select(axis.name, i, true)"
          >
            <i class="i-lucide:plus" />
          </button>
        </template>
      </div>
    </div>
  </div>
</template>
<style scoped>
.doc-overlay {
  position: absolute;
  z-index: 3;
  pointer-events: none;
  overflow: hidden;
  font-size: 13px;
}
.doc-track,
.doc-rows,
.doc-cols {
  position: absolute;
  inset: 0;
}
.doc-track :is(.doc-insert, .doc-band, .doc-corner) {
  pointer-events: auto;
  position: absolute;
  appearance: none;
  padding: 0;
  border: 0;
  cursor: pointer;
  box-shadow: none;
  margin: 0;
}
.doc-band {
  background: #e1e3e7;
}
.doc-rows .doc-band {
  left: -9px;
  top: var(--start);
  width: 8px;
  height: var(--size);
  cursor: e-resize;
}
.doc-cols .doc-band {
  top: -9px;
  left: var(--start);
  height: 8px;
  width: var(--size);
  cursor: s-resize;
}
.doc-band:hover,
.doc-band:focus-visible {
  background: #90b7ff;
}
.doc-band[aria-pressed='true'] {
  background: var(--doc-accent);
}
.doc-corner,
.doc-insert {
  display: grid;
  place-items: center;
  color: var(--doc-muted);
  background: transparent;
  border-radius: 4px;
}
.doc-menu-anchor {
  position: absolute;
  left: -25px;
  top: -18px;
  width: 18px;
  height: 18px;
  pointer-events: auto;
}
.doc-corner {
  left: 0;
  top: 0;
  width: 18px;
  height: 18px;
  font-size: 15px;
}
.doc-corner:is(:hover, :focus-visible) {
  background: var(--doc-selected);
  color: var(--doc-accent);
}
.doc-insert {
  width: 14px;
  height: 14px;
  z-index: 1;
  --line: #828793;
  font-size: 12px;
}
.doc-insert i {
  visibility: hidden;
}
.doc-insert::before {
  content: '';
  width: 4px;
  height: 4px;
  border-radius: 50%;
  position: absolute;
  background: var(--line);
}
.doc-cols .doc-insert {
  left: calc(var(--end) - 7px);
  top: -13px;
}
.doc-rows .doc-insert {
  top: calc(var(--end) - 7px);
  left: -13px;
}
.doc-insert:is(:hover, :focus-visible) {
  border-radius: 50%;
  color: white;
  background: var(--doc-accent);
}
.doc-insert:is(:hover, :focus-visible) i {
  visibility: visible;
}
.doc-insert:is(:hover, :focus-visible)::before {
  display: none;
}
.doc-insert:is(:hover, :focus-visible)::after {
  content: '';
  position: absolute;
  background: var(--doc-accent);
  pointer-events: none;
}
.doc-cols .doc-insert::after {
  width: 2px;
  top: 100%;
  height: v-bind("box.h+'px'");
}
.doc-rows .doc-insert::after {
  height: 2px;
  left: 100%;
  width: v-bind("box.w+'px'");
}
</style>
