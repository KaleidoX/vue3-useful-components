<script setup lang="ts">
import ui from './controls.module.css'
import { computed } from 'vue'
import { useElementSize } from '@vueuse/core'
import { readLength } from './measure'
import type { Editor } from '@tiptap/vue-3'
import { languages, languageOf } from './syntax'
import { paragraphs, selectionBlocks } from './selection'
import ImageTools from './ImageTools.vue'
import { CellSelection } from '@tiptap/pm/tables'
import CellTools from './CellTools.vue'
import CommandPanel from './CommandPanel.vue'
import TextEntry from './TextEntry.vue'
import ToolButton from './ToolButton.vue'
defineEmits<{ settings: [panel: 'paragraph' | 'table'] }>()
const props = defineProps<{ editor: Editor; table: boolean; small: boolean }>()
const media = computed(() =>
  selectionBlocks(props.editor).find((t) => ['table', 'image'].includes(t.node.type.name))
)
const measured = computed(() => {
  const item = media.value
  if (item?.node.type.name !== 'image') return
  const el = props.editor.view.nodeDOM(item.pos)
  return el instanceof HTMLElement ? el : undefined
})
const { width } = useElementSize(measured, undefined, { box: 'border-box' })
function attribute(pos: number, key: string, value: string | null) {
  const e = props.editor
  e.view.dispatch(e.state.tr.setNodeAttribute(pos, key, value))
  e.view.focus()
}
function setCaption(value: string) {
  if (!media.value) return false
  attribute(media.value.pos, 'data-caption', value || null)
  return true
}
</script>
<template>
  <div :class="ui.group">
    <template v-if="table && !(editor.state.selection instanceof CellSelection)">
      <CommandPanel
        v-if="small"
        label="单元格操作"
        icon="i-lucide:table-cells-merge"
        :editor="editor"
        ><CellTools :editor="editor"
      /></CommandPanel>
      <CellTools v-else :editor="editor" />
    </template>
    <ToolButton
      v-if="table"
      label="段落设置"
      icon="i-lucide:pilcrow"
      :disabled="!paragraphs(editor).length"
      @click="$emit('settings', 'paragraph')"
    />
    <ToolButton
      v-if="table"
      label="表格设置"
      icon="i-lucide:table-properties"
      @click="$emit('settings', 'table')"
      ><span class="doc-label">表格设置</span></ToolButton
    >
    <CommandPanel
      v-if="media && !editor.isActive('codeBlock')"
      :editor="editor"
      label="题注"
      icon="i-lucide:captions"
      ><template #trigger><span class="doc-label">题注</span></template
      ><template #default="{ close }"
        ><TextEntry
          label="题注内容"
          :value="media.node.attrs['data-caption']"
          :apply="setCaption"
          @close="close" /></template
    ></CommandPanel>
    <div
      v-if="editor.isActive('codeBlock') || media?.node.type.name === 'image'"
      :class="ui.group"
      role="group"
      aria-label="对象属性"
    >
      <template v-if="editor.isActive('codeBlock')"
        ><ToolButton
          label="转为正文"
          icon="i-lucide:pilcrow"
          @click="editor.chain().focus().setParagraph().run()"
          >转为正文</ToolButton
        >
        <select
          :class="ui.select"
          aria-label="代码语言"
          :value="languageOf(editor.getAttributes('codeBlock').language) || ''"
          @change="
            editor
              .chain()
              .focus()
              .updateAttributes('codeBlock', {
                language: ($event.target as HTMLSelectElement).value || null
              })
              .run()
          "
        >
          <option value="">纯文本</option>
          <option v-for="lang in languages" :key="lang">{{ lang }}</option>
        </select>
      </template>
      <ImageTools
        v-if="media?.node.type.name === 'image'"
        :editor="editor"
        :pos="media.pos"
        :node="media.node"
      />
    </div>
    <small v-if="media?.node.type.name === 'image' && width" class="doc-measure"
      >图片宽度 {{ readLength(width + 'px', 'cm') }} cm</small
    >
  </div>
</template>
<style scoped>
.doc-measure {
  margin-inline: 6px;
  white-space: nowrap;
  color: var(--doc-muted);
  font-variant-numeric: tabular-nums;
}
@container doc-editor (max-width:800px) {
  .doc-label {
    display: none;
  }
}
@container doc-editor (max-width:680px) {
  .doc-measure {
    display: none;
  }
}
</style>
