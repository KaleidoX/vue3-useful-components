<template>
  <Milkdown />
</template>

<script lang="ts" setup>
import { Milkdown, useEditor } from '@milkdown/vue'
import { listener, listenerCtx } from '@milkdown/kit/plugin/listener'
import { Editor, rootCtx, defaultValueCtx } from '@milkdown/kit/core'
import { commonmark } from '@milkdown/kit/preset/commonmark'
import { replaceAll } from '@milkdown/kit/utils'
import { Crepe } from '@milkdown/crepe'

const props = defineProps<{
  modelValue?: string
  simple?: boolean
}>()
const emit = defineEmits<{
  ready: [editor: unknown]
  'update:modelValue': [value: string]
}>()

const { get, loading } = useEditor((root) => {
  if (props.simple) {
    return Editor.make()
      .config((ctx) => {
        ctx.set(rootCtx, root)
        ctx.set(defaultValueCtx, props.modelValue || '')
        ctx.get(listenerCtx).markdownUpdated((_ctx, markdown: string) => {
          emit('update:modelValue', markdown)
        })
      })
      .use(commonmark)
      .use(listener)
  }
  const crepe = new Crepe({
    root,
    defaultValue: props.modelValue || ''
  })
  crepe.on((api) => {
    api.markdownUpdated((_ctx, markdown: string) => {
      emit('update:modelValue', markdown)
    })
  })
  return crepe
})

// simple 模式下是 Editor 实例，非 simple 模式是 Crepe（需取其 editor 属性）
function getEditorInstance(): Editor | null {
  const instance = get()
  if (!instance) return null
  return instance instanceof Crepe ? instance.editor : (instance as Editor)
}

watch(loading, (isLoading) => {
  if (!isLoading) emit('ready', get())
})

watch(
  () => props.modelValue,
  (value) => {
    const editor = getEditorInstance()
    if (!editor) return
    // defaultValueCtx 只在创建时被读取，用于更新内容需走 replaceAll 命令
    editor.action(replaceAll(value ?? ''))
  }
)

defineExpose({
  getEditor: () => getEditorInstance(),
  clearContent: () => {
    getEditorInstance()?.action(replaceAll(''))
  }
})

onUnmounted(() => {
  get()?.destroy()
})
</script>
