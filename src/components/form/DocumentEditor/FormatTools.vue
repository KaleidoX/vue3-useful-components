<script setup lang="ts">
import ui from './controls.module.css'
import type { Editor } from '@tiptap/vue-3'
import { computed, type CSSProperties } from 'vue'
import { applyTextAttribute } from './colors'
import ColorButton from './ColorButton.vue'
import { formatParagraph, paragraphs, setParagraphs } from './selection'
import AlignmentMenu from './AlignmentMenu.vue'
import ToolButton from './ToolButton.vue'
const props = defineProps<{
  editor: Editor
  base?: CSSProperties
  expanded?: boolean
  ink?: boolean
}>()
const attributes = computed(() => props.editor.getAttributes('format'))
const targets = computed(() => paragraphs(props.editor))
const inList = computed(() => props.editor.isActive('listItem'))
function indentOf(node: ReturnType<typeof paragraphs>[number]['node']) {
  const raw = node.attrs.paragraphFormat?.marginInlineStart ?? props.base?.marginInlineStart
  return typeof raw === 'string' && raw.endsWith('em') ? parseFloat(raw) : 0
}
function indent(by: number) {
  const e = props.editor
  if (inList.value) {
    const chain = e.chain().focus()
    if (by > 0) chain.sinkListItem('listItem').run()
    else chain.liftListItem('listItem').run()
    return
  }
  const tr = e.state.tr
  for (const { node, pos } of targets.value) {
    const n = indentOf(node)
    if (n || by > 0) formatParagraph(tr, pos, { marginInlineStart: Math.max(0, n + by) + 'em' })
  }
  if (tr.docChanged) e.view.dispatch(tr)
  e.view.focus()
}
</script>
<template>
  <div :class="[ui.group, { 'doc-expanded-tools': expanded }]">
    <template v-if="ink">
      <ColorButton
        label="高亮"
        kind="highlight"
        :disabled="!editor.can().toggleBold()"
        :value="attributes.backgroundColor || base?.backgroundColor"
        @change="applyTextAttribute(editor, 'backgroundColor', $event)"
      />
      <ColorButton
        label="字体颜色"
        :disabled="!editor.can().toggleBold()"
        :value="attributes.color || base?.color"
        @change="applyTextAttribute(editor, 'color', $event)"
      />
    </template>
    <AlignmentMenu
      v-if="targets.length"
      label="段落对齐"
      inherit="跟随样式"
      :value="targets[0]?.node.attrs.paragraphFormat?.textAlign"
      :effective="base?.textAlign"
      @change="setParagraphs(editor, { textAlign: $event as CSSProperties['textAlign'] })"
    />
    <ToolButton
      label="无序列表"
      icon="i-lucide:list"
      :aria-pressed="editor.isActive('bulletList')"
      @click="editor.chain().focus().toggleBulletList().run()"
    />
    <ToolButton
      label="有序列表"
      icon="i-lucide:list-ordered"
      :aria-pressed="editor.isActive('orderedList')"
      @click="editor.chain().focus().toggleOrderedList().run()"
    />
    <div class="doc-indent-start">
      <span :class="ui.divider" aria-hidden="true" /><ToolButton
        :disabled="inList ? !editor.can().sinkListItem('listItem') : !targets.length"
        label="增加缩进"
        icon="i-lucide:indent-increase"
        @click="indent(1)"
      />
    </div>
    <ToolButton
      :disabled="
        inList ? !editor.can().liftListItem('listItem') : !targets.some((t) => indentOf(t.node) > 0)
      "
      label="减少缩进"
      icon="i-lucide:indent-decrease"
      @click="indent(-1)"
    />
    <ToolButton
      label="引用"
      icon="i-lucide:quote"
      :aria-pressed="editor.isActive('blockquote')"
      @click="editor.chain().focus().toggleBlockquote().run()"
    />
  </div>
</template>
<style scoped>
.doc-expanded-tools {
  width: 252px;
  flex-wrap: wrap;
  gap: 5px;
  padding: 5px;
}
.doc-indent-start {
  display: flex;
  align-items: center;
  gap: inherit;
}
</style>
