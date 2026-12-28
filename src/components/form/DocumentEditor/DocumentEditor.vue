<script setup lang="ts">
import { computed, provide, ref, watch, onMounted } from 'vue'
import { useEditor } from '@tiptap/vue-3'
import { useElementSize } from '@vueuse/core'
import { documentTitleId } from './defaults'
import { pixels, defaultMargins, papers, type Paper } from './measure'
import StyleManager from './StyleManager.vue'
import ParagraphInspector from './ParagraphInspector.vue'
import { documentColors, usedColors } from './colors'
import SelectionBubble from './SelectionBubble.vue'
import TableOverlay from './TableOverlay.vue'
import { bodyAlignment } from './tableAppearance'
import TableInspector from './TableInspector.vue'
import StyleInspector from './StyleInspector.vue'
import ToolButton from './ToolButton.vue'
import ui from './controls.module.css'
import DocumentContent from './DocumentContent.vue'
import EditorToolbar from './EditorToolbar.vue'
import {
  extensions,
  headings,
  library,
  prepare,
  styleFor,
  tagOf,
  type Template,
  type CustomTag
} from './protocol'
import BlockHandle from './BlockHandle.vue'

const props = defineProps<{
  modelValue: string
  styles?: Template[]
  customTags?: CustomTag[]
  upload?: (file: File) => Promise<string>
}>()
const emit = defineEmits<{
  'update:modelValue': [html: string]
  'update:styles': [styles: Template[]]
}>()
const overrides = ref<Template[]>(props.styles ?? [])
watch(
  () => props.styles,
  (next) => (overrides.value = next ?? [])
)
const styles = computed(() => library(overrides.value, props.customTags))
const guides = ref(false)
const bodyStyle = computed(() => styles.value.find((s) => s.tag === 'p' && s.id === 'body')!)
provide(
  bodyAlignment,
  computed(() => bodyStyle.value.css.textAlign)
)
const panel = ref<'styles' | 'paragraph' | 'table'>()
const editing = ref<Template>()
function manage(style?: Template) {
  panel.value = 'styles'
  editing.value = style
}
function editBlockStyle(pos: number) {
  const node = editor.value?.state.doc.nodeAt(pos)
  if (node) manage(styleFor(node, styles.value))
}
function closePanel() {
  panel.value = undefined
  editing.value = undefined
  editor.value?.view.focus()
}
const canReset = computed(() => {
  const s = editing.value
  if (!s) return false
  const match = (t: Template) => t.tag === s.tag && t.id === s.id
  return (
    overrides.value.some(match) && (!!s.userDefined || library([], props.customTags).some(match))
  )
})
const zoom = ref(100)
const workspace = ref<HTMLElement>()
const frame = ref<HTMLElement>()
const { width } = useElementSize(frame)
const compact = computed(() => width.value > 0 && width.value <= 740)
watch(compact, (small) => {
  showOutline.value = !small
})
function saveStyle(s: Template, remove = false) {
  overrides.value = [
    ...overrides.value.filter((t) => t.id !== s.id || t.tag !== s.tag),
    ...(remove ? [] : [s])
  ]
  emit('update:styles', overrides.value)
  manage()
}
const edges = ref(defaultMargins())
const layout = computed(() => {
  const zoomStyle = { zoom: zoom.value / 100 }
  if (paper.value === 'full') return zoomStyle
  const { width, height } = papers[paper.value]
  const { top, bottom, left, right } = edges.value
  return {
    ...zoomStyle,
    width: pixels(width, 'cm'),
    minHeight: pixels(height, 'cm'),
    padding: [top, right, bottom, left].map((n) => pixels(n, 'cm')).join(' ')
  }
})
const paper = ref<Paper>('full'),
  showOutline = ref(true)
