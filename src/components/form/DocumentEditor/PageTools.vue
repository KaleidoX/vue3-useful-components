<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Editor } from '@tiptap/vue-3'
import { defaultMargins, margins, papers, presets, type Paper, type Margins } from './measure'
import CommandPanel from './CommandPanel.vue'
import ui from './controls.module.css'
defineProps<{ editor: Editor }>()
const paper = defineModel<Paper>('paper', { required: true })
const edges = defineModel<Margins>('edges', { required: true })
const draft = ref({ ...edges.value })
const labels = { top: '上', bottom: '下', left: '左', right: '右' }
const fits = computed(() => {
  const { width, height } = papers[paper.value]
  return (
    draft.value.left + draft.value.right < width - 1 &&
    draft.value.top + draft.value.bottom < height - 1
  )
})
function choose(key: Paper, close: () => void) {
  paper.value = key
  if (
    key !== 'full' &&
    (edges.value.left + edges.value.right >= papers[key].width - 1 ||
      edges.value.top + edges.value.bottom >= papers[key].height - 1)
  )
    edges.value = defaultMargins()
  close()
}
function apply(next: Margins, close: () => void) {
  edges.value = { ...next }
  close()
}
</script>
<template>
  <div class="doc-page-menu" role="group" aria-label="纸张外观">
    <CommandPanel layout="menu" :editor="editor" label="纸张大小" icon="i-lucide:file">
      <template #trigger>纸张大小</template>
      <template #default="{ close }">
        <button
          type="button"
          :class="[ui.button, ui.item, 'doc-paper']"
          v-for="(item, key) in papers"
          :key="key"
          :aria-pressed="paper === key"
          @click="choose(key, close)"
        >
          {{ item.name
          }}<small>{{ item.width ? item.width + ' × ' + item.height + ' cm' : '适应窗口' }}</small>
        </button>
      </template>
    </CommandPanel>
    <CommandPanel
      layout="menu"
      :editor="editor"
      label="页边距"
      icon="i-lucide:scan"
      :disabled="paper === 'full'"
      @open="draft = { ...edges }"
    >
      <template #trigger>页边距</template>
      <template #default="{ close }">
        <form class="doc-margins" @submit.prevent="fits && apply(draft, close)">
          <div class="doc-presets">
            <button
              v-for="p in presets"
              :key="p.name"
              type="button"
              :class="[ui.button, 'doc-preset']"
              :aria-pressed="
                edges.top === p.vertical &&
                edges.bottom === p.vertical &&
                edges.left === p.horizontal &&
                edges.right === p.horizontal
              "
              @click="apply(margins(p.vertical, p.horizontal), close)"
            >
              {{ p.name }}<small>上下 {{ p.vertical }} cm</small
              ><small>左右 {{ p.horizontal }} cm</small>
            </button>
          </div>
          <strong>自定义页边距</strong>
          <div class="doc-grid">
            <label v-for="(label, key) in labels" :key="key"
              >{{ label
              }}<input
                v-model.number="draft[key]"
                type="number"
                min="0"
                step="0.01"
                :class="ui.field"
                required
              />厘米</label
            >
          </div>
          <span v-if="!fits" role="alert">请为正文保留至少 1 厘米。</span>
          <div class="doc-buttons">
            <button type="button" :class="ui.button" @click="close">取消</button
            ><button type="submit" :class="[ui.button, ui.primary]" :disabled="!fits">确定</button>
          </div>
        </form>
      </template>
    </CommandPanel>
    <small>{{
      paper === 'full'
        ? '全宽 · 自适应留白'
        : paper + ' · ' + papers[paper].width + ' × ' + papers[paper].height + ' cm'
    }}</small>
  </div>
</template>
<style scoped>
.doc-page-menu {
  display: grid;
  gap: 4px;
  padding: 4px;
}
.doc-paper {
  justify-content: space-between;
  height: 42px;
}
small {
  font-size: 12px;
  color: var(--doc-muted);
}
.doc-margins {
  width: min(374px, 82cqi);
  max-width: 100%;
  padding: 7px;
  display: grid;
  gap: 12px;
}
.doc-presets,
.doc-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.doc-preset {
  display: flex;
  flex-direction: column;
  height: 72px;
}
label {
  display: grid;
  gap: 5px;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
}
.doc-buttons {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
@container doc-editor (min-width:540px) {
  .doc-presets {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>
