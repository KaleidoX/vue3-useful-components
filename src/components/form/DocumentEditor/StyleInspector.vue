<script setup lang="ts">
import { computed, ref, nextTick } from 'vue'
import { type Template, templateCSS } from './protocol'
import TableText from './TableText.vue'
import TablePreview from './TablePreview.vue'
import type { Zone } from './tableAppearance'
import CharacterFields from './CharacterFields.vue'
import DocumentSettingsPanel from './DocumentSettingsPanel.vue'
import ParagraphFields from './ParagraphFields.vue'
import ParagraphSpacing from './ParagraphSpacing.vue'
import ui from './controls.module.css'
const props = defineProps<{ initial: Template; styles: Template[]; canReset: boolean }>()
const emit = defineEmits<{ cancel: []; close: []; save: [style: Template]; remove: [] }>()
const draft = ref({ ...props.initial.css })
const paragraph = /^(p|h[1-6])$/.test(props.initial.tag)
const container = !paragraph && !['pre', 'img', 'hr'].includes(props.initial.tag)
const spacing = ref({ ...props.initial.paragraphSpacing })
const latinFont = ref(props.initial.latinFont)
const preview = computed(() => templateCSS({ css: draft.value, latinFont: latinFont.value }))
const table = props.initial.tag === 'table'
const section = ref<'table' | Zone>('table')
const tableText = ref({ ...props.initial.tableText })
const tableBody = computed(() => {
  const body = props.styles.find((s) => s.tag === 'p' && s.id === 'body')!
  return { ...body, css: { ...body.css, ...spacing.value } }
})
function patchTable(values: Record<string, string | null>) {
  for (const [key, value] of Object.entries(values)) {
    if (value === null) delete tableText.value[key]
    else tableText.value[key] = value
  }
}
const name = ref(props.initial.label)
function save() {
  const style = {
    ...props.initial,
    label: name.value.trim(),
    latinFont: latinFont.value,
    css: { ...draft.value }
  }
  if (table) {
    if (Object.keys(tableText.value).length) style.tableText = tableText.value
    else delete style.tableText
  }
  if (container) {
    const { marginTop, marginBottom } = spacing.value
    if (marginTop == null && marginBottom == null) delete style.paragraphSpacing
    else style.paragraphSpacing = { marginTop, marginBottom }
  }
  emit('save', style)
}
const creating = !props.styles.some((s) => s.id === props.initial.id && s.tag === props.initial.tag)
const duplicate = computed(() =>
  props.styles.some(
    (s) => s.tag === props.initial.tag && s.id !== props.initial.id && s.label === name.value.trim()
  )
)
const removing = ref(false)
function showRemove() {
  removing.value = true
  nextTick(() => confirmButton.value?.focus())
}
const confirmButton = ref<HTMLButtonElement>()
</script>
<template>
  <DocumentSettingsPanel
    :title="creating ? '新建样式' : '修改样式'"
    back
    :section="section"
    :disabled="!name.trim() || (initial.userDefined && duplicate)"
    @cancel="emit('cancel')"
    @close="emit('close')"
    @confirm="save"
  >
    <template v-if="table" #navigation>
      <div class="doc-zones">
        <button
          v-for="(label, key) in { table: '整表', head: '表头', body: '表中正文' }"
          :key="key"
          type="button"
          :class="ui.button"
          :aria-pressed="section === key"
          @click="section = key"
        >
          {{ label }}
        </button>
      </div>
    </template>
    <template #preview>
      <TablePreview v-if="table" :attrs="tableText" :body="tableBody" :guides="false" />
      <div v-else :class="ui.preview">
        <small>上一段正文</small>
        <div :style="[preview, spacing]">项目实施方案 ABC 2026<br />中西文混排效果预览</div>
        <small>这是一段正文</small>
      </div></template
    >
    <TableText
      v-if="section !== 'table'"
      :key="section"
      :zone="section"
      :attrs="tableText"
      :body="tableBody"
      @patch="patchTable"
    />
    <template v-else>
      <label :class="ui.panelLabel"
        >名称<input
          :class="ui.field"
          :disabled="!initial.userDefined"
          v-model="name"
          maxlength="32"
          required
      /></label>
      <small v-if="initial.userDefined && duplicate" role="alert">同类样式中已有此名称</small>
      <strong v-if="!table">常规</strong>
      <CharacterFields
        v-if="!table"
        :draft="draft"
        :latin-font="latinFont"
        prefix="样式"
        @patch="Object.assign(draft, $event)"
        @latin="latinFont = $event"
      />
      <ParagraphFields v-if="paragraph" :value="draft" @patch="Object.assign(draft, $event)" />
      <template v-else-if="container">
        <strong>内部正文段落间距</strong>
        <ParagraphSpacing :value="spacing" @patch="Object.assign(spacing, $event)" />
        <small>留空时继承上级设置。单独设置的段落间距优先。</small>
      </template>
    </template>
    <small>{{
      creating ? '创建后可从样式列表套用。' : '确认后应用到所有使用此样式的内容。'
    }}</small>
    <div v-if="removing">
      <p>
        {{
          initial.userDefined
            ? '删除后，使用该样式的段落将恢复默认样式。'
            : '恢复此样式的原始设置？'
        }}
      </p>
      <button
        ref="confirmButton"
        type="button"
        :class="[ui.button, ui.danger]"
        @click="emit('remove')"
      >
        {{ initial.userDefined ? '确认删除' : '确认恢复默认' }}
      </button>
      <button type="button" :class="ui.button" @click="removing = false">保留</button>
    </div>
    <template #extra
      ><button
        v-if="!creating && canReset"
        type="button"
        :class="[ui.button, ui.danger]"
        @click="showRemove"
      >
        {{ initial.userDefined ? '删除样式' : '恢复默认' }}
      </button></template
    >
  </DocumentSettingsPanel>
</template>
<style scoped>
.doc-zones {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
}
small {
  color: var(--doc-muted);
}
</style>
