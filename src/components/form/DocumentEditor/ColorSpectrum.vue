<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { hex } from './colors'
import ui from './controls.module.css'
const props = defineProps<{ value: string }>()
const emit = defineEmits<{ change: [color: string] }>()
const hue = ref(0),
  saturation = ref(0),
  brightness = ref(1)
let sent = ''
watch(
  () => props.value,
  (v) => {
    const rgb = hex(v)
    if (!rgb || rgb === sent) return
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(rgb.slice(i, i + 2), 16) / 255) as [
      number,
      number,
      number
    ]
    const max = Math.max(r, g, b),
      range = max - Math.min(r, g, b)
    brightness.value = max
    saturation.value = max ? range / max : 0
    if (range)
      hue.value =
        ((max === r ? (g - b) / range : max === g ? 2 + (b - r) / range : 4 + (r - g) / range) +
          6) %
        6
  },
  { immediate: true }
)
const marker = computed(() => {
  const radians = (hue.value * Math.PI) / 3
  return {
    left: 50 + Math.sin(radians) * 50 * saturation.value + '%',
    top: 50 - Math.cos(radians) * 50 * saturation.value + '%'
  }
})
function adjust(e: Event) {
  brightness.value = Number((e.target as HTMLInputElement).value)
  update()
}
function update() {
  const channel = (n: number) => {
    const k = (n + hue.value) % 6
    const ratio = 1 - saturation.value * Math.max(0, Math.min(k, 4 - k, 1))
    return Math.round(255 * brightness.value * ratio)
      .toString(16)
      .padStart(2, '0')
  }
  sent = '#' + [0, 4, 2].map(channel).join('')
  emit('change', sent)
}
function pick(e: PointerEvent) {
  const el = e.currentTarget as HTMLElement
  if (e.type === 'pointerdown') el.setPointerCapture(e.pointerId)
  else if (!el.hasPointerCapture(e.pointerId)) return
  const box = el.getBoundingClientRect()
  const x = (e.clientX - box.left) / box.width - 0.5,
    y = (e.clientY - box.top) / box.height - 0.5
  saturation.value = Math.min(1, Math.hypot(x, y) * 2)
  hue.value = ((Math.atan2(x, -y) * 3) / Math.PI + 6) % 6
  update()
}
</script>
<template>
  <div class="doc-spectrum">
    <div class="doc-wheel" @pointerdown.prevent="pick" @pointermove="pick">
      <div :style="{ opacity: 1 - brightness }" />
      <i :style="marker" />
    </div>
    <input
      :class="ui.nativeControl"
      type="range"
      aria-label="明度"
      min="0"
      max="1"
      step="0.001"
      :value="brightness"
      @input="adjust"
    />
  </div>
</template>
<style scoped>
.doc-spectrum {
  display: grid;
  gap: 8px;
  align-content: center;
  padding-inline: 4px;
}
.doc-wheel {
  position: relative;
  border-radius: 50%;
  touch-action: none;
  cursor: crosshair;
  aspect-ratio: 1;
  background:
    radial-gradient(closest-side, white, transparent),
    conic-gradient(red, #ff0, lime, cyan, blue, magenta, red);
}
.doc-wheel div {
  position: absolute;
  inset: 0;
  background: black;
  border-radius: 50%;
}
.doc-wheel i {
  display: block;
  width: 9px;
  height: 9px;
  position: absolute;
  transform: translate(-50%, -50%);
  border: 2px solid white;
  box-shadow: 0 0 2px black;
  border-radius: 50%;
}
.doc-spectrum input {
  width: 100%;
  min-width: 0;
  accent-color: var(--doc-ink);
}
</style>
