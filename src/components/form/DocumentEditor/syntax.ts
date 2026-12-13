import { Extension } from '@tiptap/core'
import { Plugin } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import type { Node as DocNode } from '@tiptap/pm/model'
import type { HLJSApi } from 'highlight.js'

const loaders = {
  javascript: () => import('highlight.js/lib/languages/javascript'),
  typescript: () => import('highlight.js/lib/languages/typescript'),
  python: () => import('highlight.js/lib/languages/python'),
  json: () => import('highlight.js/lib/languages/json')
}
export const languages = Object.keys(loaders)
export function languageOf(name: string) {
  const aliases = new Map([
    ['js', 'javascript'],
    ['ts', 'typescript'],
    ['py', 'python']
  ])
  return aliases.get(name) ?? name
}

function highlight(doc: DocNode, core?: HLJSApi) {
  const marks: Decoration[] = []
  if (core)
    doc.descendants((node, pos) => {
      if (node.type.name !== 'codeBlock') return
      const language = languageOf(node.attrs.language)
      if (!languages.includes(language) || !core.getLanguage(language)) return
      const root = document.createElement('div')
      root.innerHTML = core.highlight(node.textContent, { language }).value
      let offset = pos + 1
      function visit(el: ChildNode) {
        const start = offset
        if (el instanceof HTMLElement) {
          el.childNodes.forEach(visit)
          if (offset > start) marks.push(Decoration.inline(start, offset, { class: el.className }))
        } else offset += el.textContent?.length ?? 0
      }
      root.childNodes.forEach(visit)
    })
  return DecorationSet.create(doc, marks)
}

export const syntax = Extension.create({
  name: 'documentSyntax',
  addProseMirrorPlugins() {
    let core: HLJSApi | undefined
    const requested = new Set<string>()
    const plugin: Plugin<DecorationSet> = new Plugin<DecorationSet>({
      state: {
        init: () => DecorationSet.empty,
        apply: (tr, prev) => (tr.docChanged || tr.getMeta(plugin) ? highlight(tr.doc, core) : prev)
      },
      props: { decorations: (state) => plugin.getState(state) },
      view(view) {
        let disposed = false
        function load() {
          view.state.doc.descendants((node) => {
            if (node.type.name !== 'codeBlock') return
            const language = languageOf(node.attrs.language) as keyof typeof loaders
            if (!languages.includes(language) || requested.has(language)) return
            requested.add(language)
            Promise.all([import('highlight.js/lib/core'), loaders[language]()])
              .then(([module, grammar]) => {
                if (disposed) return
                core ??= module.default.newInstance()
                core.registerLanguage(language, grammar.default)
                view.dispatch(view.state.tr.setMeta(plugin, true))
              })
              .catch(() => requested.delete(language))
          })
        }
        load()
        return {
          update: (_, prev) => {
            if (prev.doc !== view.state.doc) load()
          },
          destroy: () => {
            disposed = true
          }
        }
      }
    })
    return [plugin]
  }
})
