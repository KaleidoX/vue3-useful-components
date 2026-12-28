import { Extension, Mark, Node as TipNode } from '@tiptap/core'
import { StarterKit } from '@tiptap/starter-kit'
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table'
import { Plugin, TextSelection } from '@tiptap/pm/state'
import {
  DOMParser as SchemaParser,
  DOMSerializer,
  Fragment,
  Slice,
  type Node
} from '@tiptap/pm/model'
import type { NodeViewConstructor } from '@tiptap/pm/view'
import { isInTable } from '@tiptap/pm/tables'
import type { CSSProperties } from 'vue'
import { paragraphAttribute, tableAttributes, cellAttributes } from './formatting'
import { pixels } from './measure'
import { bodyDefaults, headingDefaults, documentTitleDefaults, documentTitleId } from './defaults'
import { chineseFonts, latinFonts, fontStack } from './fonts'
import { FullWidthTable } from './tableView'
import { picture } from './picture'
import { tableDecorations } from './borders'
import { syntax } from './syntax'

export interface Template {
  userDefined?: boolean
  id: string
  tag: string
  label: string
  css: CSSProperties
  latinFont?: string
  tableText?: Record<string, string>
  /** Spacing of body paragraphs inside a container, independent of its own margins. */
  paragraphSpacing?: Pick<CSSProperties, 'marginTop' | 'marginBottom'>
}
export function templateCSS({
  css,
  latinFont
}: Pick<Template, 'css' | 'latinFont'>): CSSProperties {
  if (!latinFont && !css.fontFamily) return css
  // The Latin face is tried first. CJK glyphs fall through to the Chinese face.
  return {
    ...css,
    fontFamily: [
      fontStack(latinFont || bodyDefaults.latinFont),
      fontStack(css.fontFamily || bodyDefaults.css.fontFamily)
    ].join(', ')
  }
}
// Keep native list markers and table cells. Only the editor needs a flex container
// around their blocks, so the wrapper stays out of saved and copied HTML.
const blockContainer: NodeViewConstructor = (node, view) => {
  const doc = view.dom.ownerDocument
  const rendered = DOMSerializer.renderSpec(doc, node.type.spec.toDOM!(node))
  if (!rendered.contentDOM || node.inlineContent) return rendered
  if (node.type.name === 'tableCell' || node.type.name === 'tableHeader') {
    for (const [attr, field] of [
      ['data-align', 'textAlign'],
      ['data-vertical', 'verticalAlign'],
      ['data-fill', 'fill']
    ] as const) {
      if (node.attrs[attr])
        (rendered.dom as HTMLElement).style.setProperty('--cell-' + field, node.attrs[attr])
    }
  }
  const contentDOM = doc.createElement('div')
  contentDOM.className = 'doc-blocks'
  rendered.contentDOM.append(contentDOM)
  return { dom: rendered.dom, contentDOM }
}

export interface CustomTag {
  tag: string
  label: string
  allow?: string[]
  content?: string
  styles?: Template[]
}
const blocks: Record<string, string> = {
  p: 'paragraph',
  ul: 'bulletList',
  ol: 'orderedList',
  blockquote: 'blockquote',
  hr: 'horizontalRule',
  img: 'image',
  table: 'table',
  pre: 'codeBlock'
}
export const headings = [1, 2, 3, 4, 5, 6] as const
// ProseMirror content expressions accept word characters in node names.
export function customName(tag: string) {
  return 'custom_' + tag.replace(/-/g, '_')
}
export function tagOf(node: Node) {
  if (node.type.name.startsWith('custom_')) return node.type.name.slice(7).replace(/_/g, '-')
  if (node.type.name === 'heading') return 'h' + node.attrs.level
  return Object.keys(blocks).find((tag) => blocks[tag] === node.type.name) ?? node.type.name
}
export function defaultStyleId(tag: string) {
  if (tag === 'p') return 'body'
  if (/^h[1-6]$/.test(tag)) return 'title'
  if (['ul', 'ol', 'blockquote', 'table'].includes(tag)) return 'default'
}
export function styleFor(node: Node, styles: Template[]) {
  const tag = tagOf(node)
  const id = node.attrs['data-style'] ?? defaultStyleId(tag)
  return styles.find((s) => s.tag === tag && s.id === id)
}
export function library(styles: Template[] = [], tags: CustomTag[] = []) {
  const builtins: Template[] = [
    { tag: 'p', id: 'body', label: '正文', ...bodyDefaults },
    { tag: 'p', id: documentTitleId, label: '文档标题', ...documentTitleDefaults },
    {
      tag: 'p',
      id: 'lead',
      label: '导语',
      css: { fontSize: pixels(14, 'pt'), color: '#18675f', fontWeight: 600 }
    },
    {
      tag: 'p',
      id: 'note',
      label: '注释',
      css: { fontSize: pixels(10.5, 'pt'), color: '#67768b' }
    },
    { tag: 'ul', id: 'default', label: '无序列表', css: {} },
    { tag: 'ol', id: 'default', label: '有序列表', css: {} },
    { tag: 'blockquote', id: 'default', label: '引用', css: {} },
    { tag: 'table', id: 'default', label: '表格', css: {} },
    ...headings.flatMap((level) => [
      {
        tag: 'h' + level,
        id: 'title',
        label: '标题 ' + level,
        css: {}
      },
      {
        tag: 'h' + level,
        id: 'accent',
        label: '强调标题',
        css: { color: '#087568', fontWeight: 700 }
      }
    ])
  ]
  const samples = Array.from(
    new Map(
      [...builtins, ...tags.flatMap((t) => t.styles ?? []), ...styles].map((s) => [
        s.tag + '/' + s.id,
        s
      ])
    ).values()
  )
  return samples.map((s) => {
    const defaults =
      s.tag === 'p'
        ? s.id === documentTitleId
          ? documentTitleDefaults
          : s.id === 'body'
            ? bodyDefaults
            : { ...bodyDefaults, css: { ...bodyDefaults.css, textIndent: '0em' } }
        : /^h[1-6]$/.test(s.tag)
          ? headingDefaults(Number(s.tag[1]))
          : undefined
    if (!defaults) return s
    return {
      ...s,
      latinFont: s.latinFont || defaults.latinFont,
      css: { ...defaults.css, ...s.css, fontFamily: s.css.fontFamily || defaults.css.fontFamily }
    }
  })
}

