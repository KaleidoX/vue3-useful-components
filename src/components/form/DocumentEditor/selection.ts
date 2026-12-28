import type { ParagraphFormat } from './formatting'
import type { Transaction } from '@tiptap/pm/state'
import { documentTitleId } from './defaults'
import type { Editor } from '@tiptap/vue-3'
import type { Node, ResolvedPos } from '@tiptap/pm/model'
import { defaultStyleId, styleFor, tagOf, type Template } from './protocol'
import { zoneText } from './tableAppearance'
import { NodeSelection } from '@tiptap/pm/state'
export function selectionBlocks(editor: Editor) {
  const selection = editor.state.selection

  const items = []
  if (selection instanceof NodeSelection) items.push({ node: selection.node, pos: selection.from })
  const at = selection.$from
  for (let d = at.depth; d > 0; d--) items.push({ node: at.node(d), pos: at.before(d) })
  return items
}
type Target = { node: Node; pos: number }
function textTargets(editor: Editor) {
  const { selection, doc } = editor.state
  const targets = new Map<number, Target>()
  for (const { $from, $to } of selection.ranges) {
    doc.nodesBetween($from.pos, $to.pos, (node, pos) => {
      if (node.isTextblock) targets.set(pos, { node, pos })
      return !node.isTextblock
    })
  }
  return [...targets.values()]
}
export function paragraphs(e: Editor) {
  return textTargets(e).filter(({ node }) => ['paragraph', 'heading'].includes(node.type.name))
}
// Resolve the same per-property inheritance as the editor CSS for the settings panels.
export function bodyAt(at: ResolvedPos, body: Template, styles: Template[]): Template {
  const css = { ...body.css }
  let latinFont = body.latinFont
  let cell
  for (let d = 1; d <= at.depth; d++) {
    const node = at.node(d)
    if (node.type.name === 'tableHeader' || node.type.name === 'tableCell') {
      const table = at.node(d - 2)
      cell = zoneText(
        table.attrs,
        node.type.name === 'tableHeader' ? 'head' : 'body',
        styleFor(table, styles)?.tableText
      )
    }
    const container = styleFor(node, styles)
    if (container && !node.isTextblock) {
      if (container.css.fontFamily) css.fontFamily = container.css.fontFamily
      if (container.latinFont) latinFont = container.latinFont
    }
    if (node.type.name === 'listItem' || node.type.name === 'blockquote' || cell) {
      css.textIndent = '0em'
      css.paddingInlineStart = '0em'
      css.marginInlineStart = '0em'
      css.marginInlineEnd = '0em'
    }
    const spacing = container?.paragraphSpacing
    if (spacing?.marginTop != null) css.marginTop = spacing.marginTop
    if (spacing?.marginBottom != null) css.marginBottom = spacing.marginBottom
  }
  if (cell) {
    const { latinFont: latin, ...overrides } = cell
    latinFont = latin ?? latinFont
    Object.assign(css, overrides)
  }
  return { ...body, css, latinFont }
}
export function paragraphStyle(editor: Editor, target: Target, styles: Template[]) {
  const base = styleFor(target.node, styles)
  if (base?.tag !== 'p' || base.id !== 'body') return base
  return bodyAt(editor.state.doc.resolve(target.pos), base, styles)
}
export function formatParagraph(
  tr: Transaction,
  pos: number,
  patch: ParagraphFormat | null,
  reset = false
) {
  const current = reset ? {} : (tr.doc.nodeAt(pos)?.attrs.paragraphFormat ?? {})
  const next = patch ? { ...current, ...patch } : {}
  for (const key of Object.keys(next)) if (next[key] === undefined) delete next[key]
  tr.setNodeAttribute(pos, 'paragraphFormat', Object.keys(next).length ? next : null)
}
// At the caret clear the current paragraph. A partial selection only clears its own marks.
export function clearFormatting(editor: Editor) {
  const { state, view } = editor
  const { selection, tr } = state
  const marks = Object.values(state.schema.marks).filter((type) => type.name !== 'link')
  for (const { node, pos } of paragraphs(editor)) {
    const start = pos + 1
    const end = start + node.content.size
    for (const { $from, $to } of selection.ranges) {
      const from = selection.empty ? start : Math.max(start, $from.pos)
      const to = selection.empty ? end : Math.min(end, $to.pos)
      if (from > to) continue
      if (from === start && to === end && node.attrs.paragraphFormat) formatParagraph(tr, pos, null)
      if (from < to) for (const mark of marks) tr.removeMark(from, to, mark)
    }
  }
  if (selection.empty) for (const mark of marks) tr.removeStoredMark(mark)
  view.dispatch(tr)
  view.focus()
}
export function setParagraphs(e: Editor, patch: ParagraphFormat | null, reset = false) {
  const tr = e.state.tr
  for (const { pos } of paragraphs(e)) formatParagraph(tr, pos, patch, reset)
  if (tr.docChanged) e.view.dispatch(tr)
  e.view.focus()
}
function allows(editor: Editor, { node, pos }: Target, s: Template) {
  if (tagOf(node) === s.tag) return true
  if (!['heading', 'paragraph'].includes(node.type.name)) return false
  if (s.tag !== 'p' && !((s.id === 'title' || s.userDefined) && /^h[1-6]$/.test(s.tag)))
    return false
  const at = editor.state.doc.resolve(pos)
  return at.parent.canReplaceWith(
    at.index(),
    at.index() + 1,
    editor.schema.nodes[s.tag === 'p' ? 'paragraph' : 'heading']!
  )
}
export function styleOptions(editor: Editor, styles: Template[]) {
  const text = textTargets(editor)
  const containers = selectionBlocks(editor).filter(
    ({ node, pos }) => !node.isTextblock && pos + node.nodeSize >= editor.state.selection.to
  )
  return styles
    .flatMap((s) => {
      const container = containers.find(({ node }) => tagOf(node) === s.tag)
      const targets = container ? [container] : text
      if (!targets.length || !targets.every((t) => allows(editor, t, s))) return []
      const heading = /^h[1-6]$/.test(s.tag)
      const base = defaultStyleId(s.tag)
      const active = targets.every(
        ({ node }) => tagOf(node) === s.tag && (node.attrs['data-style'] ?? base) === s.id
      )
      const rank = container
        ? 10
        : s.tag === 'p' && s.id === 'body'
          ? 0
          : s.tag === 'p' && s.id === documentTitleId
            ? 1
            : heading && s.id === 'title'
              ? Number(s.tag[1]) + 1
              : 8
      return [{ s, targets, active, rank }]
    })
    .sort((a, b) => a.rank - b.rank)
}
export function applyStyle(
  e: Editor,
  { s, targets, active }: ReturnType<typeof styleOptions>[number]
) {
  const tr = e.state.tr
  for (const { node, pos } of targets) {
    if (tagOf(node) === s.tag) {
      if (node.isTextblock && active) continue
      const clear = !node.isTextblock && (active || s.id === defaultStyleId(s.tag))
      const id = clear ? null : s.id
      if (node.attrs['data-style'] !== id) tr.setNodeAttribute(pos, 'data-style', id)
    } else {
      const heading = s.tag !== 'p'
      tr.setNodeMarkup(pos, e.schema.nodes[heading ? 'heading' : 'paragraph'], {
        ...node.attrs,
        level: heading ? Number(s.tag[1]) : undefined,
        'data-style': s.id
      })
    }
  }
  if (tr.docChanged) e.view.dispatch(tr)
  e.view.focus()
}
