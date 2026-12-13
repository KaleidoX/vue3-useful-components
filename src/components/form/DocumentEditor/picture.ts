import { Image } from '@tiptap/extension-image'
import { geometry, parseCrop, encodeCrop } from './imageTransform'
import { NodeSelection } from '@tiptap/pm/state'

export const picture = Image.extend({
  addAttributes() {
    return {
      src: { default: null },
      alt: { default: null },
      'data-rotate': {
        default: null,
        parseHTML: (el) => {
          const angle = el.getAttribute('data-rotate')
          return angle && /^(90|180|270)$/.test(angle) ? angle : null
        }
      },
      'data-crop': {
        default: null,
        parseHTML: (el) => {
          const crop = parseCrop(el.getAttribute('data-crop'))
          return crop ? encodeCrop(crop) : null
        }
      },
      width: {
        default: '100%',
        parseHTML: (el) => {
          const width = el.getAttribute('width') ?? ''
          return /^(100|[1-9]\d?)%$/.test(width) ? width : '100%'
        }
      }
    }
  },
  addNodeView() {
    return ({ node, editor, getPos }) => {
      const dom = document.createElement('figure')
      const image = document.createElement('img')
      const caption = document.createElement('figcaption')
      const grip = document.createElement('button')
      grip.type = 'button'
      grip.className = 'doc-image-resize'
      grip.title = '拖动调整图片宽度'
      const viewport = document.createElement('div')
      viewport.className = 'doc-picture'
      viewport.append(image)
      dom.append(viewport, caption, grip)
      let attrs = node.attrs
      function layout() {
        if (!image.naturalWidth || !image.naturalHeight) return
        const { aspect, image: style } = geometry(
          image.naturalWidth / image.naturalHeight,
          Number(attrs['data-rotate']),
          parseCrop(attrs['data-crop'])
        )
        viewport.style.aspectRatio = String(aspect)
        Object.assign(image.style, style)
      }
      image.onload = layout
      function render(next: typeof node) {
        if (next.type !== node.type) return false
        attrs = next.attrs
        if (image.getAttribute('src') !== attrs.src) image.src = attrs.src
        layout()
        image.alt = next.attrs.alt ?? ''
        caption.textContent = next.attrs['data-caption']
        dom.style.width = next.attrs.width
        dom.dataset.style = next.attrs['data-style'] ?? ''
        return true
      }
      render(node)
      grip.onpointerdown = (e) => {
        e.preventDefault()
        const pos = getPos()
        if (pos === undefined) return
        editor.view.dispatch(
          editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, pos))
        )
        const startX = e.clientX
        const startWidth = dom.getBoundingClientRect().width
        const width = dom.parentElement!.getBoundingClientRect().width
        grip.setPointerCapture(e.pointerId)
        grip.onpointermove = (move) => {
          const nextWidth = startWidth + (move.clientX - startX)
          dom.style.width = Math.max(10, Math.min(100, Math.round((nextWidth * 100) / width))) + '%'
        }
        grip.onlostpointercapture = () => {
          grip.onpointermove = null
          const at = getPos()
          if (at !== undefined && !editor.isDestroyed)
            editor.view.dispatch(editor.state.tr.setNodeAttribute(at, 'width', dom.style.width))
        }
      }
      return {
        dom,
        ignoreMutation: (mutation) => mutation.type !== 'selection',
        update: render,
        stopEvent: (e) => e.target === grip
      }
    }
  }
}).configure({ allowBase64: true })
