import { TableView } from '@tiptap/extension-table'
import type { Node } from '@tiptap/pm/model'
import type { EditorView } from '@tiptap/pm/view'
import { TableMap } from '@tiptap/pm/tables'
import { tableVariables } from './tableAppearance'
import { baseLine, uniformBorder } from './borders'
import { closeHistory } from '@tiptap/pm/history'

// Keep colwidth in unzoomed CSS pixels for the protocol, but lay out the table by ratio.
export class FullWidthTable extends TableView {
  private cancel?: () => void
  constructor(
    node: Node,
    min: number,
    private view: EditorView,
    attrs: Record<string, string> = {}
  ) {
    super(node, min, view, attrs)
    this.table.classList.add('doc-data-table')
    for (const [key, value] of Object.entries(tableVariables(node.attrs)))
      this.table.style.setProperty(key, value)
    const border = uniformBorder(node.attrs)
    if (border && border !== baseLine({})) this.table.style.setProperty('--grid-border', border)
    this.layout()
    this.table.onpointermove = (event) => {
      if (!this.cancel) this.table.classList.toggle('resize-cursor', !!this.divider(event))
    }
    this.table.onpointerdown = (event) => this.drag(event)
  }
  update(node: Node) {
    if (!super.update(node)) return false
    this.layout()
    return true
  }
  private get columns() {
    return Array.from(this.colgroup.querySelectorAll('col'))
  }
  private layout() {
    const sizes: number[] = []
    this.node.firstChild?.forEach((cell) => {
      for (let i = 0; i < cell.attrs.colspan; i++) sizes.push(cell.attrs.colwidth?.[i] || 0)
    })
    const sum = sizes.reduce((a, b) => a + b, 0)
    const mean = sum ? sum / sizes.filter(Boolean).length : 1
    this.table.style.width = '100%'
    this.table.style.minWidth = sizes.length * this.cellMinWidth + 'px'
    this.widths(sizes.map((s) => s || mean))
  }
  private widths(sizes: number[]) {
    const total = sizes.reduce((a, b) => a + b, 0)
    this.columns.forEach((c, i) => {
      c.style.width = (100 * sizes[i]!) / total + '%'
    })
  }
  private divider(event: PointerEvent) {
    if (!this.view.editable) return
    const cell = (event.target as Element).closest('td,th')
    if (!cell) return
    const { left, right } = cell.getBoundingClientRect()
    const x =
      Math.abs(left - event.clientX) < 5 ? left : Math.abs(right - event.clientX) < 5 ? right : null
    if (x === null) return
    const i = this.columns.findIndex((c) => Math.abs(c.getBoundingClientRect().left - x) < 3)
    return i > 0 ? i : undefined
  }
  private drag(event: PointerEvent) {
    const i = this.divider(event)
    if (!i || event.button !== 0 || this.cancel) return
    const { view, table, node } = this
    const pos = view.posAtDOM(this.contentDOM, 0) - 1
    if (view.state.doc.nodeAt(pos) !== node) return
    event.preventDefault()
    const scale = table.getBoundingClientRect().width / table.offsetWidth
    const sizes = this.columns.map((c) => Math.round(c.getBoundingClientRect().width / scale))
    const a = sizes[i - 1]!,
      b = sizes[i]!
    const min = Math.min(a, b, this.cellMinWidth)
    const move = (e: PointerEvent) => {
      const dx = Math.max(
        min - a,
        Math.min(b - min, Math.round((e.clientX - event.clientX) / scale))
      )
      sizes[i - 1] = a + dx
      sizes[i] = b - dx
      this.widths(sizes)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') this.cancel?.()
    }
    const stop = () => {
      window.removeEventListener('keydown', escape)
      table.removeEventListener('pointermove', move)
      table.onpointerup = table.onlostpointercapture = table.onpointercancel = null
      if (table.hasPointerCapture(event.pointerId)) table.releasePointerCapture(event.pointerId)
      this.cancel = undefined
      table.classList.remove('resize-cursor')
    }
    this.cancel = () => {
      stop()
      this.layout()
    }
    table.onlostpointercapture = table.onpointercancel = this.cancel
    window.addEventListener('keydown', escape)
    table.setPointerCapture(event.pointerId)
    table.addEventListener('pointermove', move)
    table.onpointerup = (e) => {
      move(e)
      stop()
      if (sizes[i - 1] === a || view.state.doc.nodeAt(pos) !== node) {
        this.layout()
        return
      }
      const map = TableMap.get(node)
      const tr = closeHistory(view.state.tr)
      for (const offset of new Set(map.map)) {
        const { left, right } = map.findCell(offset)
        tr.setNodeAttribute(pos + 1 + offset, 'colwidth', sizes.slice(left, right))
      }
      view.dispatch(tr)
    }
  }
  destroy() {
    this.cancel?.()
  }
}
