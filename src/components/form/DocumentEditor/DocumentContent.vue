<script setup lang="ts">
import { computed, useId } from 'vue'
import { EditorContent, type Editor } from '@tiptap/vue-3'
import { cellTextCSS } from './tableAppearance'
import { defaultStyleId, templateCSS, type Template } from './protocol'

const props = defineProps<{ editor: Editor; styles: Template[] }>()
const scope = 'doc-prose-' + useId()
const rules = computed(() =>
  props.styles
    .map((sample) => {
      const { tag, id } = sample
      const css = templateCSS(sample)
      const element = document.createElement('div')
      Object.assign(element.style, css)
      const selector = tag === 'img' ? 'figure' : tag
      const base = defaultStyleId(tag) === id
      const spacing = sample.paragraphSpacing
      if (spacing?.marginTop != null)
        element.style.setProperty('--doc-container-before', String(spacing.marginTop))
      if (spacing?.marginBottom != null)
        element.style.setProperty('--doc-container-after', String(spacing.marginBottom))
      const attr = '[data-style=' + JSON.stringify(id) + ']'
      const bodyRule = tag === 'p' && id === 'body'
      const overrides = document.createElement('div')
      if (bodyRule) {
        const marginTop = `var(--doc-container-before, ${element.style.marginTop || 'var(--doc-before)'})`
        const marginBottom = `var(--doc-container-after, ${element.style.marginBottom || 'var(--doc-after)'})`
        Object.assign(element.style, { marginTop, marginBottom })
        Object.assign(
          overrides.style,
          cellTextCSS({ ...sample.css, marginTop, marginBottom }, sample.latinFont)
        )
      }
      const extra = bodyRule
        ? `#${scope} .tiptap :is(td,th) p:is(${attr},:not([data-style])){${overrides.style.cssText}}`
        : ''
      return (
        `#${scope} .tiptap ${selector}${base ? ':is(' + attr + ',:not([data-style]))' : attr}{${element.style.cssText}}` +
        extra
      )
    })
    .join('\n')
)
</script>
<template>
  <component :is="'style'">{{ rules }}</component>
  <EditorContent :id="scope" class="doc-prose" :editor="editor" />
</template>
<style scoped src="./prose.css"></style>
