import { mount, flushPromises } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import { Editor } from '@tiptap/core'
import DocumentEditor from '../DocumentEditor.vue'
import { extensions, library, prepare } from '../protocol'
const cleanups: Array<() => void> = []
afterEach(() => {
  cleanups.splice(0).forEach((clean) => clean())
})
function open(html: string) {
  const editor = new Editor({ extensions: extensions([], () => library()), content: prepare(html) })
  cleanups.push(() => editor.destroy())
  return editor
}
const inner =
  '<table><tr><td>甲</td><td><h2>乙</h2></td></tr><tr><td colspan="2"><ul><li>丙</li></ul></td></tr></table>'
const cell = (html: string) => '<table><tbody><tr><td>' + html + '</td></tr></tbody></table>'
it('摊平内层表格，保留外层前后段落、合法引用表格和列表', () => {
  const quote = '<blockquote>' + cell('<p>引用</p>') + '</blockquote>'
  const editor = open(cell('<p>前</p>' + inner + '<p>后</p>') + quote)
  const result = cell('<p>前</p><p>甲</p><h2>乙</h2><ul><li><p>丙</p></li></ul><p>后</p>') + quote
  expect(editor.getHTML()).toBe(result)
  expect(open(result).getHTML()).toBe(result)
})
it('在单元格光标位置粘贴整表时不覆盖原文', () => {
  const editor = open(cell('<p>前后</p>'))
  editor.commands.setTextSelection(5)
  const event = new Event('paste', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'clipboardData', {
    value: { getData: (key: string) => (key === 'text/html' ? inner : '') }
  })
  editor.view.dom.dispatchEvent(event)
  expect(editor.getHTML()).toBe(
    cell('<p>前</p><p>甲</p><h2>乙</h2><ul><li><p>丙</p></li></ul><p>后</p>')
  )
})
it('点击单元格后立即粘贴，使用刚落下的光标而不是上一段的选区', () => {
  const editor = open('<p>表前</p>' + cell('<p>前后</p>'))
  const root = editor.view.dom
  document.body.append(root)
  cleanups.push(() => root.remove())
  // jsdom has no selection geometry for scrollIntoView.
  editor.view.setProps({ handleScrollToSelection: () => true })
  editor.view.focus()
  const text = editor.view.dom.querySelector('td p')!.firstChild!
  document.getSelection()!.collapse(text, 1)
  const event = new Event('paste', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'clipboardData', {
    value: { getData: (key: string) => (key === 'text/html' ? inner : '') }
  })
  editor.view.dom.dispatchEvent(event)
  expect(editor.getHTML()).toBe(
    '<p>表前</p>' + cell('<p>前</p><p>甲</p><h2>乙</h2><ul><li><p>丙</p></li></ul><p>后</p>')
  )
})
it('外部粘贴去掉排版覆盖，保留结构和强调，内部复制保留自身样式', () => {
  const editor = open('<p></p>')
  const html =
    '<h2 style="line-height:3;margin-top:20pt">章节</h2><p style="text-indent:3em;margin-bottom:5pt"><span data-latin-font="Arial" style="font-family:黑体;font-size:24pt"><strong>正文</strong><s>删除</s></span></p>'
  editor.view.pasteHTML(html, new Event('paste') as ClipboardEvent)
  expect(editor.getHTML()).toBe('<h2>章节</h2><p><strong>正文</strong><s>删除</s></p>')
  const source = open(
    '<p data-style="lead"><em>导语</em></p><h3 style="text-align: right">章节</h3>'
  )
  source.commands.setTextSelection({ from: 1, to: source.state.doc.content.size - 1 })
  const copy = source.view.serializeForClipboard(source.state.selection.content())
  editor.commands.setTextSelection({ from: 1, to: editor.state.doc.content.size - 1 })
  const paste = new Event('paste') as ClipboardEvent
  Object.defineProperty(paste, 'clipboardData', { value: { getData: () => copy.dom.innerHTML } })
  editor.view.pasteHTML(copy.dom.innerHTML, paste)
  expect(editor.getHTML()).toBe(source.getHTML())
})
it('清除格式保留标题层级、样式和链接，移除直接排版与强调', async () => {
  const wrapper = mount(DocumentEditor, {
    props: {
      modelValue:
        '<h2 data-style="title" style="text-align:center"><strong>标题</strong><a href="https://example.com"><u>链接</u></a></h2>'
    }
  })
  cleanups.push(() => wrapper.unmount())
  await flushPromises()
  await wrapper.get('button[aria-label="清除格式"]').trigger('click')
  expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([
    '<h2 data-style="title">标题<a href="https://example.com">链接</a></h2>'
  ])
})
it('标书段落独立回读中西文字体、局部强调、固定磅值和字符缩进', () => {
  const editor = open(
    '<p style="line-height:22pt;text-indent:2em;text-align:justify"><strong>项目 Vue 3</strong></p>'
  )
  editor.chain().selectAll().setMark('format', { latinFont: 'Arial' }).run()
  const latinOnly = editor.getHTML()
  expect(latinOnly).toContain('data-latin-font="Arial"')
  expect(latinOnly).not.toContain('data-font-family')
  const next = open(latinOnly)
  next.chain().selectAll().setMark('format', { fontFamily: '仿宋' }).run()
  const html = next.getHTML()
  expect(html).toContain('data-font-family="仿宋"')
  expect(html).toContain('data-latin-font="Arial"')
  expect(html).toContain('<strong>')
  expect(html).toContain('line-height: 22pt')
  expect(html).toContain('text-indent: 2em')
  expect(open(html).getHTML()).toBe(html)
  expect(open('<p><span data-latin-font="url(x)">ABC</span></p>').getHTML()).toBe('<p>ABC</p>')
})
it('命令插入表格后仍无嵌套', () => {
  const editor = open(cell('<p>前</p><p>后</p>'))
  editor.commands.insertContentAt(6, inner)
  expect(editor.getHTML()).toBe(
    cell('<p>前</p><p>甲</p><h2>乙</h2><ul><li><p>丙</p></li></ul><p>后</p>')
  )
})
it('保留合法模板和必要属性，去掉未知模板、链接附加属性和布局样式', () => {
  const editor = open(
    '<p data-style="lead">一</p><p data-style="missing" style="position:fixed"><a href="https://example.org" target="_blank" class="x">二</a></p><img src="javascript:alert(1)">'
  )
  expect(editor.getHTML()).toBe(
    '<p data-style="lead">一</p><p><a href="https://example.org">二</a></p>'
  )
})
it('自定义块、代码语言和图片题注能回读，着色不写入协议', async () => {
  const html =
    '<doc-note data-style="tip"><p>提示</p></doc-note><pre><code class="language-js">const x = 1</code></pre><img data-caption="图片" src="/a.png" width="50%">'
  const wrapper = mount(DocumentEditor, {
    props: {
      modelValue: html,
      customTags: [
        {
          tag: 'doc-note',
          label: '提示',
          allow: ['p'],
          styles: [{ tag: 'doc-note', id: 'tip', label: '提示', css: { color: 'red' } }]
        }
      ]
    }
  })
  cleanups.push(() => wrapper.unmount())
  await vi.waitFor(() => expect(wrapper.find('.hljs-keyword').text()).toBe('const'))
  expect(wrapper.find('doc-note').attributes('data-style')).toBe('tip')
  expect(wrapper.get('figcaption').text()).toBe('图片')
  expect(wrapper.emitted('update:modelValue')).toBeUndefined()
})
it('打开插入与视图菜单时常用格式始终可见且不重复', async () => {
  const wrapper = mount(DocumentEditor, { props: { modelValue: '<p>正文</p>' } })
  cleanups.push(() => wrapper.unmount())
  await flushPromises()
  expect(wrapper.find('nav[aria-label="功能区"]').exists()).toBe(false)
  for (const name of ['快速插入', '视图']) {
    await wrapper.get('button[aria-label="' + name + '"]').trigger('click')
    expect(wrapper.get('button[aria-label="' + name + '"]').attributes('aria-expanded')).toBe(
      'true'
    )
    for (const label of ['加粗', '斜体', '下划线']) {
      const buttons = wrapper.findAll('button[aria-label="' + label + '"]')
      expect(buttons).toHaveLength(1)
      expect(buttons[0]!.isVisible()).toBe(true)
    }
    for (const label of ['选区中文字体', '选区西文字体', '字号', '行距和段落设置'])
      expect(wrapper.find('[aria-label="' + label + '"]').exists()).toBe(false)
    expect(wrapper.find('button[aria-label="段落对齐"]').exists()).toBe(true)
  }
})
it('从样式库切换正文与高级标题，同步协议、选中态和大纲', async () => {
  const wrapper = mount(DocumentEditor, {
    attachTo: document.body,
    props: { modelValue: '<p>第一节</p><p>内容</p>' }
  })
  cleanups.push(() => wrapper.unmount())
  await flushPromises()
  const style = (label: string) => wrapper.get('button[title="' + label + '"]')
  await wrapper.get('button[aria-label="展开样式库"]').trigger('click')
  await style('文档标题').trigger('click')
  await vi.waitFor(() =>
    expect(wrapper.get('.tiptap p').attributes('data-style')).toBe('document-title')
  )
  expect(wrapper.find('aside .doc-outline-item').exists()).toBe(false)
  expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([
    '<p data-style="document-title">第一节</p><p>内容</p>'
  ])
  await wrapper.get('button[aria-label="展开样式库"]').trigger('click')
  await style('标题 4').trigger('click')
  await vi.waitFor(() => expect(wrapper.get('aside button[aria-current]').text()).toBe('第一节'))
  expect(wrapper.get('button[aria-label="展开样式库"]').text()).toContain('标题 4')
  await wrapper.get('button[aria-label="展开样式库"]').trigger('click')
  expect(style('标题 4').attributes('aria-pressed')).toBe('true')
  expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([
    '<h4 data-style="title">第一节</h4><p>内容</p>'
  ])
  await style('正文').trigger('click')
  await vi.waitFor(() => expect(wrapper.find('aside button[aria-current]').exists()).toBe(false))
  expect(wrapper.get('.tiptap p').text()).toBe('第一节')
})
it('样式栏和工具栏更新 v-model，大纲定位标题并响应外部替换', async () => {
  const wrapper = mount(DocumentEditor, {
    attachTo: document.body,
    props: { modelValue: '<p>正文</p><h2>章节</h2>' }
  })
  cleanups.push(() => wrapper.unmount())
  await flushPromises()
  const click = (text: string) =>
    wrapper
      .findAll('button')
      .find((b) => b.text() === text)!
      .trigger('click')
  await wrapper.get('button[aria-label="展开样式库"]').trigger('click')
  await click('导语')
  expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([
    '<p data-style="lead">正文</p><h2>章节</h2>'
  ])
  await click('章节')
  await vi.waitFor(() =>
    expect(wrapper.get('aside button[aria-current]').attributes('aria-current')).toBe('true')
  )
  await wrapper.get('button[aria-label="展开样式库"]').trigger('click')
  await click('强调标题')
  expect(wrapper.get('.tiptap h2').attributes('data-style')).toBe('accent')
  await wrapper.setProps({ modelValue: '<h1>新标题</h1>' })
  await vi.waitFor(() => expect(wrapper.get('aside button[aria-current]').text()).toBe('新标题'))
  await wrapper.get('button[aria-label="大纲"]').trigger('click')
  expect(wrapper.find('aside').exists()).toBe(false)
})

