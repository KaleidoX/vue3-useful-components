<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Attrs } from '@tiptap/pm/model'
import {
  baseLine,
  borderScopes,
  includesEdge,
  initialScope,
  scopeLine,
  setBorders,
  type Scope
} from './borders'
import ColorButton from './ColorButton.vue'
import LineSelector from './LineSelector.vue'
import ToolButton from './ToolButton.vue'
import ui from './controls.module.css'
const props = defineProps<{ attrs: Attrs }>()
const emit = defineEmits<{ patch: [attrs: Record<string, string | null>] }>()
const guides = defineModel<boolean>('guides', { required: true })
const paths = {
  top: 'M3 3H21',
  bottom: 'M3 21H21',
  left: 'M3 3V21',
  right: 'M21 3V21',
  inner: 'M12 3V21 M3 12H21'
}
const active = ref(initialScope(props.attrs))
const applied = ref<Record<string, string | null>>({})
const saved = computed(() => ({ ...props.attrs, ...applied.value }))
const pending = ref<string>()
const current = computed(() => scopeLine(saved.value, active.value))
const line = computed(
  () =>
    pending.value ||
    (current.value && current.value !== 'none' ? current.value : baseLine(saved.value))
)
const weight = computed(() => line.value.split(' ')[0]!.slice(0, -2))
const stroke = computed(() => line.value.split(' ')[1]!)
const color = computed(() => line.value.split(' ')[2]!)
const target = computed(() => (pending.value && active.value === 'none' ? 'all' : active.value))

// Before a range is explicitly selected the sample can still be directed to a
// different range. The preview and Confirm always consume the same patch.
let selected = false
function apply(scope: Scope, value: string) {
  applied.value = { ...applied.value, ...setBorders(scope, value) }
  active.value = scope
  pending.value = undefined
  emit('patch', applied.value)
}
function change(next: { weight?: string; stroke?: string; color?: string }) {
  const sample =
    (next.weight ?? weight.value) +
    'pt ' +
    (next.stroke ?? stroke.value) +
    ' ' +
    (next.color ?? color.value)
  if (selected) return apply(active.value, sample)
  pending.value = sample
  emit('patch', { ...applied.value, ...setBorders(target.value, sample) })
}
function paint(scope: Scope) {
  const sample = line.value
  if (scope === 'none' || pending.value) {
    selected = false
    return apply(scope, sample)
  }
  const existing = scopeLine(saved.value, scope)
  const remove = scope !== 'all' && scope === active.value && selected && existing !== 'none'
  selected = true
  if (remove) return apply(scope, 'none')
  if (!existing || existing === 'none') return apply(scope, sample)
  active.value = scope
}
</script>
<template>
  <div class="doc-border-card">
    <div class="doc-icons">
      <ToolButton
        v-for="(label, scope) in borderScopes"
        :key="scope"
        :label="label"
        :aria-pressed="target === scope && (scope === 'none' || !!pending || current !== 'none')"
        @click="paint(scope)"
      >
        <svg
          viewBox="0 0 24 24"
          width="19"
          height="19"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          aria-hidden="true"
        >
          <path d="M3 3H21V21H3Z M12 3V21 M3 12H21" stroke-dasharray="3 2" opacity=".32" />
          <template v-for="(path, edge) in paths" :key="edge">
            <path v-if="includesEdge(scope, edge)" :d="path" />
          </template></svg
      ></ToolButton>
    </div>
    <label
      ><input
        :class="ui.nativeControl"
        type="checkbox"
        v-model="guides"
      />无边框部分，显示虚线</label
    >
    <div :class="[ui.group, 'doc-pen']">
      <ColorButton
        label="边框颜色"
        kind="border"
        :value="color"
        @change="change({ color: $event })"
      />
      <LineSelector label="边框线宽" weight :value="weight" @change="change({ weight: $event })" />
      <LineSelector label="边框线型" :value="stroke" @change="change({ stroke: $event })" />
    </div>
  </div>
  <small
    >当前为{{ borderScopes[target]
    }}{{
      !pending && current === 'none' ? '（已清除）' : ''
    }}。选择范围后调整样线，确认后应用。再次点击已选的外框、内框或单边可清除。</small
  >
</template>
<style scoped>
.doc-border-card {
  padding: 8px;
  border: 1px solid var(--doc-line);
  border-radius: 8px;
  background: var(--doc-surface);
  display: grid;
  gap: 8px;
}
.doc-icons {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 6px 10px;
}
.doc-icons button {
  height: 32px;
}
label {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 3px;
}
.doc-pen {
  border-top: 1px solid var(--doc-line);
  justify-content: space-between;
  padding-top: 6px;
}
small {
  color: var(--doc-muted);
  font-size: 12px;
}
</style>
