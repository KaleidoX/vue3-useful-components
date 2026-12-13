<script setup lang="ts">
import ui from './controls.module.css'
import type { Editor } from '@tiptap/vue-3'
import { computed, type CSSProperties } from 'vue'
import { applyTextAttribute } from './colors'
import ColorButton from './ColorButton.vue'
import { chineseFonts, latinFonts } from './protocol'
import FontSizeField from './FontSizeField.vue'
import { lineLabel, lineSpacings } from './formatting'
import { formatParagraph, paragraphs, setParagraphs } from './selection'
import AlignmentButtons from './AlignmentButtons.vue'
import CommandPanel from './CommandPanel.vue'
import ToolButton from './ToolButton.vue'
const props = defineProps<{
  editor: Editor
  base?: CSSProperties
  section: 'font' | 'paragraph' | 'all'
  ink?: boolean
}>()
const attributes = computed(() => props.editor.getAttributes('format'))
const font = computed(() => attributes.value.fontFamily || props.base?.fontFamily || '')
const size = computed(() => attributes.value.fontSize || props.base?.fontSize || '')
const fonts = computed(() =>
  Array.from(new Set([...chineseFonts, ...latinFonts, font.value].filter(Boolean)))
)
function select(event: Event) {
  return (event.target as HTMLInputElement).value
}
const emit = defineEmits<{ paragraph: [] }>()
const targets = computed(() => paragraphs(props.editor))
const current = computed(() => ({ ...props.base, ...targets.value[0]?.node.attrs.paragraphFormat }))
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
function settings(dismiss: () => void) {
  dismiss()
  emit('paragraph')
}
</script>
<template>
  <div :class="[ui.group, { 'doc-expanded-tools': section === 'all' }]">
    <template v-if="section === 'font' || section === 'all'">
      <select
        :class="ui.select"
        :disabled="!editor.can().toggleBold()"
        :value="font"
        aria-label="字体"
        class="doc-font"
        @change="applyTextAttribute(editor, 'fontFamily', select($event) || undefined)"
      >
        <option value="">默认字体</option>
        <option v-for="f in fonts" :key="f">
          {{ f }}
        </option>
      </select>
      <FontSizeField
        :value="size"
        :disabled="!editor.can().toggleBold()"
        @change="applyTextAttribute(editor, 'fontSize', $event)"
      /> </template
    ><template v-if="ink">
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
      /> </template
    ><template v-if="section !== 'font'"
      ><ToolButton
        label="清除行内格式"
        icon="i-lucide:remove-formatting"
        @click="editor.chain().focus().unsetAllMarks().run()"
      />
    </template>
    <template v-if="section === 'paragraph' || section === 'all'">
      <AlignmentButtons
        :value="current.textAlign"
        :disabled="!targets.length"
        @change="setParagraphs(editor, { textAlign: $event })"
      />
      <CommandPanel
        :editor="editor"
        label="行距和段落设置"
        icon="i-lucide:list-chevrons-up-down"
        :disabled="!targets.length"
      >
        <template #trigger v-if="section === 'all'">行距与段落</template>
        <template #default="{ dismiss }">
          <button
            type="button"
            v-for="n in lineSpacings"
            :key="n"
            :class="[ui.button, ui.item]"
            :aria-pressed="Number(current.lineHeight) === n"
            @click="setParagraphs(editor, { lineHeight: String(n) })"
          >
            {{ lineLabel(n) }}
          </button>
          <button type="button" :class="[ui.button, ui.item]" @click="settings(dismiss)">
            段落设置…
          </button>
        </template>
      </CommandPanel>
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
      <span :class="ui.divider" aria-hidden="true" /><ToolButton
        :disabled="inList ? !editor.can().sinkListItem('listItem') : !targets.length"
        label="增加缩进"
        icon="i-lucide:indent-increase"
        @click="indent(1)"
      />
      <ToolButton
        :disabled="
          inList
            ? !editor.can().liftListItem('listItem')
            : !targets.some((t) => indentOf(t.node) > 0)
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
      <ToolButton
        label="代码块"
        icon="i-lucide:square-code"
        :aria-pressed="editor.isActive('codeBlock')"
        @click="editor.chain().focus().toggleCodeBlock().run()"
      />
    </template>
  </div>
</template>
<style scoped>
.doc-font {
  width: 98px;
  text-overflow: ellipsis;
}

.doc-expanded-tools {
  width: 240px;
  flex-wrap: wrap;
  gap: 5px;
  padding: 5px;
}
</style>