it('快速插入和外部粘贴的普通表格不写入默认排版', async () => {
  const wrapper = mount(DocumentEditor, {
    attachTo: document.body,
    props: { modelValue: '<p></p>' }
  })
  cleanups.push(() => wrapper.unmount())
  await flushPromises()
  for (const name of ['快速插入', '插入表格', '2 行 2 列'])
    await wrapper.get('button[aria-label="' + name + '"]').trigger('click')
  expect(wrapper.findAll('.tiptap :is(td,th)')).toHaveLength(4)
  expect(wrapper.find('.tiptap :is(td,th)[style]').exists()).toBe(false)
  const html = wrapper.emitted('update:modelValue')?.at(-1)?.[0]
  expect(html).toContain('<table>')
  expect(html).not.toMatch(/data-(head|body)-/)
  const editor = open('<p></p>')
  editor.view.pasteHTML(
    cell('甲').replace('<table>', '<table data-head-font-size="22px">'),
    new Event('paste') as ClipboardEvent
  )
  expect(editor.getHTML()).toContain(cell('<p>甲</p>'))
})

it('合并单元格按逻辑列处理底色和分边，表前输入后保留装饰', () => {
  const editor = open(
    '<p>前</p><table data-theme="first" data-border-bottom="1.5pt dashDot #336699" data-head-background-color="#f0f0f0"><tr><th rowspan="2">A</th><th>B</th></tr><tr><td>C</td></tr></table>'
  )
  const dom = editor.view.dom
  const first = dom.querySelector('th')
  for (const prefix of ['', 'abc']) {
    if (prefix) editor.commands.insertContentAt(1, prefix)
    expect(dom.querySelectorAll('.doc-first-column')).toHaveLength(1)
    expect(dom.querySelector('.doc-first-column')).toBe(first)
    expect(dom.querySelectorAll('[data-pattern]')).toHaveLength(2)
    expect(dom.querySelectorAll('.doc-table-highlight')).toHaveLength(2)
  }
})

