<script setup lang="ts">
import { computed, ref } from 'vue'
import { horizontal, vertical as verticalOptions } from './tableAppearance'
import ToolButton from './ToolButton.vue'
import FloatingPanel from './FloatingPanel.vue'
import ui from './controls.module.css'
const props = defineProps<{
  vertical?: boolean
  label: string
  value?: string
  effective?: string
  inherit: string
  mixed?: boolean
}>()
const emit = defineEmits<{ change: [value?: string] }>()
const open = ref(false)
const icons: Record<string, string> = {
  left: 'i-lucide:align-left',
  right: 'i-lucide:align-right',
  center: 'i-lucide:align-center',
  justify: 'i-lucide:align-justify',
  top: 'i-lucide:arrow-up-to-line',
  middle: 'i-lucide:fold-vertical',
  bottom: 'i-lucide:arrow-down-to-line'
}
const options = computed<Record<string, string>>(() =>
  props.vertical ? verticalOptions : horizontal
)
const current = computed(
  () => props.value || props.effective || (props.vertical ? 'middle' : 'left')
)
function select(value?: string) {
  open.value = false
  emit('change', value)
}
</script>
<template>
  <div>
    <ToolButton :label="label" :icon="icons[current]" :aria-expanded="open" @click="open = !open"
      ><slot :name-of="mixed ? '混合' : options[current]" /><i class="i-lucide:chevron-down"
    /></ToolButton>
    <FloatingPanel v-if="open" :aria-label="label + '菜单'" @close="open = false">
      <button
        type="button"
        v-for="(title, key) in options"
        :key="key"
        :class="[ui.button, ui.item]"
        :aria-pressed="!mixed && current === key"
        @click="select(key)"
      >
        <i :class="[ui.icon, icons[key]]" />{{ title
        }}<i v-if="!mixed && current === key" class="i-lucide:check doc-check" />
      </button>
      <button
        type="button"
        :disabled="!mixed && !value"
        :class="[ui.button, ui.item, 'doc-clear']"
        @click="select()"
      >
        {{ inherit }}
      </button>
    </FloatingPanel>
  </div>
</template>
<style scoped>
.doc-clear {
  border-top: 1px solid var(--doc-line);
}
.doc-check {
  margin-left: auto;
}
</style>
