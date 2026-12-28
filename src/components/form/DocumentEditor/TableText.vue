<script setup lang="ts">
import { computed, type CSSProperties } from 'vue'
import type { Attrs } from '@tiptap/pm/model'
import type { Template } from './protocol'
import CharacterFields from './CharacterFields.vue'
import ParagraphSpacing from './ParagraphSpacing.vue'
import AlignmentMenu from './AlignmentMenu.vue'
import { zoneText, zoneKey, textFields, type Zone, type TextField } from './tableAppearance'
import { lineLabel, lineSpacings } from './formatting'
import ui from './controls.module.css'
const props = defineProps<{ zone: Zone; attrs: Attrs; body: Template }>()
const emit = defineEmits<{ patch: [values: Record<string, string | null>] }>()
const label = computed(() => (props.zone === 'head' ? '表头' : '表中正文'))
const own = computed(() => zoneText(props.attrs, props.zone))
const draft = computed(() => ({ ...props.body.css, ...own.value }))
function patch(change: CSSProperties & { latinFont?: string }) {
  const update: Record<string, string | null> = {}
  for (const key of Object.keys(change) as TextField[]) {
    const value = change[key]
    update[zoneKey(props.zone, key)] = value ? String(value) : null
  }
  emit('patch', update)
}
function reset() {
  emit('patch', Object.fromEntries(textFields.map((k) => [zoneKey(props.zone, k), null])))
}
</script>
<template>
  <small>{{ label }}的段前、段后留空时继承表格样式，表格未设置时跟随正文。</small>
  <CharacterFields
    :draft="draft"
    :prefix="label"
    :latin-font="own.latinFont || body.latinFont"
    highlight
    @patch="patch"
    @latin="patch({ latinFont: $event })"
  />
  <label :class="ui.panelLabel"
    >行距<select
      :class="ui.field"
      :aria-label="label + '行距'"
      :value="own.lineHeight || ''"
      @change="patch({ lineHeight: ($event.target as HTMLSelectElement).value })"
    >
      <option value="">继承正文</option>
      <option v-for="n in lineSpacings" :key="n" :value="n">{{ lineLabel(n) }}</option>
    </select></label
  >
  <ParagraphSpacing :value="own" :prefix="label" :inherited="body.css" @patch="patch" />
  <div class="doc-align">
    <AlignmentMenu
      :label="label + '水平对齐'"
      :value="own.textAlign"
      :effective="body.css.textAlign"
      inherit="继承正文"
      @change="patch({ textAlign: $event as CSSProperties['textAlign'] })"
      ><template #default="{ nameOf }">{{ nameOf }}</template></AlignmentMenu
    >
    <AlignmentMenu
      vertical
      :label="label + '垂直对齐'"
      :value="String(own.verticalAlign || '')"
      inherit="恢复默认"
      @change="patch({ verticalAlign: $event })"
      ><template #default="{ nameOf }">{{ nameOf }}</template></AlignmentMenu
    >
  </div>
  <button type="button" :class="ui.button" @click="reset">恢复继承正文</button>
</template>
<style scoped>
small {
  color: var(--doc-muted);
}
.doc-align {
  display: flex;
  justify-content: space-around;
  background: white;
  padding: 3px;
  border: 1px solid var(--doc-line);
  border-radius: 6px;
}
</style>
