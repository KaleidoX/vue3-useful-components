<script setup lang="ts">
import { ref, computed } from 'vue'
import type { Editor } from '@tiptap/vue-3'
import { NodeSelection, type Transaction } from '@tiptap/pm/state'
import { isInTable } from '@tiptap/pm/tables'
import { newTableAttributes } from './defaults'
import { validImage, customName, type CustomTag } from './protocol'
import CommandPanel from './CommandPanel.vue'
import TextEntry from './TextEntry.vue'
import ToolButton from './ToolButton.vue'
import ui from './controls.module.css'
const props = defineProps<{
  editor: Editor
  customTags?: CustomTag[]
  upload?: (file: File) => Promise<string>
}>()
const emit = defineEmits<{ done: [] }>()
const input = ref<HTMLInputElement>()
const busy = ref(false)
const error = ref('')
const grid = ref(0)
const cols = computed(() => (grid.value % 8) + 1)
const rows = computed(() => Math.floor(grid.value / 8) + 1)
function finishLink(close: () => void) {
  close()
  emit('done')
}
function insertLine() {
  props.editor.chain().focus().setHorizontalRule().run()
  emit('done')
}
function insertTable(index: number) {
  grid.value = index
  props.editor
    .chain()
    .focus()
    .insertTable({ rows: rows.value, cols: cols.value, withHeaderRow: true })
    .updateAttributes('table', newTableAttributes)
    .run()
  emit('done')
}
function insertCustom(tag: string) {
  const e = props.editor
  const node = e.schema.nodes[customName(tag)]?.createAndFill()
  if (!node) return
  const tr = e.state.tr.replaceSelectionWith(node)
  e.view.dispatch(tr.scrollIntoView())
  e.view.focus()
  emit('done')
}
function link(value: string) {
  const e = props.editor
  const chain = e.chain().focus().extendMarkRange('link')
  if (!value) return chain.unsetLink().run()
  const href = /^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(value) ? 'https://' + value : value
  if (!e.can().setLink({ href })) return false
  if (e.state.selection.empty && !e.isActive('link')) {
    return (
      chain
        .insertContent({ type: 'text', text: value, marks: [{ type: 'link', attrs: { href } }] })
        // End the typing mark without expanding the cursor to the link just inserted.
        .unsetMark('link')
        .run()
    )
  }
  return chain.setLink({ href }).run()
}
async function insertImage() {
  const file = input.value?.files?.[0],
    e = props.editor
  if (!file || !props.upload) return
  input.value!.value = ''
  error.value = ''
  busy.value = true
  let bookmark = e.state.selection.getBookmark()
  function track({ transaction }: { transaction: Transaction }) {
    bookmark = bookmark.map(transaction.mapping)
  }
  e.on('transaction', track)
  try {
    const src = await props.upload(file)
    if (!validImage(src)) throw new Error()
    if (e.isDestroyed) return
    const { state, view } = e
    const target = bookmark.resolve(state.doc)
    const tr = state.tr
      .setSelection(target)
      .replaceSelectionWith(state.schema.nodes.image!.create({ src, alt: file.name }))
    if (!target.eq(state.selection)) tr.setSelection(state.selection.map(tr.doc, tr.mapping))
    else {
      const end = tr.mapping.map(target.to)
      if (end > 0 && tr.doc.nodeAt(end - 1)?.type.name === 'image')
        tr.setSelection(NodeSelection.create(tr.doc, end - 1))
    }
    view.dispatch(tr)
    if (target.eq(state.selection)) view.focus()
    emit('done')
  } catch {
    error.value = '图片上传失败，请重新选择。'
  } finally {
    busy.value = false
    e.off('transaction', track)
  }
}
</script>
<template>
  <div :class="[ui.group, 'doc-quick']" role="group" aria-label="插入内容">
    <CommandPanel
      layout="menu"
      label="插入表格"
      icon="i-lucide:table"
      :disabled="isInTable(editor.state)"
      :editor="editor"
    >
      <template #trigger>表格</template>
      <template #default>
        <div class="doc-grid-title">{{ rows }} 行 × {{ cols }} 列 · 含表头</div>
        <div class="doc-grid">
          <button
            v-for="(_, index) in 48"
            :key="index"
            type="button"
            :aria-label="Math.floor(index / 8) + 1 + ' 行 ' + ((index % 8) + 1) + ' 列'"
            :class="[
              ui.nativeControl,
              { 'doc-lit': index % 8 < cols && Math.floor(index / 8) < rows }
            ]"
            @mouseenter="grid = index"
            @focus="grid = index"
            @click="insertTable(index)"
          />
        </div>
      </template>
    </CommandPanel>
    <ToolButton
      v-if="upload"
      layout="menu"
      label="图片"
      icon="i-lucide:image"
      :disabled="busy"
      @click="input?.click()"
      >{{ busy ? '上传中' : '图片' }}</ToolButton
    >
    <input
      ref="input"
      hidden
      type="file"
      accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
      @change="insertImage"
    />
    <CommandPanel
      layout="menu"
      :editor="editor"
      label="链接"
      icon="i-lucide:link"
      :pressed="editor.isActive('link')"
      :disabled="!editor.can().toggleBold()"
    >
      <template #trigger>链接</template>
      <template #default="{ close }"
        ><TextEntry
          label="链接地址"
          placeholder="https://"
          :value="editor.getAttributes('link').href"
          :apply="link"
          @close="finishLink(close)"
      /></template>
    </CommandPanel>
    <ToolButton
      layout="menu"
      label="代码块"
      icon="i-lucide:square-code"
      :disabled="!editor.can().toggleCodeBlock()"
      @click="editor.chain().focus().toggleCodeBlock().run() && emit('done')"
      >代码块</ToolButton
    >
    <ToolButton layout="menu" label="分隔线" icon="i-lucide:minus" @click="insertLine"
      >分隔线</ToolButton
    >
    <ToolButton
      v-for="t in customTags"
      :key="t.tag"
      layout="menu"
      :label="t.label"
      icon="i-lucide:message-square-plus"
      @click="insertCustom(t.tag)"
      >{{ t.label }}</ToolButton
    >
    <div v-if="error" role="alert">
      {{ error }}<ToolButton label="关闭提示" icon="i-lucide:x" @click="error = ''" />
    </div>
  </div>
</template>
<style scoped>
.doc-quick {
  flex-direction: column;
  align-items: stretch;
  min-width: 162px;
}
.doc-grid-title {
  padding: 6px;
}
.doc-grid {
  display: grid;
  grid-template-columns: repeat(8, 24px);
  padding: 4px;
}
.doc-grid button {
  height: 24px;
  background: var(--doc-surface);
  border: 2px solid var(--doc-surface);
  box-shadow: inset 0 0 0 1px #bdc3cd;
  cursor: pointer;
  border-radius: 3px;
}
.doc-grid button.doc-lit {
  background: var(--doc-selected);
  box-shadow: inset 0 0 0 1px var(--doc-accent);
}
.doc-grid button:focus-visible {
  background: var(--doc-focus);
}
</style>
