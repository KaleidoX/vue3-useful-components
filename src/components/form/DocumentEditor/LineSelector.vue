<script setup lang="ts">
import { computed, ref } from 'vue'
import { strokes, weights, sample, type Stroke } from './lineStyles'
import FloatingPanel from './FloatingPanel.vue'
import ui from './controls.module.css'
const props = defineProps<{ label: string; value: string; weight?: boolean; disabled?: boolean }>()
const emit = defineEmits<{ change: [value: string] }>()
const open = ref(false)
const options = computed(() => (props.weight ? weights : Object.keys(strokes)))
const labelOf = (n: string) => (props.weight ? n + ' 磅' : strokes[n as Stroke])
function choose(n: string) {
  open.value = false
  emit('change', n)
}
</script>
<template>
  <div class="doc-lines">
    <button
      type="button"
      :class="ui.button"
      :aria-label="label"
      :aria-expanded="open"
      :title="labelOf(value)"
      :disabled="disabled"
      @click="open = !open"
    >
      <template v-if="weight">{{ labelOf(value) }}</template><span
        v-else
        :style="sample(value, '1')"
      /><i class="i-lucide:chevron-down" />
    </button>
    <FloatingPanel
      class="doc-line-options"
      v-if="open"
      :aria-label="label + '选项'"
      @close="open = false"
    >
      <button
        type="button"
        :class="[ui.button, ui.item]"
        v-for="n in options"
        :key="n"
        :aria-label="labelOf(n)"
        :aria-pressed="n === value"
        :title="labelOf(n)"
        @click="choose(n)"
      >
        <i :class="{ 'i-lucide:check': n === value }" /><template v-if="weight">{{
          labelOf(n)
        }}</template
        ><span :style="sample(weight ? 'solid' : n, weight ? n : '1')" />
      </button>
    </FloatingPanel>
  </div>
</template>
<style scoped>
.doc-line-options {
  min-width: 152px;
}
.doc-lines > button {
  width: 100%;
  justify-content: space-between;
}
.doc-lines span {
  width: 54px;
  display: block;
  color: #525f72;
}
.doc-lines i {
  width: 14px;
  font-size: 12px;
}
.doc-lines button[aria-pressed] span {
  width: 72px;
}
</style>
