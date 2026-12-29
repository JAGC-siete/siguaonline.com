import localFont from 'next/font/local'

/** Self-hosted like Montserrat in _app: next/font/google fails in Docker builds without network. */
export const displayFont = localFont({
  src: '../../../public/fonts/plus-jakarta-sans/plus-jakarta-sans-latin-wght-normal.woff2',
  weight: '200 800',
  display: 'swap',
  variable: '--font-wyc-display',
})

export const bodyFont = localFont({
  src: '../../../public/fonts/inter/inter-latin-wght-normal.woff2',
  weight: '100 900',
  display: 'swap',
  variable: '--font-wyc-body',
})
