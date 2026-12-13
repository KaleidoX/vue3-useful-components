<script setup lang="ts">
import { ref } from 'vue'
import ui from './controls.module.css'
const props = defineProps<{
  label: string
  value?: string
  placeholder?: string
  apply: (value: string) => boolean
}>()
const emit = defineEmits<{ close: [] }>()
const draft = ref(props.value || '')
const error = ref(false)
function save(value: string) {
  if (props.apply(value.trim())) emit('close')
  else error.value = true
}
</script>
<template>
  <form class="doc-entry" @submit.prevent="save(draft)">
    <label
      >{{ label
      }}<input data-initial v-model="draft" :class="ui.field" :placeholder="placeholder" required
    /></label>
    <span v-if="error" role="alert">请检查输入内容</span>
    <div>
      <button type="button" v-if="value" :class="ui.button" @click="save('')">移除</button>
      <button type="button" :class="ui.button" @click="emit('close')">取消</button>
      <button :class="[ui.button, ui.primary]" type="submit">确定</button>
    </div>
  </form>
</template>
<style scoped>
.doc-entry {
  width: min(260px, 76cqi);
  padding: 8px;
  display: grid;
  gap: 12px;
}
.doc-entry label {
  display: grid;
  gap: 6px;
}
.doc-entry div {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}
.doc-entry span {
  color: var(--doc-danger);
}
</style>
