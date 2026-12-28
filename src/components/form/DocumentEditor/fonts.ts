export const chineseFonts = ['宋体', '黑体', '微软雅黑', '楷体', '仿宋', '苹方']
export const latinFonts = [
  'Arial',
  'Calibri',
  'Georgia',
  'Times New Roman',
  'Verdana',
  'Courier New'
]

const fallbacks: Record<string, string> = {
  宋体: 'SimSun, "Songti SC", "Noto Serif CJK SC", serif',
  黑体: 'SimHei, "Heiti SC", "Noto Sans CJK SC", sans-serif',
  微软雅黑: '"Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif',
  楷体: 'KaiTi, "Kaiti SC", "Noto Serif CJK SC", serif',
  仿宋: 'FangSong, STFangsong, "Noto Serif CJK SC", serif',
  苹方: '"PingFang SC", "Noto Sans CJK SC", sans-serif',
  'Times New Roman': '"Liberation Serif"',
  Arial: '"Liberation Sans"',
  'Courier New': '"Liberation Mono"'
}

export function fontStack(name: string) {
  const fallback = Object.prototype.hasOwnProperty.call(fallbacks, name) && fallbacks[name]
  return JSON.stringify(name) + (fallback ? ', ' + fallback : '')
}

export const fontPair = 'var(--doc-latin), var(--doc-chinese)'
export function fontVariables(chinese: string, latin: string) {
  return { '--doc-chinese': fontStack(chinese), '--doc-latin': fontStack(latin) }
}
