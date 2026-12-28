<script setup lang="ts">
import FloatingPanel from './FloatingPanel.vue'
import ToolButton from './ToolButton.vue'
import AlignmentButtons from './AlignmentButtons.vue'
import { formatParagraph } from './selection'
import type { ParagraphFormat } from './formatting'
import ui from './controls.module.css'
import { computed, nextTick, onMounted, onBeforeUnmount, ref } from 'vue'
import type { Editor } from '@tiptap/vue-3'
import { Selection } from '@tiptap/pm/state'

const props = defineProps<{ editor: Editor; types: Record<string, string> }>()
const emit = defineEmits<{
  convert: [type: string]
  settings: [kind: 'table']
  editStyle: [pos: number]
}>()
const root = ref<HTMLElement>()
const top = ref(0),
  pos = ref(-1),
  open = ref(false),
  drop = ref(-1)
const target = computed(() =>
  pos.value < 0 ? undefined : props.editor.state.doc.nodeAt(pos.value)
)
const kind = computed(() =>
  target.value?.type.name === 'heading' ? 'h' + target.value.attrs.level : target.value?.type.name
)
const align = ref<ParagraphFormat['textAlign']>()
const menu = ref<HTMLElement>()
const converting = ref(false)
let sheet: HTMLElement
function toggleMenu() {
  open.value = !open.value
  converting.value = false
}
async function switchMenu() {
  converting.value = !converting.value
  await nextTick()
  menu.value?.querySelector<HTMLButtonElement>('button:enabled')?.focus({ preventScroll: true })
}
function escape() {
  if (converting.value) {
    switchMenu()
    return
  }
  close()
  props.editor.view.focus()
}
function navigate(event: KeyboardEvent) {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  event.preventDefault()
  const items = Array.from(menu.value?.querySelectorAll<HTMLButtonElement>('button:enabled') ?? [])
  const current = items.indexOf(document.activeElement as HTMLButtonElement)
  items[(current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus()
}
function locate(y: number, drag = false) {
  const { state, view } = props.editor
  const origin = sheet.getBoundingClientRect().top
  const scale = sheet.getBoundingClientRect().width / sheet.offsetWidth
  let found = false
  state.doc.forEach((node, at) => {
    if (found) return
    const el = view.nodeDOM(at)
    if (!(el instanceof HTMLElement)) return
    const rect = el.getBoundingClientRect()
    if (drag) {
      found = y < rect.top + rect.height / 2
      drop.value = found ? at : at + node.nodeSize
      top.value = (found ? rect.top : rect.bottom) - origin
      top.value /= scale
    } else if (y >= rect.top - 4 && y <= rect.bottom + 4) {
      const a = getComputedStyle(el).textAlign
      align.value = a === 'right' || a === 'center' || a === 'justify' ? a : 'left'
      pos.value = at
      top.value = (rect.top - origin) / scale
      found = true
    }
  })
  if (!found && !drag) pos.value = -1
}
function hover(e: MouseEvent) {
  if (!e.buttons && !open.value && drop.value < 0 && !root.value?.contains(e.target as Node))
    locate(e.clientY)
}
function hide() {
  if (!open.value && drop.value < 0) pos.value = -1
}
function close() {
  converting.value = false
  open.value = false
  drop.value = -1
  pos.value = -1
}
function outside(e: Event) {
  if (!root.value?.contains(e.target as Node)) close()
}
function start(e: DragEvent) {
  open.value = false
  drop.value = pos.value
  e.dataTransfer?.setData('text/plain', '')
}
function move(e: DragEvent) {
  if (drop.value < 0) return
  e.preventDefault()
  e.stopPropagation()
  locate(e.clientY, true)
}
function finish(e: DragEvent) {
  if (drop.value < 0) return
  move(e)
  relocate(drop.value)
}
function relocate(to: number) {
  const { state, view } = props.editor
  const at = pos.value
  const node = state.doc.nodeAt(at)
  if (node && at !== to && at + node.nodeSize !== to) {
    const tr = state.tr.delete(at, at + node.nodeSize)
    const dest = tr.mapping.map(to)
    tr.insert(dest, node)
    tr.setSelection(Selection.near(tr.doc.resolve(dest + 1)))
    view.dispatch(tr.scrollIntoView())
    view.focus()
  }
  close()
}
onMounted(() => {
  sheet = root.value!.parentElement!
  sheet.addEventListener('mousemove', hover)
  sheet.addEventListener('mouseleave', hide)
  sheet.addEventListener('dragover', move, true)
  sheet.addEventListener('drop', finish, true)
  document.addEventListener('pointerdown', outside)
  document.addEventListener('focusin', outside)
  props.editor.on('update', close)
})
onBeforeUnmount(() => {
  sheet.removeEventListener('mousemove', hover)
  sheet.removeEventListener('mouseleave', hide)
  sheet.removeEventListener('dragover', move, true)
  sheet.removeEventListener('drop', finish, true)
  document.removeEventListener('pointerdown', outside)
  document.removeEventListener('focusin', outside)
  props.editor.off('update', close)
})
const settings = computed(() => {
  if (pos.value < 0 || !open.value) return undefined
  const type = props.editor.state.doc.nodeAt(pos.value)?.type.name
  if (type === 'table') return '表格设置'
  if (type === 'heading' || type === 'paragraph') return '修改当前样式'
  return undefined
})
function canConvert() {
  const node = props.editor.state.doc.nodeAt(pos.value)
  return (
    node &&
    (node.isTextblock || ['blockquote', 'orderedList', 'bulletList'].includes(node.type.name))
  )
}
function setAlign(value: ParagraphFormat['textAlign']) {
  const { state, view } = props.editor
  const tr = state.tr
  formatParagraph(tr, pos.value, { textAlign: value })
  tr.setSelection(Selection.near(tr.doc.resolve(pos.value + 1)))
  close()
  view.dispatch(tr)
  view.focus()
}
function action(key: string) {
  const { state, view } = props.editor
  const at = pos.value
  const node = state.doc.nodeAt(at)
  if (!node) return
  const end = at + node.nodeSize
  if (key === 'up') return relocate(at - state.doc.resolve(at).nodeBefore!.nodeSize)
  if (key === 'down') return relocate(end + state.doc.resolve(end).nodeAfter!.nodeSize)
  close()
  if (key === 'settings') {
    if (state.selection.from <= at || state.selection.to >= end) {
      view.dispatch(state.tr.setSelection(Selection.near(state.doc.resolve(at + 1))))
    }
    if (node.type.name === 'table') emit('settings', 'table')
    else emit('editStyle', at)
    return
  }
  const tr = state.tr
  if (key === 'copy') {
    tr.insert(end, node)
    tr.setSelection(Selection.near(tr.doc.resolve(end + 1)))
  } else if (key === 'delete') tr.delete(at, end)
  else if (key === 'insert' || key === 'before') {
    const dest = key === 'before' ? at : end
    tr.insert(dest, state.schema.nodes.paragraph!.create())
    tr.setSelection(Selection.near(tr.doc.resolve(dest + 1)))
  } else {
    tr.setSelection(Selection.near(tr.doc.resolve(at + 1)))
  }
  view.dispatch(tr.scrollIntoView())
  view.focus()
  if (key in props.types) emit('convert', key)
}
</script>
<template>
  <div
    ref="root"
    @keydown.esc.stop="escape"
    v-show="pos >= 0"
    class="doc-handle"
    :class="{ 'doc-moving': drop >= 0 }"
    :style="{ top: top + 'px' }"
  >
    <button
      type="button"
      :class="[ui.button, 'doc-add']"
      title="下方添加段落"
      aria-label="下方添加段落"
      @click="action('insert')"
    >
      <i class="i-lucide:plus" :class="ui.icon" />
    </button>
    <button
      type="button"
      :class="[ui.button, 'doc-grip']"
      draggable="true"
      aria-label="块菜单"
      title="块菜单 · 拖动可移动块"
      :aria-expanded="open"
      @dragstart="start"
      @dragend="close"
      @click="toggleMenu"
    >
      <span v-if="kind === 'paragraph'">T</span
      ><span v-else-if="kind?.startsWith('h')">{{ kind.toUpperCase() }}</span
      ><i v-else :class="ui.icon" class="i-lucide:grip-vertical" />
    </button>
    <FloatingPanel
      v-if="open"
      side
      :aria-label="converting ? '转换块类型' : '块操作'"
      @close="close"
      @keydown="navigate"
      @keydown.esc.capture.stop.prevent="escape"
      ><div class="doc-menu" ref="menu">
        <template v-if="!converting">
          <div v-if="settings === '修改当前样式'" class="doc-quick">
            <ToolButton
              v-for="key in ['paragraph', 'h1', 'h2', 'h3']"
              :key="key"
              :label="types[key]!"
              :aria-pressed="key === kind"
              @click="action(key)"
              >{{ key === 'paragraph' ? 'T' : key.toUpperCase() }}</ToolButton
            >
            <AlignmentButtons :value="align" @change="setAlign" />
            <ToolButton label="无序列表" icon="i-lucide:list" @click="action('bulletList')" />
            <ToolButton
              label="有序列表"
              icon="i-lucide:list-ordered"
              @click="action('orderedList')"
            />
            <ToolButton label="修改当前样式" icon="i-lucide:pilcrow" @click="action('settings')" />
            <ToolButton label="更多转换" icon="i-lucide:ellipsis" @click="switchMenu" />
          </div>
          <button
            type="button"
            v-else-if="settings"
            :class="[ui.button, 'doc-item']"
            @click="action('settings')"
          >
            <i :class="ui.icon" class="i-lucide:table-properties" />{{ settings }}
          </button>
          <hr v-if="settings" />
          <div class="doc-quick">
            <ToolButton
              label="上方插入"
              icon="i-lucide:between-horizontal-start"
              @click="action('before')"
            />
            <ToolButton
              label="下方插入"
              icon="i-lucide:between-horizontal-end"
              @click="action('insert')"
            />
            <ToolButton
              label="上移块"
              icon="i-lucide:arrow-up"
              :disabled="pos === 0"
              @click="action('up')"
            />
            <ToolButton
              label="下移块"
              icon="i-lucide:arrow-down"
              :disabled="pos + (target?.nodeSize ?? 0) >= editor.state.doc.content.size"
              @click="action('down')"
            />
          </div>

          <button type="button" :class="[ui.button, 'doc-item']" @click="action('copy')">
            <i :class="ui.icon" class="i-lucide:copy" />复制块
          </button>
          <button
            v-if="!settings && canConvert()"
            :class="[ui.button, 'doc-item']"
            type="button"
            @click="switchMenu"
          >
            <i :class="ui.icon" class="i-lucide:repeat-2" />转换为<i
              :class="ui.icon"
              class="i-lucide:chevron-right doc-next"
            />
          </button>
          <hr />
          <button
            type="button"
            :class="[ui.button, 'doc-item', 'doc-danger']"
            @click="action('delete')"
          >
            <i :class="ui.icon" class="i-lucide:trash-2" />删除块
          </button>
        </template>
        <template v-else>
          <button type="button" :class="[ui.button, 'doc-item']" @click="switchMenu">
            <i :class="ui.icon" class="i-lucide:chevron-left" />返回块菜单
          </button>
          <hr />
          <button
            type="button"
            :class="[ui.button, 'doc-item']"
            v-for="(label, key) in types"
            :key="key"
            @click="action(key)"
          >
            转为{{ label }}
          </button>
        </template>
      </div></FloatingPanel
    >
  </div>
</template>
<style scoped>
.doc-handle {
  position: absolute;
  left: 6px;
  display: flex;
  align-items: center;
  z-index: 4;
  color: var(--doc-ink);
  font-size: 13px;
}
.doc-add {
  padding: 0;
  min-width: 22px;
  color: var(--doc-muted);
}
@container doc-editor (max-width:740px) {
  .doc-add {
    display: none;
  }
}
.doc-grip {
  min-width: 0;
  cursor: grab;
  width: 24px;
  padding: 0;
  color: var(--doc-muted);
}
.doc-moving {
  width: 96%;
  border-top: 2px solid var(--doc-accent);
  pointer-events: none;
}
.doc-quick {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
  padding: 4px;
}
.doc-grip span {
  font:
    600 13px Georgia,
    serif;
}
.doc-menu {
  width: 158px;
}
.doc-item {
  width: 100%;
  height: 32px;
  justify-content: flex-start;
  gap: 9px;
  padding: 0 10px;
}
.doc-menu hr {
  margin: 4px 6px;
  border: 0;
  border-top: 1px solid var(--doc-line);
}
.doc-menu .doc-next {
  margin-left: auto;
  font-size: 14px;
}
.doc-menu .doc-danger {
  color: var(--doc-danger);
}
.doc-menu .doc-danger:hover {
  background: var(--doc-danger-hover);
}
</style>
