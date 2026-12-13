<script setup lang="ts">
import { computed, type CSSProperties } from 'vue'
import { chineseFonts, latinFonts } from './protocol'
import FontSizeField from './FontSizeField.vue'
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
const bold = computed(
  () => Number(props.draft.fontWeight) >= 600 || props.draft.fontWeight === 'bold'
)
</script>
<template>
  <label
    >中文字体<select
      aria-label="中文字体"
      :value="draft.fontFamily || ''"
      :class="ui.field"
      @change="
        emit('patch', { fontFamily: ($event.target as HTMLSelectElement).value || undefined })
      "
    >
      <option value="">{{ highlight ? '继承正文' : '默认字体' }}</option>
      <option
        v-for="f in new Set([...chineseFonts, ...(draft.fontFamily ? [draft.fontFamily] : [])])"
        :key="f"
      >
        {{ f }}
      </option>
    </select></label
  >
  <label
    >西文字体<select
      aria-label="西文字体"
      :class="ui.field"
      :value="latinFont || ''"
      @change="emit('latin', ($event.target as HTMLSelectElement).value || undefined)"
    >
      <option value="">{{ highlight ? '继承正文' : '默认字体' }}</option>
      <option
        v-for="f in new Set([...latinFonts, ...(latinFont ? [latinFont] : [])])"
        :key="f"
        :style="{ fontFamily: f }"
      >
        {{ f }}
      </option>
    </select></label
  >
  <div class="doc-size-control">
    字号<FontSizeField
      :label="prefix + '字号'"
      :value="draft.fontSize"
      @change="emit('patch', { fontSize: $event })"
    />
  </div>
  <div class="doc-style-ink" :class="ui.group">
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
    <span :class="ui.divider" />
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
</template>
<style scoped>
.doc-style-ink {
  align-self: flex-end;
  padding: 2px 5px;
  border-radius: 6px;
  border: 1px solid var(--doc-line);
  background: var(--doc-surface);
  min-width: calc(100% - 76px);
  max-width: 100%;
  justify-content: space-around;
}
.doc-size-control,
label {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr);
  align-items: center;
}
.doc-size-control > div {
  border: 1px solid var(--doc-line);
  background: var(--doc-surface);
}
</style>