it('在空光标插入链接后保留地址和显示文字', async () => {
  const wrapper = mount(DocumentEditor, {
    attachTo: document.body,
    props: { modelValue: '<p></p>' }
  })
  cleanups.push(() => wrapper.unmount())
  await flushPromises()
  await wrapper.get('button[aria-label="快速插入"]').trigger('click')
  await wrapper.get('button[aria-label="链接"]').trigger('click')
  await wrapper.get('input[placeholder="https://"]').setValue('example.com')
  await wrapper.get('form').trigger('submit')
  expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([
    '<p><a href="https://example.com">example.com</a></p>'
  ])
})

it.each([
  ['无序列表', 'ul', '<ul><li><p>甲</p><p>乙</p></li></ul>'],
  ['有序列表', 'ol', '<ol start="3"><li><p>甲</p></li><li><p>乙</p></li></ol>'],
  ['表格', 'table', cell('<p>甲</p><p>乙</p>')]
])('修改%s样式的段间距只更新模板，零值和小数磅能回读', async (label, tag, modelValue) => {
  const wrapper = mount(DocumentEditor, { attachTo: document.body, props: { modelValue } })
  cleanups.push(() => wrapper.unmount())
  await flushPromises()
  const click = (name: string) => wrapper.get('button[aria-label="' + name + '"]').trigger('click')
  const field = (name: string) => wrapper.get<HTMLInputElement>('input[aria-label="' + name + '"]')
  await click('展开样式库')
  await click('修改' + label)
  await field('段前').setValue('0')
  await field('段后').setValue('4.5')
  await wrapper.get('form[aria-label="修改样式"]').trigger('submit')
  expect(wrapper.emitted('update:styles')?.at(-1)?.[0]).toMatchObject([
    { tag, paragraphSpacing: { marginTop: '0px', marginBottom: '6px' } }
  ])
  expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  await click('关闭样式管理')
  if (tag === 'table') await click('段落设置')
  else {
    await click('展开样式库')
    await click('修改' + label)
  }
  expect(field('段前').element.value).toBe('0')
  expect(field('段后').element.value).toBe('4.5')
})

