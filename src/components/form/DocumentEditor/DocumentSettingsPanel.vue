<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import ui from './controls.module.css'
import ToolButton from './ToolButton.vue'
const props = defineProps<{ title: string; back?: boolean; disabled?: boolean; section?: string }>()
defineEmits<{ close: []; cancel: []; confirm: [] }>()
const panel = ref<HTMLFormElement>()
const fields = ref<HTMLElement>()
watch(
  () => props.section,
  () => {
    if (fields.value) fields.value.scrollTop = 0
  },
  { flush: 'post' }
)
onMounted(() => panel.value?.focus({ preventScroll: true }))
</script>
<template>
  <form
    ref="panel"
    tabindex="-1"
    :aria-label="title"
    :class="[ui.sidePanel, 'doc-panel']"
    @submit.prevent="$emit('confirm')"
    @keydown.esc.prevent="$emit('cancel')"
  >
    <header>
      <ToolButton
        v-if="back"
        label="返回样式管理"
        icon="i-lucide:chevron-left"
        @click="$emit('cancel')"
      /><strong>{{ title }}</strong
      ><ToolButton
        :label="back ? '关闭样式管理' : '关闭' + title"
        icon="i-lucide:x"
        @click="$emit('close')"
      />
    </header>
    <div v-if="$slots.preview" class="doc-preview"><slot name="preview" /></div>
    <div v-if="$slots.navigation" class="doc-navigation"><slot name="navigation" /></div>
    <div ref="fields" class="doc-fields"><slot /></div>
    <footer>
      <button :class="[ui.button, ui.primary]" :disabled="disabled" type="submit">确认</button
      ><button :class="ui.button" type="button" @click="$emit('cancel')">取消</button
      ><slot name="extra" />
    </footer>
  </form>
</template>
<style scoped>
.doc-panel {
  display: flex;
  flex-direction: column;
  font-size: 13px;
  outline: none;
}
header,
footer {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  flex: none;
}
header {
  font-size: 15px;
}
header strong {
  margin-right: auto;
}
.doc-navigation {
  flex: none;
  padding: 0 16px 10px;
}
.doc-preview {
  padding: 0 16px 10px;
  max-height: 27%;
  overflow: auto;
}
.doc-fields {
  container: doc-fields / inline-size;
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 0 16px 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overscroll-behavior: contain;
}
:slotted(*) {
  flex: none;
}
footer {
  border-top: 1px solid var(--doc-line);
}
</style>
