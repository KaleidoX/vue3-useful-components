<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import type { Editor } from '@tiptap/vue-3'
import { tableTarget, applyTable } from './tableSettings'
import { bodyAt } from './selection'
import { fillModes, fillColors, fillAt, type Zone } from './tableAppearance'
import TableText from './TableText.vue'
import TableBorders from './TableBorders.vue'
import TablePreview from './TablePreview.vue'
import { styleFor, type Template } from './protocol'
import ColorButton from './ColorButton.vue'
import { readLength } from './measure'

import DocumentSettingsPanel from './DocumentSettingsPanel.vue'
import ui from './controls.module.css'
const props = defineProps<{ editor: Editor; body: Template; styles: Template[] }>()
const guides = defineModel<boolean>('guides', { required: true })
const showGuides = ref(guides.value)
const tabs = { table: '整表', head: '表头', body: '表中正文' }
const tab = ref<'table' | Zone>('table')
const emit = defineEmits<{ close: [] }>()
const target = tableTarget(props.editor)
const templateText = computed(() => styleFor(target.table, props.styles)?.tableText)
const tableBody = computed(() =>
  bodyAt(props.editor.state.doc.resolve(target.pos + 1), props.body, props.styles)
)
const patch = reactive<Record<string, string | null>>({})
const borders = ref<Record<string, string | null>>({})
const changes = computed(() => ({ ...patch, ...borders.value }))
const attrs = computed(() => ({ ...target.table.attrs, ...changes.value }))
function swatch(mode: keyof typeof fillModes, index: number) {
  const fill = fillAt(
    { ...attrs.value, 'data-theme': mode },
    index < 3,
    Math.floor(index / 3),
    index % 3
  )
  return fill === 'transparent' ? 'white' : fill
}
function setFill(value?: string) {
  patch['data-fill'] = value ?? null
  if (!value) patch['data-theme'] = null
  else if (attrs.value['data-theme'] === 'none') patch['data-theme'] = 'all'
}
function update(change: Record<string, string | null>) {
  Object.assign(patch, change)
}
const equal = ref(false)
const heightUnit = ref<'pt' | 'cm'>('cm')
const height = computed(() =>
  attrs.value['data-height']
    ? readLength(attrs.value['data-height'] + 'cm', heightUnit.value)
    : undefined
)
function setHeight(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.validity.valid)
    patch['data-height'] = input.value
      ? String(readLength(input.value + heightUnit.value, 'cm'))
      : null
}
function save() {
  guides.value = showGuides.value
  applyTable(props.editor, target, changes.value, equal.value)
  emit('close')
}
</script>
<template>
  <DocumentSettingsPanel
    title="表格设置"
    :section="tab"
    @confirm="save"
    @cancel="emit('close')"
    @close="emit('close')"
  >
    <template #preview>
      <TablePreview
        :template-text="templateText"
        :attrs="attrs"
        :body="tableBody"
        :guides="showGuides"
      />
    </template>
    <template #navigation>
      <div class="doc-tabs">
        <button
          type="button"
          v-for="(label, key) in tabs"
          :key="key"
          :class="ui.button"
          :aria-pressed="tab === key"
          @click="tab = key"
        >
          {{ label }}
        </button>
      </div>
    </template>
    <div v-show="tab === 'table'" class="doc-table-layout">
      <strong>表格填充</strong>
      <div class="doc-fill">
        <div class="doc-modes">
          <button
            v-for="(name, mode) in fillModes"
            :key="mode"
            type="button"
            :class="ui.button"
            :title="name"
            :aria-label="name"
            :aria-pressed="
              (attrs['data-theme'] || (attrs['data-fill'] ? 'header' : 'none')) === mode
            "
            @click="mode === 'none' ? setFill() : (patch['data-theme'] = mode)"
          >
            <span aria-hidden="true">
              <i v-for="n in 9" :key="n" :style="{ background: swatch(mode, n - 1) }" />
            </span>
          </button>
        </div>
        <ColorButton
          label="表格填充色"
          kind="fill"
          :presets="fillColors"
          :value="
            attrs['data-fill'] ||
            (attrs['data-theme'] && attrs['data-theme'] !== 'header' ? fillColors[0] : '#edf4f6')
          "
          @change="setFill"
        />
      </div>
      <strong>整表边框</strong>
      <TableBorders
        :attrs="target.table.attrs"
        v-model:guides="showGuides"
        @patch="borders = $event"
      />
      <strong>行列</strong>
      <div :class="ui.panelLabel">
        最小行高
        <div class="doc-height">
          <input
            aria-label="最小行高"
            type="number"
            :min="heightUnit === 'pt' ? 0.29 : 0.01"
            :max="heightUnit === 'pt' ? 2806 : 99"
            step="0.01"
            :class="ui.field"
            :value="height"
            placeholder="自动"
            @change="setHeight"
          /><select :class="ui.field" aria-label="行高单位" v-model="heightUnit">
            <option value="cm">厘米</option>
            <option value="pt">磅</option>
          </select>
        </div>
      </div>
      <label
        ><input :class="ui.nativeControl" type="checkbox" v-model="equal" /> 平均分布各列</label
      >
    </div>
    <TableText
      v-if="tab !== 'table'"
      :key="tab"
      :zone="tab"
      :template-text="templateText"
      :attrs="attrs"
      :body="tableBody"
      @patch="update"
    />
  </DocumentSettingsPanel>
</template>
<style scoped>
.doc-table-layout {
  display: grid;
  gap: 12px;
}
.doc-tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  padding: 3px;
  border-radius: 7px;
  background: #eaecef;
}
.doc-tabs button[aria-pressed='true'] {
  background: white;
  font-weight: 600;
  color: var(--doc-accent);
}
.doc-height {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 70px;
  gap: 5px;
}
.doc-fill {
  display: grid;
  gap: 8px;
  padding: 8px;
  background: white;
  border: 1px solid var(--doc-line);
  border-radius: 8px;
}
.doc-modes {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 3px;
}
.doc-modes button {
  height: 37px;
  padding: 3px;
}
.doc-modes span {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1px;
  border: 1px solid #8da8c2;
  width: 32px;
  background: #8da8c2;
}
.doc-modes span i {
  height: 6px;
}
</style>
