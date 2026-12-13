<script setup lang="ts">
import { computed } from 'vue'
import { createReusableTemplate } from '@vueuse/core'
import { isInTable } from '@tiptap/pm/tables'
import type { Editor } from '@tiptap/vue-3'
import type { CustomTag, Template } from './protocol'
import ui from './controls.module.css'
import ToolButton from './ToolButton.vue'
import CommandPanel from './CommandPanel.vue'
import InsertTools from './InsertTools.vue'
import SelectionTools from './SelectionTools.vue'
import TextTools from './TextTools.vue'
import FormatTools from './FormatTools.vue'
import { styleOptions } from './selection'
import PageTools from './PageTools.vue'
import type { Paper, Margins } from './measure'
import StyleGallery from './StyleGallery.vue'
const [HistoryCommands, HistoryButtons] = createReusableTemplate()
const props = defineProps<{
  small: boolean
  editor: Editor
  styles: Template[]
  customTags?: CustomTag[]
  upload?: (file: File) => Promise<string>
}>()
const emit = defineEmits<{ manage: [style?: Template]; settings: [panel: 'paragraph' | 'table'] }>()

const edges = defineModel<Margins>('edges', { required: true })
const paper = defineModel<Paper>('paper', { required: true })
const table = computed(() => isInTable(props.editor.state))
const image = computed(() => props.editor.isActive('image'))
const code = computed(() => props.editor.isActive('codeBlock'))
const options = computed(() => styleOptions(props.editor, props.styles))
const objectStyles = computed(() =>
  options.value.filter((o) => o.s.tag === (image.value ? 'img' : code.value ? 'pre' : 'table'))
)
const textStyle = computed(
  () => options.value.find(({ active, targets }) => active && targets[0]?.node.isTextblock)?.s.css
)
</script>
<template>
  <header
    class="doc-toolbar-shell"
    aria-label="编辑工具栏"
    @mousedown="($event.target as Element).closest('button') && $event.preventDefault()"
  >
    <HistoryCommands
      ><div :class="[ui.group, 'doc-history']">
        <ToolButton
          label="撤销"
          icon="i-lucide:undo-2"
          :disabled="!editor.can().undo()"
          @click="editor.chain().focus().undo().run()"
        />
        <ToolButton
          label="重做"
          icon="i-lucide:redo-2"
          :disabled="!editor.can().redo()"
          @click="editor.chain().focus().redo().run()"
        />
        <span :class="ui.divider" /></div
    ></HistoryCommands>
    <div class="doc-top">
      <div class="doc-name"><slot name="title" /></div>

      <div class="doc-actions">
        <HistoryButtons v-if="small" /><CommandPanel
          label="视图"
          icon="i-lucide:panels-top-left"
          :editor="editor"
          ><PageTools :editor="editor" v-model:paper="paper" v-model:edges="edges" /></CommandPanel
        ><slot name="actions" />
      </div>
    </div>
    <div class="doc-toolbar">
      <div class="doc-commands">
        <HistoryButtons v-if="!small" />

        <template v-if="!image && !code && !table">
          <StyleGallery :editor="editor" :options="options" @manage="emit('manage', $event)" />
          <span :class="ui.divider" />
          <FormatTools :base="textStyle" class="doc-wide" section="font" :editor="editor" />
        </template>
        <StyleGallery
          v-else-if="objectStyles.length"
          :editor="editor"
          :options="objectStyles"
          @manage="emit('manage', $event)"
        />
        <template v-if="!image && !code">
          <TextTools :base="textStyle" :compact="small" :editor="editor" />
          <span :class="ui.divider"
        /></template>
        <div class="doc-strip">
          <template v-if="!image && !code && !table">
            <FormatTools
              :base="textStyle"
              class="doc-wide"
              section="paragraph"
              @paragraph="emit('settings', 'paragraph')"
              :editor="editor"
            />
            <CommandPanel
              :editor="editor"
              class="doc-narrow"
              label="更多格式"
              icon="i-lucide:ellipsis"
            >
              <template #default="{ dismiss }"
                ><FormatTools
                  :base="textStyle"
                  section="all"
                  :ink="small"
                  @paragraph="
                    () => {
                      dismiss()
                      emit('settings', 'paragraph')
                    }
                  "
                  :editor="editor" /></template
            ></CommandPanel>
          </template>
          <SelectionTools
            v-else
            :small="small"
            @settings="emit('settings', 'table')"
            :editor="editor"
            :table="table && !image && !code"
          />
          <CommandPanel v-if="!image && !code" label="快速插入" :editor="editor">
            <template #trigger
              ><i class="i-lucide:circle-plus doc-plus" /><span v-if="!table || !small"
                >插入</span
              ></template
            >
            <template #default="{ dismiss }"
              ><InsertTools
                :editor="editor"
                :upload="upload"
                :custom-tags="customTags"
                @done="dismiss"
            /></template>
          </CommandPanel>
        </div>
      </div>
    </div>
  </header>
</template>
<style scoped src="./toolbar.css"></style>
