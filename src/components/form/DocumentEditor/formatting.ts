import type { CSSProperties } from 'vue'
import { strokes, weights } from './lineStyles'
import { edges } from './borders'
import { textRules, textFields, zoneKey } from './tableAppearance'
import type { Attribute } from '@tiptap/core'

// Only these declarations can pass through the document protocol.
const lengths = /^(?:0|\d+(?:\.\d+)?(?:px|pt|cm|mm|in|em))$/
const characters = /^\d+(?:\.\d+)?em$/
const paragraphRules = {
  textAlign: /^(left|center|right|justify)$/,
  direction: /^(ltr|rtl)$/,
  lineHeight: /^\d+(?:\.\d+)?(?:px|pt)?$/,
  marginTop: lengths,
  marginBottom: lengths,
  marginInlineStart: characters,
  marginInlineEnd: characters,
  textIndent: /^-?\d+(?:\.\d+)?em$/,
  paddingInlineStart: characters
}
export type ParagraphFormat = Pick<CSSProperties, keyof typeof paragraphRules>
export const paragraphAttribute: Attribute = {
  default: null,
  parseHTML(el) {
    const result: Record<string, string> = {}
    for (const [name, rule] of Object.entries(paragraphRules)) {
      const value = el.style[name as keyof ParagraphFormat]
      if (rule.test(value)) result[name] = value
    }
    return Object.keys(result).length ? result : null
  },
  renderHTML(attrs) {
    if (!attrs.paragraphFormat) return {}
    const el = document.createElement('div')
    for (const key of Object.keys(paragraphRules) as (keyof ParagraphFormat)[]) {
      const value = attrs.paragraphFormat[key]
      if (value != null && paragraphRules[key].test(value)) el.style[key] = value
    }
    return { style: el.style.cssText }
  }
}

function property(name: string, rule: RegExp, css?: (value: string) => string): Attribute {
  return {
    default: null,
    parseHTML: (el) => {
      const value = el.getAttribute(name)
      return value && rule.test(value) ? value : null
    },
    renderHTML: (attrs) => {
      const value = attrs[name]
      if (!value || !rule.test(value)) return {}
      return css ? { [name]: value, style: css(value) } : { [name]: value }
    }
  }
}
const color = /^#[0-9a-f]{6}$/i
const strokeNames = Object.keys(strokes).join('|')
const weightNames = '(?:' + weights.map((w) => w.replace('.', '\\.')).join('|') + ')'
const lineRule = new RegExp(
  '^(?:none|' + weightNames + 'pt (?:' + strokeNames + ') #[a-fA-F0-9]{6})$'
)
export const cellAttributes = {
  'data-fill': property('data-fill', color),
  'data-align': property('data-align', textRules.textAlign),
  'data-vertical': property('data-vertical', textRules.verticalAlign)
}
export const tableAttributes = {
  'data-theme': property('data-theme', /^(all|header|first|striped|none)$/),
  'data-fill': property('data-fill', color),
  'data-borders': property('data-borders', /^(all|none|outer|inner)$/),
  'data-line': property('data-line', color),
  'data-stroke': property('data-stroke', new RegExp('^(' + strokeNames + ')$')),
  'data-weight': property('data-weight', new RegExp('^' + weightNames + '$')),
  ...Object.fromEntries(
    [...edges, 'inner'].map((side) => {
      const name = 'data-border-' + side
      return [name, property(name, lineRule)]
    })
  ),
  ...Object.fromEntries(
    (['head', 'body'] as const).flatMap((zone) =>
      textFields.map((key) => {
        const name = zoneKey(zone, key)
        return [name, property(name, textRules[key])]
      })
    )
  ),
  'data-height': property(
    'data-height',
    /^\d{1,2}(?:\.\d{1,2})?$/,
    (value) => '--grid-height:' + value + 'cm'
  )
}
export const lineSpacings = [1, 1.25, 1.5, 1.75, 2, 2.5, 3]
export function lineLabel(n: number) {
  return n === 1 ? '单倍行距' : n + ' 倍行距'
}
