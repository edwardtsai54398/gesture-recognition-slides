import { defineMermaidSetup } from '@slidev/types'

export default defineMermaidSetup(() => ({
  theme: 'base',
  themeVariables: {
    background: '#000000',
    primaryColor: '#0d0d0d',
    primaryTextColor: '#e8e8e8',
    primaryBorderColor: '#76b900',
    lineColor: '#76b900',
    secondaryColor: '#161616',
    tertiaryColor: '#161616',
    fontFamily: 'Noto Sans TC, sans-serif',
    fontSize: '15px',
  },
}))
