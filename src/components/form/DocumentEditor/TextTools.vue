<script setup lang="ts">
import { computed, type CSSProperties } from 'vue'
import type { Editor } from '@tiptap/vue-3'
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
  <div :class="ui.group">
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
  </div>
</template>
