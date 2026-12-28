<script setup lang="ts">
import { computed, ref, inject } from 'vue'
import { CellSelection, deleteCellSelection, selectedRect } from '@tiptap/pm/tables'
import type { Editor } from '@tiptap/vue-3'
import ColorButton from './ColorButton.vue'
import AlignmentMenu from './AlignmentMenu.vue'
import { zoneText, documentStyles } from './tableAppearance'
import { styleFor } from './protocol'
import { applyCell, insertBands } from './tableSettings'
import ToolButton from './ToolButton.vue'
import FloatingPanel from './FloatingPanel.vue'
import ui from './controls.module.css'
const props = defineProps<{ editor: Editor }>()

const menu = ref('')
const inserts = {
  addRowBefore: '上方插入',
  addRowAfter: '下方插入',
  addColumnBefore: '左侧插入',
  addColumnAfter: '右侧插入'
}
const amounts = ref({ addRowBefore: 1, addRowAfter: 1, addColumnBefore: 1, addColumnAfter: 1 })
function insert(key: keyof typeof inserts) {
  const n = amounts.value[key]
  if (!Number.isInteger(n) || n < 1 || n > 100) return
  insertBands(props.editor, key, n)
  menu.value = ''
}
const rect = computed(() => selectedRect(props.editor.state))
const selected = computed(() => {
  const r = rect.value
  return r.map.cellsInRect(r).map((offset) => r.table.nodeAt(offset)!)
})
const styles = inject(documentStyles)!
const defaults = computed(() => {
  const table = rect.value.table
  const template = styleFor(table, styles.value)?.tableText
  return {
    head: zoneText(table.attrs, 'head', template),
    body: zoneText(table.attrs, 'body', template)
  }
})
const defaultAlign = computed(
  () => styles.value.find((s) => s.tag === 'p' && s.id === 'body')?.css.textAlign
)
function common(key: 'data-align' | 'data-vertical') {
  const values = new Set(selected.value.map((n) => n.attrs[key]))
  const effective = new Set(
    selected.value.map((n) => {
      const zone = n.type.name === 'tableHeader' ? 'head' : 'body'
      return (
        n.attrs[key] ??
        defaults.value[zone][key === 'data-align' ? 'textAlign' : 'verticalAlign'] ??
        (key === 'data-align' ? defaultAlign?.value || 'left' : 'middle')
      )
    })
  )
  return {
    value: values.size === 1 ? selected.value[0]?.attrs[key] : undefined,
    mixed: values.size > 1 || effective.size > 1,
    effective: effective.size === 1 ? [...effective][0] : undefined
  }
}
const align = computed(() => common('data-align'))
const vertical = computed(() => common('data-vertical'))
const fill = computed(() => {
  const values = new Set(selected.value.map((n) => n.attrs['data-fill']))
  return values.size === 1 ? selected.value[0]?.attrs['data-fill'] : undefined
})
const rows = computed(() => rect.value.bottom - rect.value.top)
const cols = computed(() => rect.value.right - rect.value.left)
function clear() {
  const { state, view } = props.editor
  deleteCellSelection(state, view.dispatch)
  view.focus()
  menu.value = ''
}
function toggle(name: string) {
  if (name === 'insert')
    amounts.value = {
      addRowBefore: rows.value,
      addRowAfter: rows.value,
      addColumnBefore: cols.value,
      addColumnAfter: cols.value
    }
  menu.value = menu.value === name ? '' : name
}
function command(name: 'deleteRow' | 'deleteColumn' | 'deleteTable') {
  menu.value = ''
  props.editor.chain().focus()[name]().run()
}
</script>
<template>
  <div :class="ui.group">
    <ColorButton
      label="单元格填充"
      clear-label="恢复继承 · 填充色"
      kind="fill"
      :value="fill"
      @change="applyCell(editor, 'data-fill', $event)"
    />
    <AlignmentMenu
      label="单元格水平对齐"
      v-bind="align"
      inherit="恢复继承 · 水平"
      @change="applyCell(editor, 'data-align', $event)"
    />
    <AlignmentMenu
      label="单元格垂直对齐"
      vertical
      v-bind="vertical"
      inherit="恢复继承 · 垂直"
      @change="applyCell(editor, 'data-vertical', $event)"
    />
    <span :class="ui.divider" />
    <ToolButton
      v-if="editor.can().splitCell()"
      label="拆分所选单元格"
      icon="i-lucide:table-cells-split"
      @click="editor.chain().focus().splitCell().run()"
    />
    <ToolButton
      v-else-if="editor.can().mergeCells()"
      label="合并所选单元格"
      icon="i-lucide:table-cells-merge"
      @click="editor.chain().focus().mergeCells().run()"
    />

    <div>
      <ToolButton
        label="插入行列"
        icon="i-lucide:table-rows-split"
        :aria-expanded="menu === 'insert'"
        @click="toggle('insert')"
      />
      <FloatingPanel v-if="menu === 'insert'" @close="menu = ''">
        <div class="doc-insert-row" v-for="(label, key) in inserts" :key="key">
          <button
            type="button"
            :class="ui.button"
            @click="insert(key)"
            :disabled="!Number.isInteger(amounts[key]) || amounts[key] < 1 || amounts[key] > 100"
          >
            {{ label }}
          </button>
          <input
            type="number"
            min="1"
            max="100"
            :class="ui.field"
            :aria-label="label + '数量'"
            v-model.number="amounts[key]"
            @keydown.enter.stop.prevent="insert(key)"
          />
          {{ key.includes('Row') ? '行' : '列' }}
        </div>
      </FloatingPanel>
    </div>
    <div>
      <ToolButton
        label="删除行列"
        icon="i-lucide:table-2"
        variant="subtract"
        :aria-expanded="menu === 'delete'"
        @click="toggle('delete')"
      />
      <FloatingPanel v-if="menu === 'delete'" @close="menu = ''">
        <button
          v-if="editor.state.selection instanceof CellSelection"
          type="button"
          :class="[ui.button, ui.item]"
          @click="clear"
        >
          清空所选内容
        </button>
        <button
          type="button"
          v-if="rows < rect.map.height"
          :class="[ui.button, ui.item]"
          @click="command('deleteRow')"
        >
          删除 {{ rows }} 行
        </button>
        <button
          type="button"
          v-if="cols < rect.map.width"
          :class="[ui.button, ui.item]"
          @click="command('deleteColumn')"
        >
          删除 {{ cols }} 列
        </button>
        <button
          type="button"
          :class="[ui.button, ui.item, ui.danger]"
          @click="command('deleteTable')"
        >
          删除整个表格
        </button>
      </FloatingPanel>
    </div>
  </div>
</template>
<style scoped>
.doc-insert-row {
  display: grid;
  grid-template-columns: auto 72px 18px;
  align-items: center;
  gap: 8px;
  margin: 5px;
}
</style>
