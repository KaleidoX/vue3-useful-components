<script setup lang="ts">
import { ref, computed } from 'vue'
import type { Editor } from '@tiptap/vue-3'
import type { Template } from './protocol'
import { tagOf } from './protocol'
import { styleOptions, applyStyle, paragraphs } from './selection'
import StyleChoice from './StyleChoice.vue'
import ToolButton from './ToolButton.vue'
import ui from './controls.module.css'
const props = defineProps<{ editor: Editor; styles: Template[] }>()
const emit = defineEmits<{ edit: [style: Template]; close: [] }>()
const query = ref('')
const showAll = ref(true)
const options = computed(() => styleOptions(props.editor, props.styles))
const current = computed(() => paragraphs(props.editor)[0]?.node)
const choices = computed(() =>
  props.styles
    .map((sample) => ({ sample, item: options.value.find((o) => o.s === sample) }))
    .filter(
      ({ sample, item }) => (showAll.value || item) && sample.label.includes(query.value.trim())
    )
    .sort((a, b) => (a.item?.rank ?? 20) - (b.item?.rank ?? 20))
)
function create() {
  const node = current.value
  if (!node) return
  const e = props.editor
  const tag = tagOf(node)
  const base = props.styles.find(
    (s) => s.tag === tag && s.id === (node.attrs['data-style'] ?? (tag === 'p' ? 'body' : 'title'))
  )
  const css = { ...base?.css, ...node.attrs.paragraphFormat }
  for (const [key, value] of Object.entries(e.getAttributes('format'))) if (value) css[key] = value
  if (e.isActive('bold')) css.fontWeight = 700
  if (e.isActive('italic')) css.fontStyle = 'italic'
  if (e.isActive('underline')) css.textDecoration = 'underline'
  emit('edit', {
    tag,
    id: 'style-' + crypto.randomUUID(),
    label: '',
    css,
    latinFont: e.getAttributes('format').fontFamily ? undefined : base?.latinFont,
    userDefined: true
  })
}
</script>
<template>
  <section
    :class="[ui.sidePanel, 'doc-manager']"
    aria-label="样式管理"
    @keydown.esc="emit('close')"
  >
    <header>
      <strong>样式管理</strong
      ><ToolButton label="关闭样式管理" icon="i-lucide:x" @click="emit('close')" />
    </header>
    <input
      type="search"
      :class="ui.field"
      aria-label="搜索样式"
      placeholder="搜索样式"
      v-model="query"
    />
    <div :class="ui.group">
      <button type="button" :class="ui.button" :aria-pressed="showAll" @click="showAll = true">
        全部样式</button
      ><button type="button" :class="ui.button" :aria-pressed="!showAll" @click="showAll = false">
        当前可用
      </button>
    </div>
    <div class="doc-choices">
      <StyleChoice
        v-for="{ sample, item } in choices"
        :key="sample.tag + sample.id"
        card
        :sample="sample"
        :selected="item?.active"
        :disabled="!item"
        @choose="item && applyStyle(editor, item)"
        @edit="emit('edit', sample)"
      />
      <small v-if="!choices.length">没有匹配的样式</small>
    </div>
    <button type="button" :disabled="!current" :class="ui.button" @click="create">
      <i class="i-lucide:plus" :class="ui.icon" />根据当前段落新建样式
    </button>
  </section>
</template>
<style scoped>
.doc-manager {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 14px;
  font-size: 13px;
}
header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 15px;
}
.doc-choices {
  overflow: auto;
  min-height: 0;
  flex: 1;
  overscroll-behavior: contain;
}
</style>
