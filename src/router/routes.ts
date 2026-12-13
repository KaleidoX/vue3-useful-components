import type { RouteMeta, RouteRecordRaw } from 'vue-router'

import type { EditorCapabilityMeta } from './editorCapabilities'

export interface PreviewRouteGroup {
  key: string
  path: string
  label: string
  description: string
  children: RouteRecordRaw[]
}

const routeMeta = (
  title: string,
  description?: string,
  editorCapability?: EditorCapabilityMeta
): RouteMeta => ({
  title,
  ...(description ? { description } : {}),
  inHomeLayout: true,
  ...(editorCapability ? { editorCapability } : {})
})

const checkedAt = '2026-09-04'

export const previewRouteGroups: PreviewRouteGroup[] = [
  {
    key: 'form',
    path: 'form',
    label: '表单编辑',
    description: '富文本与编辑器能力统一归类，适合直接在右侧预览交互效果。',
    children: [
      {
        path: 'comparison',
        name: 'FormEditorComparison',
        component: () => import('@/views/form/EditorComparisonView.vue'),
        meta: routeMeta('编辑器能力对比', '集中查看表格合并、数据格式、许可证与维护状态。')
      },
      {
        path: 'conversion',
        name: 'FormEditorConversion',
        component: () => import('@/views/form/EditorConversionView.vue'),
        meta: routeMeta('格式转换')
      },
      {
        path: 'editor-sheetjs',
        name: 'FormEditorSheetJS',
        component: () => import('@/views/form/EditorSheetJSView.vue'),
        meta: routeMeta('SheetJS电子表格', undefined, {
          kind: 'spreadsheet',
          contentFormat: 'workbook',
          mergeSupport: 'unsupported',
          persistence: 'unsupported',
          maintenance: 'limited',
          maintenanceCheckedAt: checkedAt,
          license: 'Apache-2.0',
          staticDeployment: true,
          notes: '当前页面只解析与展示文件，不可编辑合并。'
        })
      },
      {
        path: 'editor-univer-sheet',
        name: 'FormEditorUniverSheet',
        component: () => import('@/views/form/EditorUniverView.vue'),
        meta: routeMeta('Univer电子表格', undefined, {
          kind: 'spreadsheet',
          contentFormat: 'workbook',
          mergeSupport: 'built-in',
          persistence: 'round-trip',
          maintenance: 'active',
          maintenanceCheckedAt: checkedAt,
          license: 'Apache-2.0',
          staticDeployment: true,
          notes: '工作簿 JSON 回读已验证；合并仅保留左上角内容。'
        })
      },
      {
        path: 'editor-univer-doc',
        name: 'FormEditorUniverDoc',
        component: () => import('@/views/form/EditorUniverDocView.vue'),
        meta: routeMeta('Univer文档', undefined, {
          kind: 'document',
          contentFormat: 'json',
          mergeSupport: 'unsupported',
          persistence: 'unsupported',
          maintenance: 'active',
          maintenanceCheckedAt: checkedAt,
          license: 'Apache-2.0',
          staticDeployment: true,
          notes: '当前文档预设没有表格合并操作。'
        })
      },
      {
        path: 'editor-umo',
        name: 'FormEditorUmoEditor',
        component: () => import('@/views/form/EditorUmoEditorView.vue'),
        meta: routeMeta('Umo编辑器', undefined, {
          kind: 'document',
          contentFormat: 'html',
          mergeSupport: 'built-in',
          persistence: 'round-trip',
          maintenance: 'active',
          maintenanceCheckedAt: checkedAt,
          license: 'MIT',
          staticDeployment: true,
          notes: 'HTML 回读已验证；拆分后合并内容保留在首格。'
        })
      },
      {
        path: 'editor-canvas',
        name: 'FormEditorCanvasEditor',
        component: () => import('@/views/form/EditorCanvasEditorView.vue'),
        meta: routeMeta('Canvas编辑器', '基于 Canvas 渲染的富文本编辑器，支持分页模式。', {
          kind: 'document',
          contentFormat: 'json',
          mergeSupport: 'built-in',
          persistence: 'round-trip',
          maintenance: 'active',
          maintenanceCheckedAt: checkedAt,
          license: 'MIT',
          staticDeployment: true,
          notes: 'JSON 回读已验证；拆分后合并内容保留在首格。'
        })
      },
      {
        path: 'editor-slate',
        name: 'FormEditorSlate',
        component: () => import('@/views/form/EditorSlateView.vue'),
        meta: routeMeta(
          'Slate编辑器',
          '高度可定制的富文本编辑器框架，slate-vue3 提供 Vue3 绑定。',
          {
            kind: 'rich-text',
            contentFormat: 'json',
            mergeSupport: 'experimental',
            persistence: 'round-trip',
            maintenance: 'limited',
            maintenanceCheckedAt: checkedAt,
            license: 'MIT',
            staticDeployment: true,
            notes: '自定义 JSON span/hidden-cell 模型；合并、拆分、重建与单批次撤销重做已验证。'
          }
        )
      },
      {
        path: 'editor-ckeditor5',
        name: 'FormEditorCKEditor5',
        component: () => import('@/views/form/EditorCKEditor5View.vue'),
        meta: routeMeta('CKEditor5编辑器', undefined, {
          kind: 'rich-text',
          contentFormat: 'html',
          mergeSupport: 'official-extension',
          persistence: 'round-trip',
          maintenance: 'active',
          maintenanceCheckedAt: checkedAt,
          license: 'GPL-2.0-or-later / commercial',
          staticDeployment: true,
          notes: '官方 Table 插件已启用；HTML 回读已验证，拆分后内容集中在首格。'
        })
      },
      {
        path: 'editor-blocknote',
        name: 'FormEditorBlockNote',
        component: () => import('@/views/form/EditorBlockNoteView.vue'),
        meta: routeMeta('BlockNote编辑器', '在 Vue 页面中隔离挂载官方 React 编辑器子树。', {
          kind: 'block',
          contentFormat: 'json',
          mergeSupport: 'built-in',
          persistence: 'round-trip',
          maintenance: 'active',
          maintenanceCheckedAt: checkedAt,
          license: 'MPL-2.0',
          staticDeployment: true,
          notes: '已启用 tables.splitCells 与公开 TableHandles 扩展；JSON 合并、重建与拆分闭环已覆盖。'
        })
      },
      {
        path: 'editor-editorjs',
        name: 'FormEditorEditorJs',
        component: () => import('@/views/form/EditorEditorJsView.vue'),
        meta: routeMeta('EditorJS编辑器', undefined, {
          kind: 'block',
          contentFormat: 'json',
          mergeSupport: 'unsupported',
          persistence: 'unsupported',
          maintenance: 'active',
          maintenanceCheckedAt: checkedAt,
          license: 'Apache-2.0',
          staticDeployment: true,
          notes: '表格块不表达 rowspan/colspan。'
        })
      },
      {
        path: 'editor-jodit',
        name: 'FormEditorJodit',
        component: () => import('@/views/form/EditorJoditView.vue'),
        meta: routeMeta('Jodit编辑器', '直接封装持续维护的 Jodit Core，不依赖 Vue wrapper。', {
          kind: 'rich-text',
          contentFormat: 'html',
          mergeSupport: 'built-in',
          persistence: 'round-trip',
          maintenance: 'active',
          maintenanceCheckedAt: checkedAt,
          license: 'MIT',
          staticDeployment: true,
          notes: '内置表格模块已接入；HTML 合并、重建与拆分已验证，拆分后内容集中在首格。'
        })
      },
      {
        path: 'editor-milkdown',
        name: 'FormEditorMilkdown',
        component: () => import('@/views/form/EditorMilkdownView.vue'),
        meta: routeMeta('Milkdown编辑器', undefined, {
          kind: 'markdown',
          contentFormat: 'markdown',
          mergeSupport: 'experimental',
          persistence: 'runtime-only',
          maintenance: 'active',
          maintenanceCheckedAt: checkedAt,
          license: 'MIT',
          staticDeployment: true,
          notes: '底层运行时可合并；实测 GFM Markdown 回读会丢失 rowspan/colspan，因此不开放按钮。'
        })
      },
      {
        path: 'editor-lexical',
        name: 'FormEditorLexical',
        component: () => import('@/views/form/EditorLexicalView.vue'),
        meta: routeMeta('Lexical编辑器', '直接封装 Lexical 内核与官方表格包。', {
          kind: 'rich-text',
          contentFormat: 'json',
          mergeSupport: 'official-extension',
          persistence: 'round-trip',
          maintenance: 'active',
          maintenanceCheckedAt: checkedAt,
          license: 'MIT',
          staticDeployment: true,
          notes: '官方 @lexical/table 已接入；EditorState JSON 合并、重建与拆分闭环已覆盖。'
        })
      },
      {
        path: 'editor-prosemirror',
        name: 'FormEditorProseMirror',
        component: () => import('@/views/form/EditorProseMirrorView.vue'),
        meta: routeMeta('ProseMirror编辑器', '直接集成 prosemirror-tables 的底层能力基线。', {
          kind: 'rich-text',
          contentFormat: 'json',
          mergeSupport: 'official-extension',
          persistence: 'round-trip',
          maintenance: 'active',
          maintenanceCheckedAt: checkedAt,
          license: 'MIT',
          staticDeployment: true,
          notes: '官方 prosemirror-tables 已接入；JSON 合并、重建与拆分闭环已覆盖。'
        })
      },
      {
        path: 'editor-notectl',
        name: 'FormEditorNotectl',
        component: () => import('@/views/form/EditorNotectlView.vue'),
        meta: routeMeta('Notectl编辑器', undefined, {
          kind: 'block',
          contentFormat: 'json',
          mergeSupport: 'unsupported',
          persistence: 'unsupported',
          maintenance: 'active',
          maintenanceCheckedAt: checkedAt,
          license: 'MIT',
          staticDeployment: true,
          notes: '当前没有合并模型或扩展入口。'
        })
      },
      {
        path: 'editor-quill',
        name: 'FormEditorQuill',
        component: () => import('@/views/form/EditorQuillView.vue'),
        meta: routeMeta('Quill编辑器', undefined, {
          kind: 'rich-text',
          contentFormat: 'html',
          mergeSupport: 'third-party-extension',
          persistence: 'round-trip',
          maintenance: 'active',
          maintenanceCheckedAt: checkedAt,
          license: 'BSD-3-Clause',
          staticDeployment: true,
          notes: 'Quill Table Up HTML 回读已验证；拆分后合并内容集中在首格。'
        })
      },
      {
        path: 'document-editor',
        name: 'FormDocumentEditor',
        component: () => import('@/views/form/DocumentEditorView.vue'),
        meta: {
          title: '文档编辑器',
          description: '样式库、块编辑与受限 HTML 文档',
          inHomeLayout: false
        }
      },
      {
        path: 'editor-tiptap',
        name: 'FormEditorTiptap',
        component: () => import('@/views/form/EditorTiptapView.vue'),
        meta: routeMeta('Tiptap编辑器', undefined, {
          kind: 'rich-text',
          contentFormat: 'html',
          mergeSupport: 'official-extension',
          persistence: 'round-trip',
          maintenance: 'active',
          maintenanceCheckedAt: checkedAt,
          license: 'MIT',
          staticDeployment: true,
          notes: '官方 TableKit 已接入；HTML 回读与合并内容保留情况已验证。'
        })
      },
      {
        path: 'editor-tinymce',
        name: 'FormEditorTinyMCE',
        component: () => import('@/views/form/EditorTinyMCEView.vue'),
        meta: routeMeta('TinyMCE编辑器', undefined, {
          kind: 'rich-text',
          contentFormat: 'html',
          mergeSupport: 'built-in',
          persistence: 'round-trip',
          maintenance: 'active',
          maintenanceCheckedAt: checkedAt,
          license: 'GPL-2.0-or-later / commercial',
          staticDeployment: true,
          notes: 'HTML 回读已验证；拆分后合并内容保留在首格。'
        })
      },
      {
        path: 'editor-trix',
        name: 'FormEditorTrix',
        component: () => import('@/views/form/EditorTrixView.vue'),
        meta: routeMeta('Trix编辑器', undefined, {
          kind: 'rich-text',
          contentFormat: 'html',
          mergeSupport: 'unsupported',
          persistence: 'unsupported',
          maintenance: 'active',
          maintenanceCheckedAt: checkedAt,
          license: 'MIT',
          staticDeployment: true,
          notes: '原生文档模型不提供表格合并。'
        })
      },
      {
        path: 'editor-vditor',
        name: 'FormEditorVditor',
        component: () => import('@/views/form/EditorVditorView.vue'),
        meta: routeMeta('Vditor编辑器', undefined, {
          kind: 'markdown',
          contentFormat: 'markdown',
          mergeSupport: 'unsupported',
          persistence: 'unsupported',
          maintenance: 'active',
          maintenanceCheckedAt: checkedAt,
          license: 'MIT',
          staticDeployment: true,
          notes: '标准 Markdown 表格不表达 span。'
        })
      },
      {
        path: 'editor-wang',
        name: 'FormEditorWang',
        component: () => import('@/views/form/EditorWangView.vue'),
        meta: routeMeta('WangEditor编辑器', undefined, {
          kind: 'rich-text',
          contentFormat: 'html',
          mergeSupport: 'unsupported',
          persistence: 'unsupported',
          maintenance: 'limited',
          maintenanceCheckedAt: checkedAt,
          license: 'MIT',
          staticDeployment: true,
          notes: '现有表格模块没有合并命令。'
        })
      }
    ]
  },
  {
    key: 'list',
    path: 'list',
    label: '列表展示',
    description: '列表、空状态和滚动加载示例统一收口，方便快速切换查看。',
    children: [
      {
        path: 'scroll',
        name: 'ListScroll',
        component: () => import('@/views/list/ListScrollView.vue'),
        meta: routeMeta('滚动加载列表')
      },
      {
        path: 'none',
        name: 'ListNone',
        component: () => import('@/views/list/ListNoneView.vue'),
        meta: routeMeta('无数据列表')
      }
    ]
  },
  {
    key: 'play',
    path: 'play',
    label: '媒体播放',
    description: '视频与播放器示例通过同一套右侧内容区直接预览。',
    children: [
      {
        path: 'video',
        name: 'PlayVideo',
        component: () => import('@/views/play/VideoView.vue'),
        meta: routeMeta('视频组件预览')
      },
      {
        path: 'xg',
        name: 'PlayXG',
        component: () => import('@/views/play/XGView.vue'),
        meta: routeMeta('西瓜视频组件预览')
      }
    ]
  },
  {
    key: 'upload',
    path: 'upload',
    label: '上传能力',
    description: '上传相关组件按路由自动进入左侧菜单，右侧直接展示真实页面。',
    children: [
      {
        path: 'image',
        name: 'UploadImage',
        component: () => import('@/views/upload/UploadImageView.vue'),
        meta: routeMeta('上传图片组件')
      }
    ]
  },
  {
    key: 'loading',
    path: 'loading',
    label: '状态反馈',
    description: '加载态与状态反馈能力集中显示，便于统一浏览与对比。',
    children: [
      {
        path: 'view',
        name: 'LoadingView',
        component: () => import('@/views/loading/view.vue'),
        meta: routeMeta('加载组件')
      }
    ]
  },
  {
    key: 'perf',
    path: 'perf',
    label: '性能监控',
    description: '可拖拽浮动性能监控面板，覆盖 FPS、Web Vitals、网络请求、路由性能和自定义埋点。',
    children: [
      {
        path: 'panel',
        name: 'PerfPanel',
        component: () => import('@/views/perf/PerfView.vue'),
        meta: routeMeta('性能监控面板')
      },
      {
        path: 'markdown-benchmark',
        name: 'PerfMarkdownBenchmark',
        component: () => import('@/views/perf/MarkdownBenchmarkView.vue'),
        meta: routeMeta(
          'Markdown 流式渲染对比',
          'markstream-vue 与 vue-stream-markdown 在相同语料下的绘制性能对比'
        )
      },
      {
        path: 'mermaid-benchmark',
        name: 'PerfMermaidBenchmark',
        component: () => import('@/views/perf/MermaidBenchmarkView.vue'),
        meta: routeMeta('Mermaid 渲染引擎对比', 'mermaid.js 与 pele 在相同图表源码下的渲染成本对比')
      }
    ]
  },
  {
    key: 'layout',
    path: 'layout',
    label: '布局组件',
    description: '可拖拽分割的面板布局系统，支持标签页、停靠、撤销/重做。',
    children: [
      {
        path: 'demo',
        name: 'LayoutDemo',
        component: () => import('@/views/layout/LayoutDemoView.vue'),
        meta: routeMeta('布局系统演示')
      }
    ]
  },
  {
    key: 'flow',
    path: 'flow',
    label: '流程编辑器',
    description: '8 种流程编辑器引擎对比（SVG / Canvas），基本流图 + 交互演示。',
    children: [
      {
        path: 'vue-flow',
        name: 'FlowVueFlow',
        component: () => import('@/views/flow/FlowVueFlowView.vue'),
        meta: routeMeta('Vue Flow', 'SVG 编辑器 · Vue 3 原生 · 节点即 Vue 组件')
      },
      {
        path: 'antv-x6',
        name: 'FlowAntvX6',
        component: () => import('@/views/flow/FlowAntvX6View.vue'),
        meta: routeMeta('AntV X6', 'SVG 编辑器 · 企业级 MVC · 虚拟渲染')
      },
      {
        path: 'logicflow',
        name: 'FlowLogicFlow',
        component: () => import('@/views/flow/FlowLogicFlowView.vue'),
        meta: routeMeta('LogicFlow', 'SVG 编辑器 · 自执行引擎 · BPMN 适配')
      },
      {
        path: 'g6',
        name: 'FlowG6',
        component: () => import('@/views/flow/FlowG6View.vue'),
        meta: routeMeta('G6', 'Canvas 可视化 · 三模式渲染 · 布局算法丰富')
      },
      {
        path: 'konva',
        name: 'FlowKonva',
        component: () => import('@/views/flow/FlowKonvaView.vue'),
        meta: routeMeta('Konva.js', 'Canvas 引擎 · 声明式图层 · 自建编辑器')
      },
      {
        path: 'pixi',
        name: 'FlowPixi',
        component: () => import('@/views/flow/FlowPixiView.vue'),
        meta: routeMeta('PixiJS', 'WebGL/Canvas 引擎 · 高性能渲染 · 自建编辑器')
      },
      {
        path: 'fabric',
        name: 'FlowFabric',
        component: () => import('@/views/flow/FlowFabricView.vue'),
        meta: routeMeta('Fabric.js', 'Canvas 引擎 · 对象模型丰富 · 自建编辑器')
      },
      {
        path: 'elkjs-worker',
        name: 'FlowElkjsWorker',
        component: () => import('@/views/flow/FlowElkjsWorkerView.vue'),
        meta: routeMeta(
          'ELKJS Worker',
          'ELKJS 0.11.1 分层自动布局 · Web Worker 计算 · Vue Flow 渲染'
        )
      }
    ]
  },
  {
    key: 'cad',
    path: 'cad',
    label: 'CAD 图纸',
    description: '浏览器端 CAD 图纸查看与编辑，DXF/DWG 解析渲染全程无后端。',
    children: [
      {
        path: 'mlight',
        name: 'CadMlight',
        component: () => import('@/views/cad/CadMlightView.vue'),
        meta: routeMeta('mlightcad查看器', '基于 @mlightcad/cad-viewer 的浏览器端 DXF/DWG 查看/编辑器。')
      }
    ]
  },
  {
    key: 'wasm-apps',
    path: 'wasm-apps',
    label: 'Rust Web 应用',
    description: 'WordCraft / PdfCraft / CADCraft / GridCraft 的 WebAssembly 版本，经 iframe 嵌入官方 Web 构建。',
    children: [
      {
        path: 'wordcraft',
        name: 'WasmAppWordcraft',
        component: () => import('@/views/wasm-apps/WordcraftView.vue'),
        meta: routeMeta('WordCraft', '纯 Rust 重写的 Word，egui + WebAssembly。')
      },
      {
        path: 'pdfcraft',
        name: 'WasmAppPdfcraft',
        component: () => import('@/views/wasm-apps/PdfcraftView.vue'),
        meta: routeMeta('PdfCraft', '纯 Rust 编写的 PDF 阅读与编辑器，egui + WebAssembly。')
      },
      {
        path: 'cadcraft',
        name: 'WasmAppCadcraft',
        component: () => import('@/views/wasm-apps/CadcraftView.vue'),
        meta: routeMeta('CADCraft', '纯 Rust 编写的 AutoCAD 风格 CAD 应用，egui + WebAssembly。')
      },
      {
        path: 'gridcraft',
        name: 'WasmAppGridcraft',
        component: () => import('@/views/wasm-apps/GridcraftView.vue'),
        meta: routeMeta('GridCraft', '纯 Rust 重写的 Microsoft Excel 风格电子表格，egui + WebAssembly。')
      }
    ]
  },
  {
    key: 'virtual',
    path: 'virtual',
    label: '虚拟滚动',
    description: '6 种虚拟滚动方案效果与性能对比。',
    children: [
      {
        path: 'vfor-list',
        name: 'VirtualVForList',
        component: () => import('@/views/virtual/VForListView.vue'),
        meta: routeMeta('v-for 列表')
      },
      {
        path: 'vueuse-list',
        name: 'VirtualVueuseList',
        component: () => import('@/views/virtual/VueuseListView.vue'),
        meta: routeMeta('VueUse 列表')
      },
      {
        path: 'virtual-scroller-list',
        name: 'VirtualVirtualScrollerList',
        component: () => import('@/views/virtual/VirtualScrollerListView.vue'),
        meta: routeMeta('VirtualScroller 列表')
      },
      {
        path: 'tanstack-list',
        name: 'VirtualTanStackList',
        component: () => import('@/views/virtual/TanStackListView.vue'),
        meta: routeMeta('TanStack 列表')
      },
      {
        path: 'el-table-v2-list',
        name: 'VirtualElTableV2List',
        component: () => import('@/views/virtual/ElTableV2ListView.vue'),
        meta: routeMeta('ElTableV2 列表')
      },
      {
        path: 'ag-grid-list',
        name: 'VirtualAgGridList',
        component: () => import('@/views/virtual/AgGridListView.vue'),
        meta: routeMeta('AG Grid 列表')
      },
      {
        path: 'vfor-tree',
        name: 'VirtualVForTree',
        component: () => import('@/views/virtual/VForTreeView.vue'),
        meta: routeMeta('v-for 树')
      },
      {
        path: 'vueuse-tree',
        name: 'VirtualVueuseTree',
        component: () => import('@/views/virtual/VueuseTreeView.vue'),
        meta: routeMeta('VueUse 树')
      },
      {
        path: 'virtual-scroller-tree',
        name: 'VirtualVirtualScrollerTree',
        component: () => import('@/views/virtual/VirtualScrollerTreeView.vue'),
        meta: routeMeta('VirtualScroller 树')
      },
      {
        path: 'tanstack-tree',
        name: 'VirtualTanStackTree',
        component: () => import('@/views/virtual/TanStackTreeView.vue'),
        meta: routeMeta('TanStack 树')
      },
      {
        path: 'el-table-v2-tree',
        name: 'VirtualElTableV2Tree',
        component: () => import('@/views/virtual/ElTableV2TreeView.vue'),
        meta: routeMeta('ElTableV2 树')
      },
      {
        path: 'ag-grid-tree',
        name: 'VirtualAgGridTree',
        component: () => import('@/views/virtual/AgGridTreeView.vue'),
        meta: routeMeta('AG Grid 树')
      },
      {
        path: 'vfor-table',
        name: 'VirtualVForTable',
        component: () => import('@/views/virtual/VForTableView.vue'),
        meta: routeMeta('v-for 表格')
      },
      {
        path: 'vueuse-table',
        name: 'VirtualVueuseTable',
        component: () => import('@/views/virtual/VueuseTableView.vue'),
        meta: routeMeta('VueUse 表格')
      },
      {
        path: 'virtual-scroller-table',
        name: 'VirtualVirtualScrollerTable',
        component: () => import('@/views/virtual/VirtualScrollerTableView.vue'),
        meta: routeMeta('VirtualScroller 表格')
      },
      {
        path: 'tanstack-table',
        name: 'VirtualTanStackTable',
        component: () => import('@/views/virtual/TanStackTableView.vue'),
        meta: routeMeta('TanStack 表格')
      },
      {
        path: 'el-table-v2-table',
        name: 'VirtualElTableV2Table',
        component: () => import('@/views/virtual/ElTableV2TableView.vue'),
        meta: routeMeta('ElTableV2 表格')
      },
      {
        path: 'ag-grid-table',
        name: 'VirtualAgGridTable',
        component: () => import('@/views/virtual/AgGridTableView.vue'),
        meta: routeMeta('AG Grid 表格')
      }
    ]
  }
]

export const previewRoutes: RouteRecordRaw[] = previewRouteGroups.flatMap((group) => {
  return group.children.map((child) => ({
    ...child,
    path: `/${group.path}/${String(child.path)}`,
    meta: {
      ...child.meta,
      groupKey: group.key,
      groupLabel: group.label,
      groupDescription: group.description,
      fullPath: `/${group.path}/${String(child.path)}`
    }
  }))
})
