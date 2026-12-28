// CSS absolute lengths are independent of display density and editor zoom.
export const namedSizes: Record<string, number> = {
  初号: 42,
  小初: 36,
  一号: 26,
  小一: 24,
  二号: 22,
  小二: 18,
  三号: 16,
  小三: 15,
  四号: 14,
  小四: 12,
  五号: 10.5,
  小五: 9,
  六号: 7.5,
  小六: 6.5,
  七号: 5.5,
  八号: 5
}
export const sizeChoices = [
  ...Object.keys(namedSizes),
  ...[
    5, 5.5, 6.5, 7.5, 8, 9, 10, 10.5, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 36, 48, 56, 72, 96
  ].map(String)
]
const perInch = { px: 96, pt: 72, cm: 2.54, mm: 25.4, in: 1 }
export function pixels(n: number, unit: 'cm' | 'pt') {
  return Number(((n * perInch.px) / perInch[unit]).toFixed(4)) + 'px'
}
export function readLength(value: unknown, unit: 'pt' | 'cm' | 'px') {
  const match = String(value)
    .trim()
    .match(/^(-?(?:\d+\.?\d*|\.\d+))(px|pt|cm|mm|in)$/i)
  if (!match) return undefined
  const input = match[2]!.toLowerCase() as keyof typeof perInch
  return Number(((Number(match[1]) * perInch[unit]) / perInch[input]).toFixed(2))
}
export function sizeLabel(css: unknown) {
  const pt = readLength(css, 'pt')
  if (pt === undefined) return ''
  return Object.keys(namedSizes).find((name) => namedSizes[name] === pt) ?? String(pt)
}
export function sizeCss(label: string) {
  const value = label.trim().replace(/\s*(pt|磅)$/i, '')
  const n = Object.prototype.hasOwnProperty.call(namedSizes, value)
    ? namedSizes[value]
    : Number(value)
  if (!n || n < 1 || n > 1638) return
  return pixels(n, 'pt')
}
export const papers = {
  full: { name: '全宽', width: 0, height: 0 },
  A4: { name: 'A4', width: 21, height: 29.7 },
  Letter: { name: 'Letter', width: 21.59, height: 27.94 }
}
export type Paper = keyof typeof papers
const normal = { name: '普通', vertical: 2.5, horizontal: 2.5 }
export const defaultMargins = () => margins(normal.vertical, normal.horizontal)
export const presets = [
  normal,
  { name: '窄', vertical: 1.27, horizontal: 1.27 },
  { name: '适中', vertical: 2.54, horizontal: 1.91 },
  { name: '宽', vertical: 2.54, horizontal: 5.08 }
]
export function margins(vertical: number, horizontal: number) {
  return { top: vertical, right: horizontal, bottom: vertical, left: horizontal }
}
export type Margins = ReturnType<typeof margins>
