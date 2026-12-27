<script setup lang="ts">
import { computed, ref, nextTick } from 'vue'
import { type Template, templateCSS } from './protocol'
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
const name = ref(props.initial.label)
function save() {
  const style = {
    ...props.initial,
    label: name.value.trim(),
    latinFont: latinFont.value,
    css: { ...draft.value }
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
    :disabled="!name.trim() || (initial.userDefined && duplicate)"
    @cancel="emit('cancel')"
    @close="emit('close')"
    @confirm="save"
  >
    <template #preview
      ><div :class="ui.preview">
        <small>这是一段正文</small>
        <div :style="[preview, spacing]">Aa 123 样式示例文本</div>
        <small>这是一段正文</small>
      </div></template
    >
    <label
      >名称<input
        :class="ui.field"
        :disabled="!initial.userDefined"
        v-model="name"
        maxlength="32"
        required
    /></label>
    <small v-if="initial.userDefined && duplicate" role="alert">同类样式中已有此名称</small>
    <strong>常规</strong>
    <CharacterFields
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
        {{ initial.userDefined ? '确认删除' : '确认还原' }}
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
        {{ initial.userDefined ? '删除样式' : '还原样式' }}
      </button></template
    >
  </DocumentSettingsPanel>
</template>
<style scoped>
small {
  color: var(--doc-muted);
}
label {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr);
  align-items: center;
}
</style>
