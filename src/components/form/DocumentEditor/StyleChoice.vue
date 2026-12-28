<script setup lang="ts">
import { templateCSS, type Template } from './protocol'
import { readLength } from './measure'
import ui from './controls.module.css'
defineProps<{ sample: Template; selected?: boolean; card?: boolean; disabled?: boolean }>()
function typeName(tag: string) {
  if (/^h[1-6]$/.test(tag)) return '标题 ' + tag[1]
  return (
    (
      {
        p: '段落',
        pre: '代码',
        img: '图片',
        table: '表格',
        blockquote: '引用',
        ul: '列表',
        ol: '列表'
      } as Record<string, string>
    )[tag] ?? '自定义块'
  )
}
defineEmits<{ choose: []; edit: [] }>()
function preview(sample: Template) {
  const css = templateCSS(sample)
  const { fontFamily, fontStyle, color, fontWeight, fontSize, textDecoration } = css
  return {
    fontFamily,
    fontStyle,
    color,
    fontWeight,
    textDecoration,
    fontSize: Math.max(12, Math.min(21, (readLength(fontSize, 'px') ?? 16) * 0.55 + 5)) + 'px'
  }
}
</script>
<template>
  <div class="doc-choice" :class="{ 'doc-card': card }">
    <button
      type="button"
      :class="[ui.button, 'doc-sample']"
      :title="sample.label"
      :aria-pressed="selected"
      :disabled="disabled"
      @click="$emit('choose')"
    >
      <i :class="[ui.icon, { 'i-lucide:check': selected }]" /><span :style="preview(sample)">{{
        sample.label
      }}</span>
      <small v-if="card">{{ typeName(sample.tag) }}</small>
    </button>
    <button
      type="button"
      :class="[ui.button, 'doc-edit']"
      :aria-label="'修改' + sample.label"
      :title="'修改' + sample.label + '样式'"
      data-secondary
      @click="$emit('edit')"
    >
      <i class="i-lucide:pencil" :class="ui.icon" />
    </button>
  </div>
</template>
<style scoped>
.doc-choice {
  display: flex;
  align-items: center;
  border-radius: 5px;
  position: relative;
}
.doc-choice:hover {
  background: var(--doc-hover);
}
.doc-card {
  background: white;
  border: 1px solid var(--doc-line);
  margin-bottom: 7px;
}
.doc-sample {
  flex: 1;
  justify-content: flex-start;
  gap: 8px;
  height: 42px;
  padding-right: 34px;
  min-width: 0;
}
.doc-card .doc-sample {
  height: 46px;
}
.doc-sample span {
  overflow: hidden;
  text-overflow: ellipsis;
}
.doc-sample small {
  margin-left: auto;
  color: var(--doc-muted);
}
.doc-edit {
  position: absolute;
  right: 4px;
  opacity: 0.7;
  color: var(--doc-muted);
}
.doc-choice:hover .doc-edit,
.doc-choice:focus-within .doc-edit {
  opacity: 1;
}
@media (hover: none) {
  .doc-edit {
    opacity: 1;
  }
}
</style>
