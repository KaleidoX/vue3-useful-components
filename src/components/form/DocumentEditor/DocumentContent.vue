<script setup lang="ts">
import { computed, useId } from 'vue'
import { EditorContent, type Editor } from '@tiptap/vue-3'
import { cellTextCSS, zoneRules } from './tableAppearance'
import { chineseFonts, latinFonts, fontPair, fontStack, fontVariables } from './fonts'
import { bodyDefaults } from './defaults'
import { defaultStyleId, templateCSS, type Template } from './protocol'

const props = defineProps<{ editor: Editor; styles: Template[] }>()
const scope = 'doc-prose-' + useId()
// Format marks carry only explicit choices. The other script follows the live paragraph or cell.
const inlineRules = [
  ...chineseFonts.map((name) => `[data-font-family="${name}"]{--doc-chinese:${fontStack(name)}}`),
  ...latinFonts.map((name) => `[data-latin-font="${name}"]{--doc-latin:${fontStack(name)}}`)
]
  .map((rule) => `#${scope} .tiptap span${rule}`)
  .join('\n')
const rootFonts = fontVariables(bodyDefaults.css.fontFamily, bodyDefaults.latinFont)
const rules = computed(() =>
  props.styles
    .map((sample) => {
      const { tag, id } = sample
      const css = templateCSS(sample)
      const element = document.createElement('div')
      Object.assign(element.style, css)
      const text = /^(p|h[1-6])$/.test(tag)
      const prefix = text ? '--doc-' : '--doc-container-'
      if (sample.css.fontFamily)
        element.style.setProperty(prefix + 'chinese', fontStack(sample.css.fontFamily))
      if (sample.latinFont) element.style.setProperty(prefix + 'latin', fontStack(sample.latinFont))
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
        const marginTop = `var(--doc-container-before, ${element.style.marginTop || '0px'})`
        const marginBottom = `var(--doc-container-after, ${element.style.marginBottom || '0px'})`
        Object.assign(element.style, { marginTop, marginBottom })
        Object.assign(
          overrides.style,
          cellTextCSS({ ...sample.css, marginTop, marginBottom }, sample.latinFont)
        )
        for (const [script, field] of [
          ['chinese', 'fontFamily'],
          ['latin', 'latinFont']
        ] as const) {
          const property = '--doc-' + script
          const inherited = `var(--doc-container-${script}, ${element.style.getPropertyValue(property)})`
          element.style.setProperty(property, inherited)
          overrides.style.setProperty(property, `var(--cell-${field}, ${inherited})`)
        }
        element.style.fontFamily = overrides.style.fontFamily = fontPair
      }
      const extra = bodyRule
        ? `#${scope} .tiptap :is(td,th) p:is(${attr},:not([data-style])){${overrides.style.cssText}}
           #${scope} .tiptap :is(td,th,li,blockquote) p:is(${attr},:not([data-style])){text-indent:0;padding-inline-start:0;margin-inline:0}`
        : ''
      const target = `#${scope} .tiptap ${selector}${base ? ':is(' + attr + ',:not([data-style]))' : attr}`
      return (
        target +
        '{' +
        element.style.cssText +
        '}' +
        extra +
        (tag === 'table' ? zoneRules(target, sample.tableText) : '')
      )
    })
    .join('\n')
)
</script>
<template>
  <component :is="'style'">{{ inlineRules + '\n' + rules }}</component>
  <EditorContent
    :id="scope"
    class="doc-prose doc-grid-surface"
    :style="rootFonts"
    :editor="editor"
  />
</template>
<style scoped src="./prose.css"></style>
<style scoped src="./table.css"></style>