it('表格分区间距独立保存，过滤非法尺寸并在 HTML 重建后保留直接格式', () => {
  const html = open(
    '<table data-head-margin-top="0px" data-body-margin-bottom="8px" data-body-margin-top="-1px" data-head-margin-bottom="auto"><tr><th>标题</th></tr><tr><td><p style="margin-bottom: 2px">正文</p></td></tr></table>'
  ).getHTML()
  expect(html).toContain('data-head-margin-top="0px"')
  expect(html).toContain('data-body-margin-bottom="8px"')
  expect(html).not.toMatch(/data-body-margin-top|data-head-margin-bottom/)
  expect(html).toContain('margin-bottom: 2px')
  expect(open(html).getHTML()).toBe(html)
})

it('表格段落设置允许取消，确认时保留原有格式和行内标记', async () => {
  const wrapper = mount(DocumentEditor, {
    attachTo: document.body,
    props: { modelValue: cell('<p style="text-align: right;"><strong>记录</strong></p>') }
  })
  cleanups.push(() => wrapper.unmount())
  await flushPromises()
  const panel = async () => {
    await wrapper.get('button[aria-label="段落设置"]').trigger('click')
    await wrapper.get('input[aria-label="段前"]').setValue('6')
  }
  await panel()
  await wrapper
    .findAll('form button')
    .find((b) => b.text() === '取消')!
    .trigger('click')
  expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  await panel()
  await wrapper.get('form[aria-label="段落设置"]').trigger('submit')
  const html = String(wrapper.emitted('update:modelValue')?.at(-1)?.[0])
  expect(html).toContain('margin-top: 8px')
  expect(html).toContain('text-align: right')
  expect(html).toContain('<strong>记录</strong>')
  expect(open(html).getHTML()).toBe(html)
})
it('只改样线也提交到整表，分边修改独立回显，取消不写入', async () => {
  const wrapper = mount(DocumentEditor, {
    attachTo: document.body,
    props: { modelValue: cell('<p>甲</p>') }
  })
  cleanups.push(() => wrapper.unmount())
  await flushPromises()
  const button = (name: string) => wrapper.get('button[aria-label="' + name + '"]')
  const click = (name: string) => button(name).trigger('click')
  const submit = () => wrapper.get('form[aria-label="表格设置"]').trigger('submit')
  const output = () => String(wrapper.emitted('update:modelValue')?.at(-1)?.[0])
  await click('表格设置')
  await click('边框线宽')
  await click('1.5 磅')
  await click('边框线型')
  await click('虚线')
  await submit()
  expect(output()).toContain('data-weight="1.5"')
  expect(output()).toContain('data-stroke="dashed"')
  await click('表格设置')
  expect(button('边框线宽').text()).toBe('1.5 磅')
  await click('下框线')
  await click('选择边框颜色')
  await click('边框颜色 #ff0000')
  await submit()
  const saved = output()
  expect(saved).toContain('data-border-bottom="1.5pt dashed #ff0000"')
  expect(saved).not.toContain('data-border-top')
  expect(open(saved).getHTML()).toBe(saved)
  await click('表格设置')
  expect(button('下框线').attributes('aria-pressed')).toBe('true')
  await click('无框线')
  await wrapper
    .findAll('form button')
    .find((b) => b.text() === '取消')!
    .trigger('click')
  expect(output()).toBe(saved)
})
it('整表样式、行高和对齐稳定回读，拒绝未注册的布局声明', () => {
  const html =
    '<table data-theme="header" data-borders="outer" data-weight="1.5" data-fill="#ffeece" data-body-vertical-align="middle" data-height="2.4"><tbody><tr><td style="position:fixed"><p style="text-indent:-2em;padding-inline-start:2em;position:fixed">甲</p></td><td data-fill="red"><p>乙</p></td></tr></tbody></table>'
  const result = open(html).getHTML()
  expect(result).toContain('data-theme="header"')
  expect(result).toContain('data-height="2.4"')
  expect(result).toContain('data-weight="1.5"')
  expect(result).toContain('data-body-vertical-align="middle"')
  expect(result).toContain('data-fill="#ffeece"')
  expect(result).toContain('text-indent: -2em')
  expect(result).not.toContain('position')
  expect(result).not.toContain('data-fill="red"')
  expect(open(result).getHTML()).toBe(result)
})
it('只接受整表边框，移除单元格独立边框', () => {
  const editor = open(
    '<table data-stroke="dashed" data-weight="4.5"><tr><td data-edge-top="none" data-edge-bottom="10pt solid red" data-edge-right="1.5pt double #ff0000">甲</td><td data-edge-left="1.5pt double #ff0000" data-edge-right="1.5pt dashed #123456;position:fixed">乙</td></tr></table>'
  )
  const result = editor.getHTML()
  expect(result).not.toContain('data-edge-')
  expect(result).toContain('data-weight="4.5"')
  expect(result).toContain('data-stroke="dashed"')
  expect(result).not.toContain('#ff0000')
  expect(result).not.toMatch(/data-edge-bottom|position:fixed/)
  expect(open(result).getHTML()).toBe(result)
})
it('修改样式与直接格式共享主题色，取消不提交样式也不改正文', async () => {
  const wrapper = mount(DocumentEditor, {
    attachTo: document.body,
    props: { modelValue: '<h1>章节</h1>' }
  })
  cleanups.push(() => wrapper.unmount())
  await flushPromises()
  const byName = (name: string) => wrapper.get('button[aria-label="' + name + '"]')
  await byName('选择字体颜色').trigger('click')
  expect(wrapper.findAll('[aria-label="字体颜色面板"] button[title]')).toHaveLength(70)
  await byName('选择字体颜色').trigger('click')
  await byName('展开样式库').trigger('click')
  await byName('修改标题 1').trigger('click')
  await byName('选择样式颜色').trigger('click')
  await byName('样式颜色 #ff0000').trigger('click')
  await byName('样式斜体').trigger('click')
  const preview = wrapper.get('form div[style]').element as HTMLElement
  expect(preview.style.color).toBe('rgb(255, 0, 0)')
  expect(preview.style.fontStyle).toBe('italic')
  await byName('返回样式管理').trigger('click')
  expect(wrapper.emitted('update:styles')).toBeUndefined()
  expect(wrapper.emitted('update:modelValue')).toBeUndefined()
})
it('整行选中后按选区宽度插入多列，原单元格内容完整且能一次撤销', async () => {
  const html =
    '<table><tbody><tr><th><p>时间</p></th><th><p>地点</p></th><th><p>活动</p></th></tr><tr><td><p>09:00</p></td><td><p>旧码头</p></td><td><p>集合</p></td></tr></tbody></table>'
  const wrapper = mount(DocumentEditor, { attachTo: document.body, props: { modelValue: html } })
  cleanups.push(() => wrapper.unmount())
  await flushPromises()
  const frame = wrapper.get('.doc-workspace').element
  Object.defineProperties(frame, { clientHeight: { value: 700 }, clientWidth: { value: 900 } })
  wrapper
    .findAll('td')
    .forEach((td, i) =>
      vi
        .spyOn(td.element, 'getBoundingClientRect')
        .mockReturnValue(new DOMRect(100 + i * 200, 190, 200, 60))
    )
  const table = wrapper.get('.tiptap table').element
  vi.spyOn(table, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 130, 600, 120))
  table
    .querySelectorAll('tr')
    .forEach((row, index) =>
      vi
        .spyOn(row, 'getBoundingClientRect')
        .mockReturnValue(new DOMRect(100, 130 + index * 60, 600, 60))
    )
  const hit = document.elementFromPoint
  document.elementFromPoint = () => null
  cleanups.push(() => {
    document.elementFromPoint = hit
  })
  await wrapper.get('td').trigger('mousemove', { clientX: 110, clientY: 180 })
  await wrapper.get('.doc-workspace').trigger('scroll')
  await vi.waitFor(() => expect(wrapper.find('[aria-label="选择第 2 行"]').exists()).toBe(true))
  await wrapper.get('[aria-label="选择第 2 行"]').trigger('click')
  await vi.waitFor(() => expect(wrapper.findAll('.selectedCell')).toHaveLength(3))
  await vi.waitFor(() => expect(wrapper.find('[aria-label="插入行列"]').exists()).toBe(true))
  await vi.waitFor(() => expect(wrapper.get('footer').text()).toContain('10 / 16'))
  expect(wrapper.find('[aria-label="单元格填充"]').exists()).toBe(true)
  expect(wrapper.find('[aria-label="边框线型"]').exists()).toBe(false)
  expect(wrapper.find('[aria-label="选区字体"]').exists()).toBe(false)
  await wrapper.get('[aria-label="选区加粗"]').trigger('click')
  await vi.waitFor(() => expect(wrapper.findAll('td strong')).toHaveLength(3))
  expect(wrapper.findAll('th strong')).toHaveLength(0)
  await wrapper.get('[aria-label="插入行列"]').trigger('click')
  await wrapper
    .findAll('button')
    .find((b) => b.text() === '左侧插入')!
    .trigger('click')
  await vi.waitFor(() =>
    expect(wrapper.findAll('td').map((c) => c.text())).toEqual([
      '',
      '',
      '',
      '09:00',
      '旧码头',
      '集合'
    ])
  )
  expect(wrapper.findAll('th')).toHaveLength(6)
  await vi.waitFor(() =>
    expect(wrapper.get('[aria-label="撤销"]').attributes('disabled')).toBeUndefined()
  )
  await wrapper.get('[aria-label="撤销"]').trigger('click')
  await vi.waitFor(() =>
    expect(wrapper.findAll('td').map((c) => c.text())).toEqual(['09:00', '旧码头', '集合'])
  )
})
it('中西文字体和字号随样式保存，修改时保留选择且不改正文', async () => {
  const wrapper = mount(DocumentEditor, {
    attachTo: document.body,
    props: { modelValue: '<h1>标题 ABC 123</h1>' }
  })
  cleanups.push(() => wrapper.unmount())
  await flushPromises()
  const button = (name: string) => wrapper.get('button[aria-label="' + name + '"]')
  await button('展开样式库').trigger('click')
  await button('修改标题 1').trigger('click')
  const picker = (name: string) =>
    wrapper.get<HTMLInputElement>('[role="combobox"][aria-label="' + name + '"]')
  async function choose(name: string, value: string) {
    await picker(name).trigger('click')
    const list = wrapper.get('[role="listbox"][aria-label="' + name + '列表"]')
    await list
      .findAll('[role="option"]')
      .find((option) => option.text() === value)!
      .trigger('click')
  }
  expect(picker('中文字体').element.value).toBe('宋体')
  await choose('中文字体', '黑体')
  await choose('西文字体', 'Georgia')
  await choose('样式字号', '小一')
  await wrapper.get('form[aria-label="修改样式"]').trigger('submit')
  expect(wrapper.emitted('update:styles')?.at(-1)?.[0]).toMatchObject([
    { tag: 'h1', latinFont: 'Georgia', css: { fontFamily: '黑体', fontSize: '32px' } }
  ])
  await button('修改标题 1').trigger('click')
  expect(picker('中文字体').element.value).toBe('黑体')
  expect(picker('西文字体').element.value).toBe('Georgia')
  expect(picker('样式字号').element.value).toBe('小一')
  expect(wrapper.emitted('update:modelValue')).toBeUndefined()
})
it('整表复合框线回读稳定，禁用环绕及单元格独立外观', () => {
  const result = open(
    '<table data-wrap="around" data-stroke="dashDot"><tr><td data-edge-left="1.5pt dashDotDot #336699" data-edge-right="1.5pt url(x) #000000">标题</td></tr></table><table data-wrap="fixed" data-stroke="none"><tr><td>内容</td></tr></table>'
  ).getHTML()
  expect(result).not.toContain('data-wrap')
  expect(result).toContain('data-stroke="dashDot"')
  expect(result).not.toContain('data-edge-left')
  expect(result).not.toMatch(
    /data-wrap="fixed"|data-stroke="none"|data-edge-right|data-pattern|url\(/
  )
  expect(open(result).getHTML()).toBe(result)
})
it('回读图片裁剪和旋转时保留地址、题注和宽度，过滤非法变换', () => {
  const result = open(
    '<img src="/a.png" width="75%" data-caption="照片" data-crop="1500,0,8500,10000" data-rotate="90"><img src="/b.png" data-crop="600,0,10,12000" data-rotate="45">'
  ).getHTML()
  expect(result).toContain('data-crop="1500,0,8500,10000"')
  expect(result).toContain('data-rotate="90"')
  expect(result).toContain('data-caption="照片"')
  expect(result).toContain('src="/a.png"')
  expect(result).toContain('width="75%"')
  expect(result.match(/data-crop=/g)).toHaveLength(1)
  expect(result.match(/data-rotate=/g)).toHaveLength(1)
  expect(open(result).getHTML()).toBe(result)
})
it('表格分区排版、分边样线和单元格例外回读，过滤越界样式', () => {
  const table =
    '<table data-theme="first" data-fill="#acd7ff" data-head-font-family="宋体" data-head-font-size="21.3333px" data-body-color="#234567" data-body-text-align="center" data-head-font-style="url(x)" data-border-bottom="1.5pt dashDot #336699" data-border-inner="0.5pt dotted #222222" data-border-top="99pt dashed red"><tr><th colspan="2">甲</th></tr><tr><td data-fill="#ffeecc" data-align="right" data-vertical="bottom" data-border-bottom="3pt dotted #ff0000">乙</td><td data-align="diagonal">丙</td></tr></table>'
  const html = open(table).getHTML()
  const body = new DOMParser().parseFromString(html, 'text/html')
  const t = body.querySelector('table')!
  expect(t.dataset).toMatchObject({
    theme: 'first',
    fill: '#acd7ff',
    headFontFamily: '宋体',
    headFontSize: '21.3333px',
    bodyColor: '#234567',
    bodyTextAlign: 'center',
    borderBottom: '1.5pt dashDot #336699',
    borderInner: '0.5pt dotted #222222'
  })
  expect(t.rows[1]!.cells[0]!.dataset).toMatchObject({
    fill: '#ffeecc',
    align: 'right',
    vertical: 'bottom'
  })
  expect(t.querySelector('[data-border-bottom]')).toBeNull()
  expect(html).not.toMatch(/data-head-font-style|data-border-top|diagonal|--grid-guide|--cell-/)
  expect(open(html).getHTML()).toBe(html)
})
