<script setup lang="ts">
import { computed, useId } from 'vue'
import { EditorContent, type Editor } from '@tiptap/vue-3'
import { cellTextCSS } from './tableAppearance'
import { templateCSS, type Template } from './protocol'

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
      const base = (tag === 'p' && id === 'body') || (/^h[1-6]$/.test(tag) && id === 'title')
      const attr = '[data-style=' + JSON.stringify(id) + ']'
      const bodyRule = tag === 'p' && id === 'body'
      const overrides = document.createElement('div')
      if (bodyRule) Object.assign(overrides.style, cellTextCSS(sample.css, sample.latinFont))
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
