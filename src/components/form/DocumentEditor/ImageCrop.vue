<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { Node } from '@tiptap/pm/model'
import { geometry, parseCrop, fullCrop, type Crop } from './imageTransform'
import ui from './controls.module.css'
const props = defineProps<{ node: Node }>()
const emit = defineEmits<{ done: [crop?: Crop] }>()
const dialog = ref<HTMLDialogElement>()
const stage = ref<HTMLDivElement>()
const ratio = ref(0)
const error = ref(false)
const crop = ref({ ...(parseCrop(props.node.attrs['data-crop']) ?? fullCrop) })
const preview = computed(() => geometry(ratio.value || 1, Number(props.node.attrs['data-rotate'])))
const corners = { tl: '左上', tr: '右上', bl: '左下', br: '右下' }
type Handle = keyof typeof corners | 'move'
const area = computed(() => ({
  left: crop.value.left / 100 + '%',
  top: crop.value.top / 100 + '%',
  right: 100 - crop.value.right / 100 + '%',
  bottom: 100 - crop.value.bottom / 100 + '%'
}))
function loaded(e: Event) {
  const img = e.target as HTMLImageElement
  ratio.value = img.naturalWidth / img.naturalHeight
}
function adjust(start: Crop, handle: Handle, dx: number, dy: number) {
  let { top, left, bottom, right } = start
  if (handle === 'move') {
    const x = Math.min(10000 - right, Math.max(-left, dx))
    const y = Math.min(10000 - bottom, Math.max(-top, dy))
    left += x
    right += x
    top += y
    bottom += y
  } else {
    if (handle.endsWith('l')) left = Math.max(0, Math.min(right - 100, left + dx))
    else right = Math.min(10000, Math.max(left + 100, right + dx))
    if (handle.startsWith('t')) top = Math.max(0, Math.min(bottom - 100, top + dy))
    else bottom = Math.min(10000, Math.max(top + 100, bottom + dy))
  }
  crop.value = { top, left, bottom, right }
}
function drag(e: PointerEvent, handle: Handle) {
  if (e.button !== 0 || !e.isPrimary) return
  const box = stage.value!.getBoundingClientRect()
  const start = crop.value
  const button = e.currentTarget as HTMLElement
  button.setPointerCapture(e.pointerId)
  button.onpointermove = button.onpointerup = (event) =>
    adjust(
      start,
      handle,
      Math.round(((event.clientX - e.clientX) * 10000) / box.width),
      Math.round(((event.clientY - e.clientY) * 10000) / box.height)
    )
  button.onlostpointercapture = () => {
    button.onpointermove = button.onpointerup = null
  }
}
function nudge(e: KeyboardEvent, handle: Handle) {
  if (!e.key.startsWith('Arrow')) return
  e.preventDefault()
  const step = e.shiftKey ? 500 : 100
  adjust(
    crop.value,
    handle,
    e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0,
    e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
  )
}
function finish(value?: Crop) {
  dialog.value?.close()
  emit('done', value)
}
onMounted(() => dialog.value!.showModal())
</script>
<template>
  <dialog ref="dialog" aria-label="裁剪图片" @cancel.prevent="finish()">
    <header>
      <strong>裁剪图片</strong
      ><button type="button" :class="ui.button" aria-label="关闭裁剪" @click="finish()">
        <i class="i-lucide:x" />
      </button>
    </header>
    <div class="doc-preview">
      <p v-if="error" role="alert">图片无法加载，请检查图片地址。</p>
      <div
        v-else
        ref="stage"
        class="doc-stage"
        :style="{ aspectRatio: preview.aspect, width: 'min(100%, ' + preview.aspect * 52 + 'dvh)' }"
      >
        <div class="doc-source">
          <img
            :src="node.attrs.src"
            :alt="node.attrs.alt"
            :style="preview.image"
            draggable="false"
            @load="loaded"
            @error="error = true"
          />
        </div>
        <div v-if="ratio" class="doc-crop" :style="area">
          <button
            type="button"
            aria-label="移动裁剪区域"
            class="doc-move"
            :class="ui.nativeControl"
            @keydown="nudge($event, 'move')"
            @pointerdown.prevent="drag($event, 'move')"
          />
          <button
            v-for="(label, corner) in corners"
            :key="corner"
            type="button"
            :aria-label="label + '裁剪手柄'"
            :data-handle="corner"
            :class="ui.nativeControl"
            @keydown="nudge($event, corner)"
            @pointerdown.prevent="drag($event, corner)"
          />
        </div>
      </div>
    </div>
    <p>拖动四角裁剪，拖动框内移动。也可用方向键微调。</p>
    <footer>
      <button type="button" :class="ui.button" @click="crop = { ...fullCrop }">重置裁剪</button>
      <button type="button" :class="ui.button" @click="finish()">取消</button>
      <button
        type="button"
        :disabled="!ratio"
        :class="[ui.button, ui.primary]"
        @click="finish(crop)"
      >
        应用裁剪
      </button>
    </footer>
  </dialog>
</template>
<style scoped>
dialog {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(640px, 94vw);
  max-height: 92dvh;
  padding: 16px;
  border: none;
  border-radius: 12px;
  color: var(--doc-ink);
  background: var(--doc-surface);
  box-shadow: var(--doc-popover-shadow);
}
dialog::backdrop {
  background: #121a2c70;
}
header,
footer {
  display: flex;
  align-items: center;
  gap: 10px;
}
header {
  justify-content: space-between;
  margin-bottom: 12px;
  font-size: 15px;
}
footer button:first-child {
  margin-right: auto;
}
p {
  font-size: 12px;
  color: var(--doc-muted);
  margin: 12px 0;
}
.doc-preview {
  display: grid;
  place-items: center;
  padding: 18px;
  background: #e9edf3;
  border-radius: 8px;
  overflow: hidden;
}
.doc-stage {
  position: relative;
  user-select: none;
}
.doc-source {
  position: absolute;
  inset: 0;
  overflow: hidden;
}
.doc-source img {
  position: absolute;
  max-width: none;
  height: auto;
}
.doc-crop {
  position: absolute;
  box-shadow: 0 0 0 120vmax #0d172b88;
}
.doc-crop button {
  position: absolute;
  touch-action: none;
  appearance: none;
  padding: 0;
  border: 0;
  border-radius: 0;
  box-shadow: none;
}
.doc-move {
  inset: 0;
  cursor: move;
  background:
    linear-gradient(90deg, transparent calc(100% - 1px), #ffffffa0 1px) 0 0/33.3333% 100%,
    linear-gradient(transparent calc(100% - 1px), #ffffffa0 1px) 0 0/100% 33.3333%;
}
.doc-crop [data-handle] {
  width: 14px;
  height: 14px;
  border: 2px solid white;
  border-radius: 3px;
  background: var(--doc-accent);
  cursor: nwse-resize;
}
.doc-move:focus-visible {
  background-color: rgb(55 114 233 / 18%);
}
.doc-crop [data-handle]:focus-visible {
  background: var(--doc-ink);
}
[data-handle^='t'] {
  top: -7px;
}
[data-handle^='b'] {
  bottom: -7px;
}
[data-handle$='l'] {
  left: -7px;
}
[data-handle$='r'] {
  right: -7px;
}
.doc-crop :is([data-handle='tr'], [data-handle='bl']) {
  cursor: nesw-resize;
}
</style>
