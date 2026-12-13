import type { InjectionKey, ComputedRef } from 'vue'
import type { Editor } from '@tiptap/vue-3'
import { tagOf, type Template } from './protocol'
export const documentColors: InjectionKey<ComputedRef<string[]>> = Symbol('documentColors')
export function hex(color?: string) {
  if (!color) return
  const rgb = color.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/)
  if (rgb)
    return (
      '#' +
      rgb
        .slice(1)
        .map((n) => Number(n).toString(16).padStart(2, '0'))
        .join('')
    )
  if (/^#[0-9a-f]{6}$/i.test(color)) return color.toLowerCase()
  if (/^#[0-9a-f]{3}$/i.test(color)) return color.toLowerCase().replace(/[^#]/g, '$&$&')
}
export function usedColors(editor: Editor, styles: Template[]) {
  const colors = new Set<string>()
  editor.state.doc.descendants((node) => {
    const id = node.attrs['data-style']
    if (id) {
      const c = hex(styles.find((s) => s.id === id && s.tag === tagOf(node))?.css.color)
      if (c) colors.add(c)
    }
    for (const mark of node.marks) {
      const c = hex(mark.attrs.color)
      if (c) colors.add(c)
    }
  })
  return [...colors]
}
export function applyTextAttribute(
  editor: Editor,
  key: 'color' | 'backgroundColor' | 'fontFamily' | 'fontSize',
  value?: string
) {
  const { state, view } = editor
  const type = state.schema.marks.format!
  const tr = state.tr
  // Update each run independently so clearing a colour preserves mixed fonts and sizes.
  if (state.selection.empty) {
    const mark = type.isInSet(state.storedMarks ?? state.selection.$from.marks())
    const attrs = { ...mark?.attrs, [key]: value ?? null }
    tr.removeStoredMark(type)
    if (Object.values(attrs).some(Boolean)) tr.addStoredMark(type.create(attrs))
  } else
    for (const { $from, $to } of state.selection.ranges) {
      state.doc.nodesBetween($from.pos, $to.pos, (node, pos, parent) => {
        if (!node.isText || !parent?.type.allowsMarkType(type)) return
        const mark = type.isInSet(node.marks)
        const attrs = { ...mark?.attrs, [key]: value ?? null }
        const from = Math.max(pos, $from.pos),
          to = Math.min(pos + node.nodeSize, $to.pos)
        if (mark) tr.removeMark(from, to, type)
        if (Object.values(attrs).some(Boolean)) tr.addMark(from, to, type.create(attrs))
      })
    }
  view.dispatch(tr)
  view.focus()
}
export const themeColors = `ffffff 000000 e7e6e6 44546a 5b9bd5 ed7d31 a5a5a5 ffc000 4472c4 70ad47
f2f2f2 808080 d0cece d6dce5 deebf7 fbe5d6 ededed fff2cc dae3f3 e2f0d9
d9d9d9 595959 afabab adb9ca bdd7ee f8cbad dbdbdb ffe699 b4c7e7 c5e0b4
bfbfbf 404040 767171 8497b0 9dc3e6 f4b183 c9c9c9 ffd966 8faadc a9d18e
a6a6a6 262626 3b3838 333f50 2e75b6 c55a11 7c7c7c bf9000 2f5597 548235
7f7f7f 0d0d0d 181717 222a35 1f4e79 843c0b 535353 7f6000 203864 385723`
  .split(/\s/)
  .map((c) => '#' + c)
export const standardColors =
  'c00000 ff0000 ffc000 ffff00 92d050 00b050 00b0f0 0070c0 002060 7030a0'
    .split(' ')
    .map((c) => '#' + c)
export const highlights =
  'ffff00 00ff00 00ffff ff00ff 0000ff ff0000 000080 008080 008000 800080 800000 808000 808080 c0c0c0 000000'
    .split(' ')
    .map((c) => '#' + c)
