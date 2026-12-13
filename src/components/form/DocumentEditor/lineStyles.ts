export const strokes = {
  solid: '实线',
  double: '双线',
  dotted: '点线',
  dashed: '虚线',
  longDash: '长虚线',
  dashDot: '点划线',
  dashDotDot: '双点划线'
}
export type Stroke = keyof typeof strokes
export const weights = ['0.5', '0.75', '1', '1.5', '2', '3', '4.5', '6']
const patterns: Partial<Record<Stroke, number[]>> = {
  longDash: [6, 3],
  dashDot: [5, 2, 1, 2],
  dashDotDot: [5, 2, 1, 2, 1, 2]
}
export function patterned(stroke: string) {
  return Object.prototype.hasOwnProperty.call(patterns, stroke)
}
// A double border needs room for two strokes and the gap on a 1x display.
export function plainLine(stroke: string, width: string, color: string) {
  return [stroke === 'double' ? 'max(3px, ' + width + ')' : width, stroke, color].join(' ')
}
export function lineImage(stroke: string, weight: string, color: string, vertical = false) {
  const segments = patterns[stroke as Stroke]
  if (!segments) return
  const size = Math.max(1, (Number(weight) * 96) / 72)
  let end = 0
  const stops = segments.map((length, i) => {
    const start = end
    end += length * size
    return (i % 2 ? 'transparent' : color) + ' ' + start + 'px ' + end + 'px'
  })
  return (
    'repeating-linear-gradient(to ' + (vertical ? 'bottom' : 'right') + ',' + stops.join(',') + ')'
  )
}
export function sample(stroke: string, weight: string, color = 'currentColor') {
  const image = lineImage(stroke, weight, color)
  const height = Math.max(1, (Number(weight) * 96) / 72) + 'px'
  return image
    ? { backgroundImage: image, height }
    : { borderTop: plainLine(stroke, height, color) }
}
