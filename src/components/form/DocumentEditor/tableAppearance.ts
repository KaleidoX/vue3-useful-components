import type { Attrs } from '@tiptap/pm/model'
import { fontStack } from './fonts'
import { bodyDefaults } from './defaults'
import type { CSSProperties, ComputedRef, InjectionKey } from 'vue'
export const bodyAlignment: InjectionKey<ComputedRef<string | undefined>> =
  Symbol('document body alignment')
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
export function zoneText(attrs: Attrs, zone: Zone) {
  return Object.fromEntries(
    textFields.flatMap((k) => {
      const v = attrs[zoneKey(zone, k)]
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
export function cellVariables(
  attrs: Attrs,
  cell: Attrs,
  header: boolean,
  row: number,
  col: number
) {
  const zone = header ? 'head' : 'body'
  const values: Record<string, string> = {}
  for (const key of textFields) {
    const value = attrs[zoneKey(zone, key)]
    if (value)
      values['--cell-' + key] =
        key === 'latinFont' || key === 'fontFamily' ? fontStack(value) : value
  }
  if (cell['data-align']) values['--cell-textAlign'] = cell['data-align']
  if (cell['data-vertical']) values['--cell-verticalAlign'] = cell['data-vertical']
  values['--cell-fill'] = cell['data-fill'] || fillAt(attrs, header, row, col)
  return values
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
