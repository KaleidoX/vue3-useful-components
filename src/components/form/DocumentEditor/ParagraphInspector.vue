<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Editor } from '@tiptap/vue-3'
import { templateCSS, type Template } from './protocol'
import type { ParagraphFormat } from './formatting'
import { paragraphStyle, paragraphs, setParagraphs } from './selection'
import ParagraphFields from './ParagraphFields.vue'
import DocumentSettingsPanel from './DocumentSettingsPanel.vue'
import ui from './controls.module.css'
const props = defineProps<{ editor: Editor; styles: Template[] }>()
const emit = defineEmits<{ close: [] }>()
const targets = paragraphs(props.editor)
const first = targets[0]
const base = first && paragraphStyle(props.editor, first, props.styles)
const inherited = base ? templateCSS(base) : {}
const original = first?.node.attrs.paragraphFormat
const reset = ref(false)
const patch = ref<ParagraphFormat>({})
const value = computed(() => ({
  ...inherited,
  ...(reset.value ? {} : original),
  ...patch.value
}))
const preview = computed(() => ({
  ...value.value,
  marginTop: value.value.marginTop ?? inherited.marginTop,
  marginBottom: value.value.marginBottom ?? inherited.marginBottom
}))
function clear() {
  reset.value = true
  patch.value = {}
}
function save() {
  if (reset.value || Object.keys(patch.value).length)
    setParagraphs(props.editor, patch.value, reset.value)
  emit('close')
}
</script>
<template>
  <DocumentSettingsPanel
    title="段落设置"
    @close="emit('close')"
    @cancel="emit('close')"
    @confirm="save"
  >
    <template #preview
      ><div :class="ui.preview">
        <div :style="preview">{{ first?.node.textContent.slice(0, 45) || '段落格式预览' }}</div>
      </div></template
    >
    <small>{{
      targets.length === 1
        ? '应用于当前段落'
        : '以首段预览，只更改选中 ' + targets.length + ' 段中调整过的项目'
    }}</small>
    <ParagraphFields :value="value" @patch="Object.assign(patch, $event)" />
    <template #extra
      ><button type="button" :class="ui.button" @click="clear">恢复样式默认</button></template
    >
  </DocumentSettingsPanel>
</template>
