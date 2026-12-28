<script setup lang="ts">
import type { Attrs } from '@tiptap/pm/model'
import { cellTextCSS, cellVariables } from './tableAppearance'
import { borderCSS, type Edge } from './borders'
import type { Template } from './protocol'
defineProps<{ body: Template; attrs: Attrs; guides: boolean }>()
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
  <div class="doc-sample" :style="{ '--grid-guide': guides ? '1px dashed #b1b8c4' : 'none' }">
    <table aria-label="表格样式预览">
      <tbody>
        <tr v-for="(row, i) in rows" :key="i">
          <td
            v-for="(content, j) in row"
            :key="j"
            :style="{ ...cellVariables(attrs, {}, !i, i, j), ...borderCSS(attrs, edges(i, j)) }"
          >
            <span :style="cellTextCSS(body.css, body.latinFont)"
              ><span>{{ content }}</span></span
            >
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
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
td {
  position: relative;
  vertical-align: var(--cell-verticalAlign, middle);
  height: 32px;
  background: var(--cell-fill);
  padding: 3px 5px;
}
td::before {
  content: '';
  position: absolute;
  inset: var(--grid-top, 0) var(--grid-right, 0) var(--grid-bottom, 0) var(--grid-left, 0);
  background: var(--grid-pattern, none);
  pointer-events: none;
}
span span {
  background-color: var(--cell-backgroundColor, transparent);
}
td > span {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
