import type { Attrs } from '@tiptap/pm/model'
import { fontStack } from './fonts'
import { bodyDefaults, tableDefaults } from './defaults'
import type { CSSProperties, ComputedRef, InjectionKey } from 'vue'
import type { Template } from './protocol'
export const documentStyles: InjectionKey<ComputedRef<Template[]>> = Symbol('document styles')
export type Zone = 'head' | 'body'
export const fillModes = {
  none: '无填充',
  all: '整表填充',
  header: '表头填充',
  first: '首列填充',
  striped: '隔行填充'
}
export const fillColors = ['#acd7ff', '#c8e9a6', '#b0b8c4', '#ffe59b', '#dbd1e2']
export const horizontal = { left: '左对齐', center: '居中', right: '右对齐', justify: '两端对齐' }
export const vertical = { top: '顶端对齐', middle: '垂直居中', bottom: '底端对齐' }
const spacing = /^\d+(?:\.\d{1,4})?px$/
export const textRules = {
  fontFamily: /^[a-zA-Z0-9\u4e00-\u9fff -]{1,64}$/,
  latinFont: /^[a-zA-Z0-9 -]{1,64}$/,
  fontSize: /^[1-9]\d{0,3}(?:\.\d{1,4})?px$/,
  fontWeight: /^(400|700)$/,
  fontStyle: /^(normal|italic)$/,
  textDecoration: /^(underline|none)$/,
  color: /^#[\da-f]{6}$/i,
  backgroundColor: /^#[\da-f]{6}$/i,
  lineHeight: /^(1|1\.25|1\.5|1\.75|2|2\.5|3)$/,
  marginTop: spacing,
  marginBottom: spacing,
  textAlign: /^(left|center|right|justify)$/,
  verticalAlign: /^(top|middle|bottom)$/
}
export type TextField = keyof typeof textRules
export const textFields = Object.keys(textRules) as TextField[]
export function zoneKey(zone: Zone, key: TextField) {
  return 'data-' + zone + '-' + key.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())
}
export function zoneBase(zone: Zone) {
  return 'data-' + zone + '-inherit'
}

export function zoneText(attrs: Attrs, zone: Zone, template: Attrs = {}) {
  const followBody = attrs[zoneBase(zone)] === 'body'
  const inherit = followBody || template[zoneBase(zone)] === 'body'
  return Object.fromEntries(
    textFields.flatMap((k) => {
      const name = zoneKey(zone, k)
      const v =
        attrs[name] ??
        (followBody ? undefined : template[name]) ??
        (inherit ? undefined : tableDefaults[name])
      return v ? [[k, v]] : []
    })
  ) as CSSProperties & { latinFont?: string }
}

export function fillAt(attrs: Attrs, isHeader: boolean, row: number, col: number) {
  const color = attrs['data-fill'] || fillColors[0]
  switch (attrs['data-theme'] as keyof typeof fillModes | undefined) {
    case 'none':
      return 'transparent'
    case 'first':
      return col === 0 ? color : 'transparent'
    case 'all':
      return isHeader ? color : 'color-mix(in srgb,' + color + ' 40%, white)'
    case 'striped':
      return isHeader
        ? color
        : row % 2 === 0
          ? 'color-mix(in srgb,' + color + ' 40%, white)'
          : 'transparent'
    case 'header':
      return isHeader ? attrs['data-fill'] || '#edf4f6' : 'transparent'
    default:
      return isHeader && attrs['data-fill'] ? attrs['data-fill'] : 'transparent'
  }
}
function cssValue(key: TextField, value: string) {
  return key === 'latinFont' || key === 'fontFamily' ? fontStack(value) : value
}

// The live table only declares explicit overrides. The stylesheet supplies both zones' defaults.
export function tableVariables(attrs: Attrs) {
  const vars: Record<string, string> = {}
  for (const zone of ['head', 'body'] as const) {
    for (const key of textFields) {
      const value = attrs[zoneKey(zone, key)]
      if (value) vars['--grid-' + zone + '-' + key] = cssValue(key, value)
    }
  }
  if (attrs['data-height']) vars['--grid-height'] = attrs['data-height'] + 'cm'
  if (attrs['data-fill']) vars['--grid-fill'] = attrs['data-fill']
  return vars
}

export function zoneRules(selector: string, template?: Attrs) {
  return (['head', 'body'] as const)
    .map((zone) => {
      const tag = zone === 'head' ? 'th' : 'td'
      const defaults = zoneText({}, zone, template)
      const declarations = (inherit: boolean) =>
        textFields
          .map((key) => {
            const value = inherit ? undefined : defaults[key]
            const fallback =
              value && textRules[key].test(String(value)) ? ', ' + cssValue(key, String(value)) : ''
            return '--cell-' + key + ':var(--grid-' + zone + '-' + key + fallback + ')'
          })
          .join(';')
      return (
        `${selector} ${tag}{${declarations(false)}}` +
        `${selector}[${zoneBase(zone)}="body"] ${tag}{${declarations(true)}}`
      )
    })
    .join('\n')
}

const cellDefaults: Partial<Record<TextField, string>> = {
  textDecoration: 'none',
  marginTop: '0px',
  marginBottom: '0px'
}

// Apply the current body template first. Missing table properties remain live when the template changes.
export function cellTextCSS(body: CSSProperties, latinFont?: string) {
  const style: CSSProperties = {}
  for (const key of textFields) {
    if (
      key === 'latinFont' ||
      key === 'verticalAlign' ||
      key === 'backgroundColor' ||
      key === 'fontFamily'
    )
      continue
    const fallback = body[key] ?? cellDefaults[key] ?? 'inherit'
    const value = 'var(--cell-' + key + ', ' + fallback + ')'
    Object.assign(style, { [key]: value })
  }
  const latin = fontStack(latinFont || bodyDefaults.latinFont)
  const chinese = fontStack(body.fontFamily || bodyDefaults.css.fontFamily)
  style.fontFamily = `var(--cell-latinFont, ${latin}), var(--cell-fontFamily, ${chinese})`
  return style
}
