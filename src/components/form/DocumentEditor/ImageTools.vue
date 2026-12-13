<script setup lang="ts">
import { ref, watch } from 'vue'
import { closeHistory } from '@tiptap/pm/history'
import type { Editor } from '@tiptap/vue-3'
import type { Node } from '@tiptap/pm/model'
import { rotate, encodeCrop, type Crop } from './imageTransform'
import ToolButton from './ToolButton.vue'
import ImageCrop from './ImageCrop.vue'
import ui from './controls.module.css'
const props = defineProps<{ editor: Editor; pos: number; node: Node }>()
const cropping = ref(false)
watch(
  () => props.node,
  () => {
    cropping.value = false
  }
)
function apply(attrs: Record<string, string | null>) {
  const { editor, pos, node } = props
  if (editor.state.doc.nodeAt(pos) !== node) return
  const tr = closeHistory(editor.state.tr)
  for (const [name, value] of Object.entries(attrs))
    if (value !== node.attrs[name]) tr.setNodeAttribute(pos, name, value)
  if (tr.docChanged) editor.view.dispatch(tr)
  editor.view.focus()
}
function done(crop?: Crop) {
  cropping.value = false
  if (crop) apply({ 'data-crop': encodeCrop(crop) })
  else props.editor.view.focus()
}
</script>
<template>
  <ToolButton label="裁剪图片" icon="i-lucide:crop" @click="cropping = true">裁剪</ToolButton>
  <ToolButton label="顺时针旋转 90°" icon="i-lucide:rotate-cw" @click="apply(rotate(node.attrs))" />
  <ToolButton
    v-if="node.attrs['data-crop'] || node.attrs['data-rotate']"
    label="还原原图"
    icon="i-lucide:rotate-ccw"
    @click="apply({ 'data-crop': null, 'data-rotate': null })"
  />
  <select
    :class="ui.select"
    aria-label="图片宽度"
    :value="node.attrs.width"
    @change="apply({ width: ($event.target as HTMLSelectElement).value })"
  >
    <option v-for="size in new Set(['25%', '50%', '75%', '100%', node.attrs.width])" :key="size">
      {{ size }}
    </option>
  </select>
  <ImageCrop v-if="cropping" :node="node" @done="done" />
</template>
