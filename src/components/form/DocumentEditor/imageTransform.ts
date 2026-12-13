import type { Attrs } from '@tiptap/pm/model'

export const fullCrop = { left: 0, top: 0, right: 10000, bottom: 10000 }
export type Crop = typeof fullCrop
export function parseCrop(value?: string | null): Crop | undefined {
  if (!value || !/^\d{1,5}(,\d{1,5}){3}$/.test(value)) return
  const [left, top, right, bottom] = value.split(',').map(Number) as [
    number,
    number,
    number,
    number
  ]
  if (right > 10000 || bottom > 10000 || right - left < 100 || bottom - top < 100) return
  return { left, top, right, bottom }
}
export function encodeCrop(crop: Crop) {
  const { left, top, right, bottom } = crop
  return left === 0 && top === 0 && right === 10000 && bottom === 10000
    ? null
    : [left, top, right, bottom].join(',')
}
export function rotate(attrs: Attrs) {
  const { top, left, bottom, right } = parseCrop(attrs['data-crop']) ?? fullCrop
  const angle = (Number(attrs['data-rotate']) + 90) % 360
  return {
    'data-rotate': angle ? String(angle) : null,
    'data-crop': encodeCrop({ left: 10000 - bottom, top: left, right: 10000 - top, bottom: right })
  }
}

// Coordinates refer to the rotated image. Scaling the viewport leaves the source URL untouched.
export function geometry(ratio: number, angle: number, crop: Crop = fullCrop) {
  const aspect = angle % 180 ? 1 / ratio : ratio
  const width = crop.right - crop.left,
    height = crop.bottom - crop.top
  return {
    aspect: (aspect * width) / height,
    image: {
      width: ((angle % 180 ? ratio : 1) * 1000000) / width + '%',
      left: ((5000 - crop.left) * 100) / width + '%',
      top: ((5000 - crop.top) * 100) / height + '%',
      transform: 'translate(-50%, -50%) rotate(' + angle + 'deg)'
    }
  }
}
