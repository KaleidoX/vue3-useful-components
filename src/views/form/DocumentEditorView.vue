<script setup lang="ts">
import { ref } from 'vue'
import ToolButton from '@/components/form/DocumentEditor/ToolButton.vue'
import DocumentEditor from '@/components/form/DocumentEditor/DocumentEditor.vue'
import type { CustomTag, Template } from '@/components/form/DocumentEditor/protocol'
const tags: CustomTag[] = [
  {
    tag: 'doc-note',
    label: '提示块',
    allow: ['p', 'ul', 'ol'],
    styles: [
      {
        tag: 'doc-note',
        id: 'tip',
        label: '提示',
        css: {
          display: 'block',
          padding: '8px 20px',
          background: '#e8f6f1',
          borderLeft: '3px solid #188574'
        }
      },
      {
        tag: 'doc-note',
        id: 'warning',
        label: '注意',
        css: {
          display: 'block',
          padding: '8px 20px',
          background: '#fff4d9',
          borderLeft: '3px solid #e49e31'
        }
      }
    ]
  }
]
const initial =
  '<p data-style="document-title">城市漫步计划</p><p data-style="lead">沿着河岸走一段，记录沿途的建筑、树木与街巷。</p><h1>出发前</h1><doc-note data-style="tip"><p>集合时间为周六上午九点，请带好水和速写本。</p></doc-note><h1>路线安排</h1><table data-caption="表 1  路线安排" data-head-font-family="宋体" data-head-latin-font="Times New Roman" data-head-font-size="14px" data-head-font-weight="700" data-head-text-align="center" data-head-line-height="1" data-body-font-family="宋体" data-body-latin-font="Times New Roman" data-body-font-size="14px" data-body-text-align="left" data-body-line-height="1"><tr><th>时间</th><th>地点</th><th>活动</th></tr><tr><td>09:00</td><td>旧码头</td><td>集合</td></tr><tr><td>10:30</td><td>河畔公园</td><td>写生</td></tr></table><h1>观察笔记</h1><p>在这里写下今天的发现。</p>'
const styles = ref<Template[]>([])
const html = ref(initial),
  key = ref(0)
const source = ref<HTMLDialogElement>()
function rebuild() {
  key.value++
  source.value?.close()
}
function upload(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}
</script>
<template>
  <div class="doc-demo">
    <DocumentEditor
      :key="key"
      v-model="html"
      v-model:styles="styles"
      :custom-tags="tags"
      :upload="upload"
    >
      <template #title="{ title }">
        <div class="doc-titlebar">
          <RouterLink class="doc-back" to="/home" aria-label="返回组件列表" title="返回组件列表"
            ><i class="i-lucide:arrow-left"
          /></RouterLink>
          <span class="doc-file"><i class="i-lucide:file-text" /></span>
          <strong>{{ title || '未命名文档' }}</strong>
        </div></template
      ><template #actions>
        <ToolButton label="查看 HTML" icon="i-lucide:code-xml" @click="source?.showModal()"
          >HTML</ToolButton
        >
      </template>
    </DocumentEditor>
    <dialog ref="source" aria-label="文档协议">
      <div class="doc-titlebar">
        <strong>文档协议 · HTML</strong
        ><button type="button" class="doc-close" @click="rebuild">从 HTML 重建</button
        ><button type="button" class="doc-close" aria-label="关闭" @click="source?.close()">
          <i class="i-lucide:x" />
        </button>
      </div>
      <pre>{{ html }}</pre>
    </dialog>
  </div>
</template>
<style scoped>
.doc-demo {
  --doc-height: 100%;
  color-scheme: light;
  height: 100dvh;
  background: #fff;
}
.doc-titlebar {
  display: flex;
  align-items: center;
  gap: 7px;
  height: 34px;
  min-width: 0;
  color: #202534;
  font-size: 14px;
}
.doc-titlebar strong {
  font-size: 14px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-right: auto;
  font-weight: 600;
}
.doc-titlebar i {
  font-size: 17px;
}
.doc-file {
  display: grid;
  place-items: center;
  background: #3165ed;
  color: white;
  border-radius: 6px;
  min-width: 22px;
  height: 24px;
}
.doc-file i {
  font-size: 16px;
}
.doc-close,
.doc-back {
  color: #475064;
  background: transparent;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 0;
  box-shadow: none;
  cursor: pointer;
  border-radius: 6px;
  padding: 6px;
  font: inherit;
  white-space: nowrap;
}
@media (forced-colors: none) {
  .doc-close:focus,
  .doc-back:focus {
    outline: none;
  }
}
.doc-close:is(:hover, :focus-visible),
.doc-back:is(:hover, :focus-visible) {
  background: #f0f3fa;
}
dialog .doc-titlebar {
  padding: 6px 12px;
  height: 42px;
}
dialog {
  margin: auto;
  border: none;
  border-radius: 12px;
  padding: 0;
  width: min(760px, 92vw);
  color: #303952;
}
dialog::backdrop {
  background: #101c3540;
}
@container doc-editor (max-width: 650px) {
  .doc-titlebar {
    padding: 0 8px;
    gap: 5px;
  }
}
pre {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font-size: 13px;
  padding: 16px;
  margin: 0;
  line-height: 1.7;
  max-height: 60vh;
  overflow: auto;
  background: #f2f5f8;
}
</style>
