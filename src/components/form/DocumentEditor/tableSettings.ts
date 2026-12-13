import type { Editor } from '@tiptap/vue-3'
import { EditorState } from '@tiptap/pm/state'
import { closeHistory } from '@tiptap/pm/history'
import {
  addColumnAfter,
  addColumnBefore,
  addRowAfter,
  addRowBefore,
  selectedRect
} from '@tiptap/pm/tables'
export function applyCell(
  editor: Editor,
  name: 'data-fill' | 'data-align' | 'data-vertical',
  value?: string
) {
  const { state, view } = editor
  const rect = selectedRect(state)
  const tr = closeHistory(state.tr)
  for (const offset of rect.map.cellsInRect(rect)) {
    const pos = rect.tableStart + offset
    if (state.doc.nodeAt(pos)?.attrs[name] !== (value ?? null))
      tr.setNodeAttribute(pos, name, value ?? null)
  }
  if (tr.docChanged) view.dispatch(tr)
  view.focus()
}
export function tableTarget(e: Editor) {
  const { tableStart, table } = selectedRect(e.state)
  return { pos: tableStart - 1, table }
}
export function applyTable(
  e: Editor,
  target: ReturnType<typeof tableTarget>,
  attrs: Record<string, string | null>,
  equal: boolean
) {
  const { pos, table } = target
  if (e.state.doc.nodeAt(pos) !== table) return
  const tr = closeHistory(e.state.tr)
  for (const [name, value] of Object.entries(attrs))
    if (table.attrs[name] !== value) tr.setNodeAttribute(pos, name, value)
  if (equal)
    table.descendants((cell, offset) => {
      if (cell.attrs.colwidth) tr.setNodeAttribute(pos + 1 + offset, 'colwidth', null)
    })
  if (tr.docChanged) e.view.dispatch(tr)
  e.view.focus()
}
const insertCommands = { addColumnBefore, addColumnAfter, addRowBefore, addRowAfter }
export function insertBands(editor: Editor, key: keyof typeof insertCommands, count: number) {
  const { state, view } = editor
  const batch = closeHistory(state.tr)
  // Table commands map positions from the start of their own transaction.
  // Reusing a chain maps earlier column offsets twice and can split cell text.
  let current = EditorState.create({ doc: state.doc, selection: state.selection })
  for (let i = 0; i < count; i++) {
    const ok = insertCommands[key](current, (tr) => {
      current = current.apply(tr)
      for (const step of tr.steps) batch.step(step)
    })
    if (!ok) return
  }
  view.dispatch(batch)
  view.focus()
}