// Keep our own clipboard distinct from other ProseMirror-based editors.
class DocumentClipboard extends DOMSerializer {
  override serializeFragment(...args: Parameters<DOMSerializer['serializeFragment']>) {
    const fragment = super.serializeFragment(...args)
    if (!args[2]) fragment.firstElementChild?.setAttribute('data-document-editor', '1')
    return fragment
  }
}

function normalizePaste(body: HTMLElement) {
  if (body.querySelector('[data-document-editor="1"]')) return
  for (const el of body.querySelectorAll<HTMLElement>('*')) {
    for (const key of ['data-style', 'data-font-family', 'data-latin-font', 'data-pm-slice'])
      el.removeAttribute(key)
    if (el.hasAttribute('style')) {
      const style = el.style
      const emphasis = [
        'font-weight',
        'font-style',
        'text-decoration',
        'text-decoration-line',
        'color',
        'background-color'
      ].map((key) => [key, style.getPropertyValue(key)] as const)
      el.removeAttribute('style')
      for (const [key, value] of emphasis) if (value) el.style.setProperty(key, value)
    }
    if (el.tagName === 'TABLE') {
      for (const key of el.getAttributeNames())
        if (/^data-(head|body)-/.test(key)) el.removeAttribute(key)
    }
  }
}

// Process inner tables first, including tables inside quotes or lists within a cell.
export function prepare(html: string, insideCell = false, paste = false) {
  const body = new DOMParser().parseFromString(html, 'text/html').body
  body.querySelectorAll('script,style,iframe,object,svg').forEach((el) => el.remove())
  if (paste) normalizePaste(body)
  body.querySelectorAll('ol').forEach((el) => el.removeAttribute('type'))
  for (const table of Array.from(body.querySelectorAll('table')).reverse()) {
    if (!insideCell && !table.closest('td,th')) continue
    const content = document.createDocumentFragment()
    for (const row of table.rows)
      for (const cell of row.cells) {
        const empty = !cell.hasChildNodes()
        let line = document.createElement('p')
        for (const child of Array.from(cell.childNodes)) {
          if (
            child instanceof Element &&
            !child.matches('span,a,strong,b,em,i,u,s,del,strike,sub,sup,br,code')
          ) {
            if (line.hasChildNodes()) content.append(line)
            line = document.createElement('p')
            content.append(child)
          } else line.append(child)
        }
        if (line.hasChildNodes() || empty) content.append(line)
      }
    table.replaceWith(content)
  }
  body.querySelectorAll('img').forEach((img) => {
    if (!validImage(img.getAttribute('src') ?? '')) img.remove()
  })
  body.querySelectorAll('a').forEach((a) => {
    for (const attr of Array.from(a.attributes))
      if (attr.name !== 'href') a.removeAttribute(attr.name)
  })
  body.querySelectorAll('td,th').forEach((cell) => {
    cell.removeAttribute('style')
    cell.removeAttribute('align')
    for (const key of ['colspan', 'rowspan'])
      if (!/^[1-9]\d{0,2}$/.test(cell.getAttribute(key) ?? '')) cell.removeAttribute(key)
  })
  return body.innerHTML
}
export function validImage(src: string) {
  return /^(https?:\/\/|data:image\/(png|gif|jpeg|webp|avif);base64,|blob:|\.?\.?\/)/i.test(src)
}

