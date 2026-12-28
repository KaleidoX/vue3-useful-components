import { pixels } from './measure'

export const bodyDefaults = {
  latinFont: 'Times New Roman',
  css: {
    fontFamily: '宋体',
    fontSize: pixels(12, 'pt'),
    lineHeight: '1.5',
    textAlign: 'justify',
    marginTop: '0px',
    marginBottom: '0px',
    textIndent: '2em'
  }
} as const

export const documentTitleId = 'document-title'
export const documentTitleDefaults = {
  latinFont: bodyDefaults.latinFont,
  css: {
    ...bodyDefaults.css,
    fontWeight: 700,
    fontSize: pixels(22, 'pt'),
    textAlign: 'center',
    textIndent: '0em',
    marginBottom: pixels(18, 'pt')
  }
} as const

export function headingDefaults(level: number) {
  const i = level - 1
  return {
    latinFont: bodyDefaults.latinFont,
    css: {
      fontFamily: bodyDefaults.css.fontFamily,
      fontWeight: level === 6 ? 400 : 700,
      fontSize: pixels([16, 15, 14, 12, 12, 12][i]!, 'pt'),
      lineHeight: '1.5',
      textAlign: 'left' as const,
      marginTop: pixels([12, 9, 6, 6, 3, 3][i]!, 'pt'),
      marginBottom: pixels([6, 6, 3, 3, 0, 0][i]!, 'pt')
    }
  }
}

// Shared defaults for the document table style. Never serialize these onto a new table.
export const tableDefaults: Record<string, string> = {
  'data-head-font-family': bodyDefaults.css.fontFamily,
  'data-head-latin-font': bodyDefaults.latinFont,
  'data-head-font-size': pixels(10.5, 'pt'),
  'data-head-font-weight': '700',
  'data-head-text-align': 'center',
  'data-head-line-height': '1',
  'data-body-font-family': bodyDefaults.css.fontFamily,
  'data-body-latin-font': bodyDefaults.latinFont,
  'data-body-font-size': pixels(10.5, 'pt'),
  'data-body-text-align': 'left',
  'data-body-line-height': '1'
}
