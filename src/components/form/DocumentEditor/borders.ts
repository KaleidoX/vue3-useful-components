import { TableMap } from '@tiptap/pm/tables'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import type { Node, Attrs } from '@tiptap/pm/model'
import { lineImage, patterned, plainLine } from './lineStyles'
import { cellVariables } from './tableAppearance'
export const edges = ['top', 'bottom', 'left', 'right'] as const
export const borderScopes = {
  none: '无框线',
  all: '所有框线',
  outer: '外侧框线',
  inner: '内部框线',
  top: '上框线',
  bottom: '下框线',
  left: '左框线',
  right: '右框线'
} as const
export type Scope = keyof typeof borderScopes
export type Edge = (typeof edges)[number]
export function includesEdge(scope: Scope, edge: Edge | 'inner') {
  return scope === 'all' || scope === edge || (scope === 'outer' && edge !== 'inner')
}
export function baseLine(attrs: Attrs): string {
  return (
    (attrs['data-weight'] || '0.75') +
    'pt ' +
    (attrs['data-stroke'] || 'solid') +
    ' ' +
    (attrs['data-line'] || '#bbc7d3')
  )
}
export function borderFor(attrs: Attrs, edge: Edge | 'inner') {
  const override = attrs['data-border-' + edge]
  if (override) return override as string
  return includesEdge(attrs['data-borders'] || 'all', edge) ? baseLine(attrs) : 'none'
}
export function scopeLine(attrs: Attrs, scope: Scope) {
  const lines = new Set(
    [...edges, 'inner' as const]
      .filter((edge) => includesEdge(scope, edge))
      .map((edge) => borderFor(attrs, edge))
  )
  return lines.size === 1 ? [...lines][0] : undefined
}
export function initialScope(attrs: Attrs): Scope {
  const all = scopeLine(attrs, 'all')
  if (all) return all === 'none' ? 'none' : 'all'
  const outer = scopeLine(attrs, 'outer')
  if (outer) return outer === 'none' ? 'inner' : 'outer'
  return (
    edges.find((side) => attrs['data-border-' + side] && borderFor(attrs, side) !== 'none') ??
    edges.find((side) => borderFor(attrs, side) !== 'none')!
  )
}
export function setBorders(scope: Scope, line: string) {
  const patch: Record<string, string | null> = {}
  if (scope === 'all' || scope === 'none') {
    const [weight, style, color] = line.split(' ')
    patch['data-borders'] = scope
    patch['data-weight'] = weight!.slice(0, -2)
    patch['data-stroke'] = style!
    patch['data-line'] = color!
    for (const edge of [...edges, 'inner']) patch['data-border-' + edge] = null
  } else
    for (const edge of [...edges, 'inner'] as const)
      if (includesEdge(scope, edge)) patch['data-border-' + edge] = line
  return patch
}
export function borderCSS(attrs: Attrs, perimeter: Edge[]) {
  const vars: Record<string, string> = {}
  const layers: string[] = []
  for (const side of edges) {
    const line = borderFor(attrs, perimeter.includes(side) ? side : 'inner')
    const [weight, stroke, color] = line.split(' ')
    const key = 'border-' + side
    if (line === 'none') {
      vars[key] = 'var(--grid-guide, none)'
      continue
    }
    if (!patterned(stroke!)) {
      vars[key] = plainLine(stroke!, weight!, color!)
      continue
    }
    const vertical = side === 'left' || side === 'right'
    const w = weight!.slice(0, -2)
    const image = lineImage(stroke!, w, color!, vertical)
    const size = Math.max(1, (Number(w) * 96) / 72)
    vars[key] = size + 'px solid transparent'
    vars['--grid-' + side] = -size / 2 + 'px'
    layers.push(
      image +
        ' ' +
        side +
        ' / ' +
        (vertical ? size + 'px 100%' : '100% ' + size + 'px') +
        ' no-repeat'
    )
  }
  if (layers.length) vars['--grid-pattern'] = layers.join(',')
  return vars
}
const cache = new WeakMap<Node, DecorationSet>()
export function tableDecorations({ doc }: { doc: Node }) {
  const cached = cache.get(doc)
  if (cached) return cached
  const decorations: Decoration[] = []
  doc.descendants((table, pos) => {
    if (table.type.name !== 'table') return
    const map = TableMap.get(table)
    const outside = { left: 0, top: 0, right: map.width, bottom: map.height }
    // Walk the grid once. Rowspans and colspans repeat the same offset.
    const seen = new Set<number>()
    for (const [i, offset] of map.map.entries()) {
      if (seen.has(offset)) continue
      seen.add(offset)
      const cell = table.nodeAt(offset)!
      const left = i % map.width,
        top = Math.floor(i / map.width)
      const rect = { left, top, right: left + cell.attrs.colspan, bottom: top + cell.attrs.rowspan }
      const vars = cellVariables(
        table.attrs,
        cell.attrs,
        cell.type.name === 'tableHeader',
        rect.top,
        rect.left
      )
      const lines = borderCSS(
        table.attrs,
        edges.filter((s) => rect[s] === outside[s])
      )
      const attrs: Record<string, string> = {
        style: Object.entries({ ...vars, ...lines })
          .map(([k, v]) => k + ':' + v)
          .join(';')
      }
      if (lines['--grid-pattern']) attrs['data-pattern'] = ''
      const at = pos + 1 + offset
      decorations.push(Decoration.node(at, at + cell.nodeSize, attrs))
      // Highlight only glyph runs, not the paragraph box or the cell padding.
      if (vars['--cell-backgroundColor'])
        cell.descendants((child, relative, parent) => {
          if (!child.isText || parent?.type.name !== 'paragraph') return
          if (parent.attrs['data-style'] && parent.attrs['data-style'] !== 'body') return
          if (child.marks.some((mark) => mark.attrs.backgroundColor)) return
          const from = at + relative + 1
          decorations.push(
            Decoration.inline(from, from + child.nodeSize, { class: 'doc-table-highlight' })
          )
        })
    }
    return false
  })
  const result = DecorationSet.create(doc, decorations)
  cache.set(doc, result)
  return result
}
