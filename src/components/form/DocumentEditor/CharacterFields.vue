<script setup lang="ts">
import { computed, useId, type CSSProperties } from 'vue'
import FontPicker from './FontPicker.vue'
import EmphasisTools from './EmphasisTools.vue'
import ColorButton from './ColorButton.vue'
import ui from './controls.module.css'
const props = defineProps<{
  draft: CSSProperties
  latinFont?: string
  prefix: string
  highlight?: boolean
}>()
const emit = defineEmits<{ patch: [change: CSSProperties]; latin: [value?: string] }>()
const id = useId()
const bold = computed(
  () => Number(props.draft.fontWeight) >= 600 || props.draft.fontWeight === 'bold'
)
</script>
<template>
  <div :class="ui.panelLabel">
    <label :for="id + '-chinese'">中文字体</label>
    <FontPicker
      :input-id="id + '-chinese'"
      layout="field"
      kind="chinese"
      label="中文字体"
      :inherit="highlight"
      :value="draft.fontFamily"
      @change="emit('patch', { fontFamily: $event || undefined })"
    />
  </div>
  <div :class="ui.panelLabel">
    <label :for="id + '-latin'">西文字体</label>
    <FontPicker
      :input-id="id + '-latin'"
      layout="field"
      kind="latin"
      label="西文字体"
      :inherit="highlight"
      :value="latinFont"
      @change="emit('latin', $event || undefined)"
    />
  </div>
  <div :class="ui.panelLabel">
    <label :for="id + '-size'">字号</label>
    <FontPicker
      :input-id="id + '-size'"
      kind="size"
      layout="field"
      :label="prefix + '字号'"
      :value="draft.fontSize"
      @change="emit('patch', { fontSize: $event })"
    />
  </div>
  <div :class="ui.panelLabel">
    <div class="doc-style-ink" :class="[ui.panelControl, ui.group, ui.fieldFrame]">
      <EmphasisTools
        :prefix="prefix"
        :bold="bold"
        :italic="draft.fontStyle === 'italic'"
        :underline="draft.textDecoration === 'underline'"
        @bold="emit('patch', { fontWeight: bold ? 400 : 700 })"
        @italic="emit('patch', { fontStyle: draft.fontStyle === 'italic' ? 'normal' : 'italic' })"
        @underline="
          emit('patch', {
            textDecoration: draft.textDecoration === 'underline' ? 'none' : 'underline'
          })
        "
      />
      <span :class="ui.divider" class="doc-ink-divider" />
      <ColorButton
        v-if="highlight"
        kind="highlight"
        :label="prefix + '高亮'"
        :value="draft.backgroundColor"
        @change="emit('patch', { backgroundColor: $event })"
      /><ColorButton
        :label="prefix + '颜色'"
        :value="draft.color"
        @change="emit('patch', { color: $event })"
      />
    </div>
  </div>
</template>
<style scoped>
.doc-style-ink {
  padding: 1px 2px;
}
.doc-ink-divider {
  margin-inline: auto;
}
</style>
