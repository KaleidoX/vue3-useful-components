<script setup lang="ts">
import type { Attrs } from '@tiptap/pm/model'
import { cellTextCSS, tableVariables, zoneRules } from './tableAppearance'
import { borderCSS, uniformBorder, type Edge } from './borders'
import type { Template } from './protocol'
import { computed, useId } from 'vue'
const props = defineProps<{ body: Template; attrs: Attrs; guides: boolean; templateText?: Attrs }>()
const id = 'doc-preview-' + useId()
const border = computed(() => uniformBorder(props.attrs))
const rules = computed(() => {
  const el = document.createElement('span')
  Object.assign(el.style, cellTextCSS(props.body.css, props.body.latinFont))
  return (
    zoneRules('#' + id, props.templateText) +
    '#' +
    id +
    ' :is(th,td)>span{' +
    el.style.cssText +
    '}'
  )
})
const rows = [
  ['名称', '数量', '备注'],
  ['项目 A', '12', '上午'],
  ['项目 B', '26', '下午']
]
function edges(row: number, col: number) {
  const out: Edge[] = []
  if (!row) out.push('top')
  if (!col) out.push('left')
  if (row === 2) out.push('bottom')
  if (col === 2) out.push('right')
  return out
}
</script>
<template>
  <component :is="'style'">{{ rules }}</component>
  <div
    class="doc-sample doc-grid-surface"
    :style="{ '--grid-guide': guides ? '1px dashed #b1b8c4' : 'none' }"
  >
    <table
      class="doc-data-table"
      aria-label="表格样式预览"
      :id="id"
      :data-theme="attrs['data-theme']"
      :data-fill="attrs['data-fill']"
      :data-head-inherit="attrs['data-head-inherit']"
      :data-body-inherit="attrs['data-body-inherit']"
      :style="{ ...tableVariables(attrs), '--grid-border': border }"
    >
      <tbody>
        <tr v-for="(row, i) in rows" :key="i">
          <component
            :is="i ? 'td' : 'th'"
            v-for="(content, j) in row"
            :key="j"
            :class="{ 'doc-first-column': j === 0 && attrs['data-theme'] === 'first' }"
            :style="border ? undefined : borderCSS(attrs, edges(i, j))"
          >
            <span
              ><span>{{ content }}</span></span
            >
          </component>
        </tr>
      </tbody>
    </table>
  </div>
</template>
<style scoped src="./table.css"></style>
<style scoped>
.doc-sample {
  overflow: auto;
  background: white;
  padding: 6px;
  border: 1px solid var(--doc-line);
  border-radius: 7px;
  max-height: 128px;
}
table {
  border-collapse: collapse;
  table-layout: fixed;
  width: 100%;
  color: var(--doc-ink);
  font-size: 16px;
}
:is(th, td) {
  height: 32px;
  padding: 3px 5px;
}
:is(th, td)::before {
  content: '';
  position: absolute;
  inset: var(--grid-top, 0) var(--grid-right, 0) var(--grid-bottom, 0) var(--grid-left, 0);
  background: var(--grid-pattern, none);
  pointer-events: none;
}
span span {
  background-color: var(--cell-backgroundColor, transparent);
}
:is(th, td) > span {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
