<script setup lang="ts">
import { computed, type CSSProperties } from 'vue'
import type { Editor } from '@tiptap/vue-3'
import ToolButton from './ToolButton.vue'
import { clearFormatting } from './selection'
import EmphasisTools from './EmphasisTools.vue'
import ColorButton from './ColorButton.vue'
import { applyTextAttribute } from './colors'
import ui from './controls.module.css'
const props = defineProps<{
  editor: Editor
  prefix?: string
  base?: CSSProperties
  compact?: boolean
}>()
const attrs = computed(() => props.editor.getAttributes('format'))
const disabled = computed(() => !props.editor.can().toggleBold())
</script>
<template>
  <div :class="[ui.group, { 'doc-selection-tools': prefix }]">
    <EmphasisTools
      :prefix="prefix"
      :disabled="disabled"
      :bold="editor.isActive('bold')"
      :italic="editor.isActive('italic')"
      :underline="editor.isActive('underline')"
      @bold="editor.chain().focus().toggleBold().run()"
      @italic="editor.chain().focus().toggleItalic().run()"
      @underline="editor.chain().focus().toggleUnderline().run()"
    />
    <template v-if="!compact">
      <ColorButton
        :label="(prefix || '') + '高亮'"
        kind="highlight"
        :disabled="disabled"
        :value="attrs.backgroundColor || base?.backgroundColor"
        @change="applyTextAttribute(editor, 'backgroundColor', $event)"
      />
      <ColorButton
        :label="(prefix || '') + '字体颜色'"
        :disabled="disabled"
        :value="attrs.color || base?.color"
        @change="applyTextAttribute(editor, 'color', $event)"
      />
    </template>
    <ToolButton
      v-if="prefix"
      :label="prefix + '删除线'"
      icon="i-lucide:strikethrough"
      :aria-pressed="editor.isActive('strike')"
      @click="editor.chain().focus().toggleStrike().run()"
    />
    <ToolButton
      v-if="prefix"
      :label="prefix + '行内代码'"
      icon="i-lucide:code"
      :aria-pressed="editor.isActive('code')"
      @click="editor.chain().focus().toggleCode().run()"
    />
    <ToolButton
      v-if="prefix"
      :label="prefix + '上标'"
      icon="i-lucide:superscript"
      :aria-pressed="editor.isActive('sup')"
      @click="editor.chain().focus().toggleMark('sup').run()"
    />
    <ToolButton
      v-if="prefix"
      :label="prefix + '下标'"
      icon="i-lucide:subscript"
      :aria-pressed="editor.isActive('sub')"
      @click="editor.chain().focus().toggleMark('sub').run()"
    />
    <ToolButton
      :label="(prefix || '') + '清除格式'"
      icon="i-lucide:remove-formatting"
      @click="clearFormatting(editor)"
    />
  </div>
</template>
<style scoped>
.doc-selection-tools {
  flex-wrap: wrap;
  justify-content: center;
}
</style>