function sync(html: string) {
  if (html !== props.modelValue) emit('update:modelValue', html)
}
const editor = useEditor({
  extensions: extensions(props.customTags ?? [], () => styles.value),
  content: prepare(props.modelValue),
  onSelectionUpdate: () => {
    if (panel.value !== 'styles') panel.value = undefined
  },
  onUpdate: ({ editor }) => {
    if (panel.value !== 'styles') panel.value = undefined
    sync(editor.getHTML())
  }
})
provide(
  documentColors,
  computed(() => (editor.value ? usedColors(editor.value, styles.value) : []))
)
onMounted(() => sync(editor.value!.getHTML()))
watch(
  () => props.modelValue,
  (html) => {
    const e = editor.value
    if (!e || html === e.getHTML()) return
    panel.value = undefined
    e.commands.setContent(prepare(html), { emitUpdate: false })
    sync(e.getHTML())
  }
)
watch(styles, () => {
  const e = editor.value
  if (!e) return
  const tr = e.state.tr
  tr.doc.descendants((node, pos) => {
    const id = node.attrs['data-style']
    if (id && !styles.value.some((s) => s.tag === tagOf(node) && s.id === id))
      tr.setNodeAttribute(pos, 'data-style', null)
  })
  if (tr.docChanged) e.view.dispatch(tr)
})
const documentTitle = computed(() => {
  let title = ''
  editor.value?.state.doc.forEach((node) => {
    if (!title && node.type.name === 'paragraph' && node.attrs['data-style'] === documentTitleId)
      title = node.textContent.slice(0, 60)
  })
  return title
})
const outline = computed(() => {
  const items: { pos: number; label: string; level: number }[] = []
  editor.value?.state.doc.descendants((node, pos) => {
    if (node.type.name === 'heading')
      items.push({ pos, label: node.textContent || '未命名标题', level: node.attrs.level })
  })
  return items
})
const chapter = computed(
  () => outline.value.filter((i) => i.pos <= editor.value!.state.selection.from).at(-1)?.pos
)
const folded = ref(new Set<number>())
const rows = computed(() => {
  let hiddenBelow = 7
  return outline.value.flatMap((item, index) => {
    if (item.level > hiddenBelow) return []
    hiddenBelow = folded.value.has(item.pos) ? item.level : 7
    return [{ ...item, parent: (outline.value[index + 1]?.level ?? 0) > item.level }]
  })
})
watch(outline, (items, old) => {
  if (!old) return
  const next = new Set<number>()
  old.forEach((item, i) => {
    if (folded.value.has(item.pos) && items[i]?.level === item.level) next.add(items[i]!.pos)
  })
  folded.value = next
})
const selected = computed(() => {
  const { doc, selection } = editor.value!.state
  return selection.ranges.reduce(
    (n, { $from, $to }) => n + doc.textBetween($from.pos, $to.pos).replace(/\s/g, '').length,
    0
  )
})
function jump(pos: number) {
  if (compact.value) showOutline.value = false
  const e = editor.value!
  e.commands.setTextSelection(pos + 1)
  e.view.focus()
  const el = e.view.nodeDOM(pos)
  if (el instanceof HTMLElement) el.scrollIntoView?.({ block: 'center' })
}
const count = computed(() => editor.value?.state.doc.textContent.replace(/\s/g, '').length ?? 0)
const types: Record<string, string> = {
  paragraph: '正文',
  ...Object.fromEntries(headings.map((n) => ['h' + n, '标题 ' + n])),
  bulletList: '无序列表',
  orderedList: '有序列表',
  blockquote: '引用',
  codeBlock: '代码块'
}
function convert(type: string) {
  const e = editor.value!
  const chain = e.chain().focus().clearNodes()
  if (type.startsWith('h'))
    chain.setHeading({ level: Number(type[1]) as (typeof headings)[number] })
  if (type === 'bulletList') chain.toggleBulletList()
  if (type === 'orderedList') chain.toggleOrderedList()
  if (type === 'blockquote') chain.toggleBlockquote()
  if (type === 'codeBlock') chain.setCodeBlock()
  chain.run()
}
</script>
<template>
  <section
    ref="frame"
    :style="{ '--grid-guide': guides ? '1px dashed #b1b8c4' : undefined }"
    v-if="editor"
    :class="[ui.theme, 'doc-editor']"
  >
    <EditorToolbar
      :small="width > 0 && width <= 680"
      :editor="editor"
      :styles="styles"
      :custom-tags="customTags"
      :upload="upload"
      v-model:paper="paper"
      v-model:edges="edges"
      @manage="manage"
      @settings="panel = $event"
    >
      <template #title
        ><slot
          name="title"
          :title="
            documentTitle ||
            outline.find((item) => item.level === 1)?.label ||
            editor.state.doc.firstChild?.textContent.slice(0, 60)
          "
      /></template>
      <template #actions><slot name="actions" /></template>
    </EditorToolbar>
    <div class="doc-desk">
      <aside v-if="showOutline" class="doc-outline" aria-label="大纲">
        <div class="doc-outline-head">
          <strong>大纲</strong
          ><ToolButton label="关闭大纲" icon="i-lucide:x" @click="showOutline = false" />
        </div>
        <small v-if="!outline.length">设置标题后会在这里显示</small>
        <div
          class="doc-outline-row"
          v-for="i in rows"
          :key="i.pos"
          :style="{ paddingLeft: (i.level - 1) * 14 + 'px' }"
        >
          <button
            v-if="i.parent"
            type="button"
            :class="[ui.button, 'doc-fold']"
            :aria-label="(folded.has(i.pos) ? '展开' : '折叠') + i.label"
            :aria-expanded="!folded.has(i.pos)"
            @click="folded.has(i.pos) ? folded.delete(i.pos) : folded.add(i.pos)"
          >
            <i :class="folded.has(i.pos) ? 'i-lucide:chevron-right' : 'i-lucide:chevron-down'" />
          </button>
          <button
            type="button"
            :class="[ui.button, 'doc-outline-item']"
            :aria-current="chapter === i.pos"
            :title="i.label"
            @click="jump(i.pos)"
          >
            {{ i.label }}
          </button>
        </div>
      </aside>
      <div ref="workspace" class="doc-workspace">
        <div class="doc-sheet" :style="layout" :data-paper="paper">
          <DocumentContent :editor="editor" :styles="styles" />
          <BlockHandle
            @edit-style="editBlockStyle"
            @settings="panel = $event"
            :editor="editor"
            :types="types"
            @convert="convert"
          />
        </div>
      </div>
      <TableOverlay :editor="editor" :panel="panel" /><SelectionBubble
        v-if="workspace && !panel"
        :editor="editor"
        :workspace="workspace"
      /><template v-if="panel === 'styles'">
        <StyleManager
          v-if="!editing"
          :editor="editor"
          :styles="styles"
          @edit="manage"
          @close="closePanel"
        />
        <StyleInspector
          v-else
          :key="editing.tag + editing.id"
          :styles="styles"
          :initial="editing"
          :can-reset="canReset"
          @cancel="manage()"
          @close="closePanel"
          @remove="saveStyle(editing!, true)"
          @save="saveStyle"
        />
      </template>
      <ParagraphInspector
        v-if="panel === 'paragraph'"
        :editor="editor"
        :styles="styles"
        @close="closePanel"
      />
      <TableInspector
        v-if="panel === 'table'"
        :body="bodyStyle"
        :styles="styles"
        v-model:guides="guides"
        :editor="editor"
        @close="closePanel"
      />
    </div>
    <footer class="doc-status">
      <ToolButton
        label="大纲"
        icon="i-lucide:list-tree"
        :aria-pressed="showOutline"
        @click="showOutline = !showOutline"
      />
      <span :class="ui.divider" /><span
        >字数 {{ selected ? selected + ' / ' : '' }}{{ count }}</span
      >
      <span :class="ui.divider" /><span>{{ outline.length }} 个标题</span>
      <span class="doc-spacer" />
      <ToolButton
        label="缩小"
        icon="i-lucide:minus"
        :disabled="zoom <= 50"
        @click="zoom = Math.max(50, zoom - 10)"
      />
      <button type="button" :class="ui.button" title="重置缩放" @click="zoom = 100">
        {{ zoom }}%
      </button>
      <ToolButton
        label="放大"
        icon="i-lucide:plus"
        :disabled="zoom >= 200"
        @click="zoom = Math.min(200, zoom + 10)"
      />
    </footer>
  </section>
</template>
<style scoped src="./document.css"></style>
