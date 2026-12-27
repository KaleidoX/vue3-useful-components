<script setup lang="ts">
import ui from './controls.module.css'
import { inject, nextTick, ref } from 'vue'

export type ToolLayout = 'toolbar' | 'menu'
defineProps<{
  label: string
  icon?: string
  layout?: ToolLayout
  variant?: 'danger' | 'subtract'
}>()
const panel = inject('doc-command-panel', { settingInitialFocus: false })
const topLayer = ref(false)
const tip = ref<HTMLElement>()
const anchor = ref<DOMRect>()
const viewportHeight = ref(0)
function show(event: Event) {
  if (event.type === 'focus' && panel.settingInitialFocus) return
  topLayer.value = !!(event.currentTarget as HTMLElement).closest('[popover]')
  if (topLayer.value) nextTick(() => tip.value?.showPopover?.())
  viewportHeight.value = window.innerHeight
  anchor.value = (event.currentTarget as HTMLElement).getBoundingClientRect()
}
function hide() {
  anchor.value = undefined
}
</script>

<template>
  <button
    type="button"
    :class="[ui.button, 'doc-tool-button', layout === 'menu' && [ui.item, ui.menu]]"
    :data-variant="variant"
    :aria-label="label"
    @mouseenter="show"
    @focus="show"
    @mouseleave="hide"
    @blur="hide"
    @pointerdown="hide"
    @click="hide"
    @keydown.esc="hide"
  >
    <i v-if="icon" :class="[ui.icon, icon]" aria-hidden="true" />
    <slot />
    <Teleport to="body">
      <span
        v-if="anchor && !$attrs['aria-expanded']"
        ref="tip"
        class="doc-tool-tip"
        :popover="topLayer ? 'manual' : undefined"
        role="tooltip"
        :style="{
          '--anchor': anchor.left + anchor.width / 2 + 'px',
          top: (anchor.bottom + 40 > viewportHeight ? anchor.top - 36 : anchor.bottom + 6) + 'px'
        }"
        >{{ label }}</span
      >
    </Teleport>
  </button>
</template>

<style scoped>
.doc-tool-button {
  position: relative;
}
.doc-tool-button[data-variant]:enabled:hover {
  color: var(--doc-danger);
  background: var(--doc-danger-hover);
}
.doc-tool-button[data-variant='subtract']::after {
  content: '';
  position: absolute;
  bottom: 5px;
  right: 4px;
  width: 7px;
  height: 2px;
  background: var(--doc-danger);
  box-shadow: 0 0 0 1px var(--doc-surface);
}
/* Teleport renders outside the editor theme. */
.doc-tool-tip {
  margin: 0;
  inset: auto;
  border: 0;
  position: fixed;
  z-index: 3000;
  transform: translateX(clamp(6px - var(--anchor), -50%, 100vw - var(--anchor) - 100% - 6px));
  width: max-content;
  max-width: 152px;
  left: var(--anchor);
  padding: 5px 9px;
  border-radius: 4px;
  background: #252831;
  color: white;
  font:
    12px/1.5 system-ui,
    sans-serif;
  pointer-events: none;
  animation: appear 90ms 260ms both;
}
@keyframes appear {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
</style>
