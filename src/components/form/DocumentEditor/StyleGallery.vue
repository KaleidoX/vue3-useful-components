<script setup lang="ts">
import { computed } from 'vue'
import type { Editor } from '@tiptap/vue-3'
import type { Template } from './protocol'
import { type styleOptions, applyStyle } from './selection'
import StyleChoice from './StyleChoice.vue'
import CommandPanel from './CommandPanel.vue'
import ui from './controls.module.css'
const props = defineProps<{ editor: Editor; options: ReturnType<typeof styleOptions> }>()
const emit = defineEmits<{ manage: [style?: Template] }>()
const current = computed(() => props.options.find((o) => o.active)?.s)
function choose(item: ReturnType<typeof styleOptions>[number], dismiss: () => void) {
  dismiss()
  applyStyle(props.editor, item)
}
function manage(dismiss: () => void, style?: Template) {
  dismiss()
  emit('manage', style)
}
</script>
<template>
  <CommandPanel :editor="editor" label="展开样式库">
    <template #trigger
      ><span class="doc-current" :title="current?.label">{{
        current?.label || (options.length ? '多种样式' : '样式库')
      }}</span></template
    >
    <template #default="{ dismiss }">
      <div class="doc-style-options">
        <StyleChoice
          v-for="item in options"
          :key="item.s.tag + item.s.id"
          :sample="item.s"
          :selected="item.active"
          @choose="choose(item, dismiss)"
          @edit="manage(dismiss, item.s)"
        />
      </div>
      <button type="button" :class="[ui.button, ui.item, 'doc-manage']" @click="manage(dismiss)">
        <i class="i-lucide:settings-2" :class="ui.icon" />样式管理
      </button>
    </template>
  </CommandPanel>
</template>
<style scoped>
.doc-current {
  width: 76px;
  overflow: hidden;
  text-overflow: ellipsis;
  text-align: left;
  font-weight: 500;
}
.doc-style-options {
  width: 200px;
  max-width: 100%;
}
.doc-manage {
  position: sticky;
  bottom: -5px;
  background: var(--doc-surface);
  border-top: 1px solid var(--doc-line);
  border-radius: 0;
  height: 38px;
}
@container doc-editor (max-width:600px) {
  .doc-current {
    width: 48px;
  }
}
</style>