function flatten(node: Node): Node[] {
  if (node.type.name === 'table') {
    const parts: Node[] = []
    node.forEach((row) =>
      row.forEach((cell) => cell.forEach((block) => parts.push(...flatten(block))))
    )
    return parts
  }
  if (node.isLeaf) return [node]
  const children: Node[] = []
  node.forEach((child) => children.push(...flatten(child)))
  return [node.copy(Fragment.fromArray(children))]
}

const formatKeys = ['color', 'backgroundColor', 'fontSize'] as const
function inlineFont(el: HTMLElement, latin: boolean) {
  const name = el.getAttribute(latin ? 'data-latin-font' : 'data-font-family')
  const family = el.style.fontFamily.replace(/^["']|["']$/g, '')
  const fonts = latin ? latinFonts : chineseFonts
  return [name, family].find((value) => value && fonts.includes(value)) || null
}
const format = Mark.create({
  name: 'format',
  addAttributes() {
    return {
      fontFamily: { default: null, parseHTML: (el: HTMLElement) => inlineFont(el, false) },
      latinFont: { default: null, parseHTML: (el: HTMLElement) => inlineFont(el, true) },
      ...Object.fromEntries(
        formatKeys.map((key) => [
          key,
          { default: null, parseHTML: (el: HTMLElement) => el.style[key] || null }
        ])
      )
    }
  },
  parseHTML() {
    return [
      {
        tag: 'span',
        getAttrs: (el) =>
          inlineFont(el, false) || inlineFont(el, true) || formatKeys.some((key) => el.style[key])
            ? {}
            : false
      }
    ]
  },
  renderHTML({ HTMLAttributes }) {
    const span = document.createElement('span')
    for (const key of formatKeys) if (HTMLAttributes[key]) span.style[key] = HTMLAttributes[key]
    return [
      'span',
      {
        'data-font-family': HTMLAttributes.fontFamily,
        'data-latin-font': HTMLAttributes.latinFont,
        style: span.style.cssText || null
      },
      0
    ]
  }
})

function scriptMark(name: 'sub' | 'sup') {
  return Mark.create({
    name,
    excludes: 'sub sup',
    parseHTML: () => [{ tag: name }],
    renderHTML: () => [name, 0]
  })
}

export function extensions(tags: CustomTag[], templates: () => Template[]) {
  const names = new Map([
    ...Object.entries(blocks),
    ...headings.map((n) => ['h' + n, 'heading'] as const),
    ...tags.map((t) => [t.tag, customName(t.tag)] as const)
  ])
  const custom = tags.map((t) => {
    const allowed = new Set(
      (t.allow ?? []).flatMap((tag) => {
        const name = names.get(tag)
        if (!name) console.warn('未知协议标签', tag)
        return name ? [name] : []
      })
    )
    return TipNode.create({
      name: customName(t.tag),
      group: 'block',
      defining: true,
      content: t.content || (allowed.size ? '(' + [...allowed].join('|') + ')+' : 'paragraph+'),
      parseHTML: () => [{ tag: t.tag }],
      renderHTML: ({ HTMLAttributes }) => [t.tag, HTMLAttributes, 0]
    })
  })
  const protocol = Extension.create({
    name: 'documentProtocol',
    priority: 1100,
    addKeyboardShortcuts() {
      return {
        Enter: () => {
          const { empty, $from } = this.editor.state.selection
          if (
            !empty ||
            $from.parent.type.name !== 'paragraph' ||
            $from.parent.attrs['data-style'] !== documentTitleId ||
            $from.parentOffset !== $from.parent.content.size
          )
            return false
          return this.editor
            .chain()
            .splitBlock()
            .updateAttributes('paragraph', {
              'data-style': null,
              paragraphFormat: null
            })
            .run()
        }
      }
    },
    addGlobalAttributes() {
      return [
        {
          types: [...new Set(names.values())],
          attributes: {
            'data-style': {
              default: null,
              parseHTML: (el) =>
                templates().find(
                  (s) => s.tag === el.localName && s.id === el.getAttribute('data-style')
                )?.id ?? null
            }
          }
        },
        { types: ['image', 'table'], attributes: { 'data-caption': { default: null } } },
        { types: ['paragraph', 'heading'], attributes: { paragraphFormat: paragraphAttribute } },
        { types: ['table'], attributes: tableAttributes },
        { types: ['tableCell', 'tableHeader'], attributes: cellAttributes }
      ]
    },
    addProseMirrorPlugins() {
      const serializer = DOMSerializer.fromSchema(this.editor.schema)
      return [
        tableDecorations((table) => styleFor(table, templates())?.tableText),
        new Plugin({
          props: {
            clipboardSerializer: new DocumentClipboard(serializer.nodes, serializer.marks),
            nodeViews: {
              listItem: blockContainer,
              tableCell: blockContainer,
              tableHeader: blockContainer,
              ...Object.fromEntries(custom.map((type) => [type.name, blockContainer]))
            },
            transformPastedHTML: (html, view) => prepare(html, isInTable(view.state), true),
            // Replacing complete top-level paragraphs must not merge the first pasted
            // heading or named style into the destination's first paragraph.
            handlePaste(view, event, slice) {
              const { selection, tr, doc } = view.state
              const { $from, $to } = selection
              const html = event.clipboardData?.getData('text/html')
              if (
                !(selection instanceof TextSelection) ||
                $from.depth !== 1 ||
                $to.depth !== 1 ||
                $from.parentOffset !== 0 ||
                $to.parentOffset !== $to.parent.content.size ||
                $from.parent.type.spec.code ||
                !html
              )
                return false
              const first = slice.content.firstChild
              if (
                !first?.isTextblock ||
                slice.openStart > 1 ||
                slice.openEnd > 1 ||
                (slice.content.childCount === 1 &&
                  first.type.name === 'paragraph' &&
                  !first.attrs['data-style'] &&
                  !html.includes('data-document-editor="1"')) ||
                !doc.canReplace($from.index(0), $to.index(0) + 1, slice.content)
              )
                return false
              const start = $from.before()
              tr.replaceWith(start, $to.after(), slice.content)
              tr.setSelection(TextSelection.near(tr.doc.resolve(start + slice.content.size), -1))
              view.dispatch(tr.setMeta('paste', true).setMeta('uiEvent', 'paste').scrollIntoView())
              return true
            },
            handleDOMEvents: {
              paste(view, event) {
                const html = event.clipboardData?.getData('text/html') ?? ''
                if (!/<table[\s>]/i.test(html)) return false
                // A paste can arrive before the browser delivers selectionchange for a click.
                // Preserve native cell and node selections, which can also look collapsed in DOM.
                const caret = view.dom.ownerDocument.getSelection()
                if (
                  view.state.selection instanceof TextSelection &&
                  view.hasFocus() &&
                  caret?.isCollapsed &&
                  caret.anchorNode &&
                  view.dom.contains(caret.anchorNode)
                ) {
                  const pos = view.posAtDOM(caret.anchorNode, caret.anchorOffset)
                  const { state } = view
                  if (pos >= 0 && state.doc.resolve(pos).parent.inlineContent) {
                    const selection = TextSelection.create(state.doc, pos)
                    if (!state.selection.eq(selection))
                      view.dispatch(state.tr.setSelection(selection))
                  }
                }
                if (!isInTable(view.state)) return false
                // Intercept before tableEditing can replace the destination cell.
                const body = new DOMParser().parseFromString(
                  prepare(html, true, true),
                  'text/html'
                ).body
                const { content } = SchemaParser.fromSchema(view.state.schema).parse(body)
                event.preventDefault()
                view.dispatch(
                  view.state.tr
                    .replaceSelection(new Slice(content, 0, 0))
                    .setMeta('paste', true)
                    .scrollIntoView()
                )
                return true
              }
            }
          },
          appendTransaction(trs, _, state) {
            if (!trs.some((tr) => tr.docChanged)) return
            const tr = state.tr
            state.doc.descendants((node, pos) => {
              if (node.type.name === 'table') {
                const at = state.doc.resolve(pos)
                for (let d = at.depth; d > 0; d--)
                  if (['tableCell', 'tableHeader'].includes(at.node(d).type.name)) {
                    tr.replaceWith(
                      tr.mapping.map(pos),
                      tr.mapping.map(pos + node.nodeSize),
                      flatten(node)
                    )
                    return false
                  }
              }
              const id = node.attrs['data-style']
              if (id && !templates().some((s) => s.tag === tagOf(node) && s.id === id))
                tr.setNodeAttribute(tr.mapping.map(pos), 'data-style', null)
            })
            return tr.docChanged ? tr : undefined
          }
        })
      ]
    }
  })
  return [
    StarterKit.configure({
      trailingNode: false,
      link: {
        openOnClick: false,
        autolink: false,
        HTMLAttributes: { target: null, rel: null, class: null }
      }
    }),
    Table.extend({
      renderHTML: ({ HTMLAttributes }) => ['table', HTMLAttributes, ['tbody', 0]]
    }).configure({ View: FullWidthTable }),
    TableCell,
    TableHeader,
    TableRow,
    picture,
    scriptMark('sub'),
    scriptMark('sup'),
    format,
    protocol,
    syntax,
    ...custom
  ]
}
