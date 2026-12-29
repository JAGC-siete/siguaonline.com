/**
 * Flat drawings of the Sigua Online brand: the market awning, the logo and the category goods.
 * Brown 6 px outlines and palette fills, drawn on a 140 × 140 box. Static strings, never user data.
 */

import type { VendorCategoryWithPage } from '../../lib/mercado/categories'

const INK = 'stroke="#2A1810" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"'

const CATEGORY_ART: Record<VendorCategoryWithPage, string> = {
  comida: `<g fill="none" stroke="#D9C7AC" stroke-width="7" stroke-linecap="round"><path d="M46 50q-10-11 0-22t0-22"/><path d="M70 50q-10-11 0-22t0-22"/><path d="M94 50q-10-11 0-22t0-22"/></g><g ${INK}><path d="M12 74H128Q124 118 92 127H48Q16 118 12 74Z" fill="#B93C0B"/><ellipse cx="70" cy="74" rx="58" ry="14" fill="#F2B632"/><path d="M46 127H94V137H46Z" fill="#B93C0B"/></g><circle cx="48" cy="73" r="6" fill="#2F7D4F"/><circle cx="73" cy="78" r="6" fill="#FFFAF3"/><circle cx="95" cy="72" r="6" fill="#B93C0B"/>`,
  verduras: `<g ${INK}><path d="M44 46Q30 20 46 10Q52 30 58 44Z" fill="#2F7D4F"/><path d="M58 44Q62 16 82 14Q76 36 66 48Z" fill="#2F7D4F"/><path d="M38 52Q62 36 80 56L34 134Q24 138 22 128Z" fill="#B93C0B"/><path d="M44 74L56 80M36 94L48 100" fill="none"/><path d="M84 136Q76 96 96 76Q118 64 130 86Q136 116 112 136Z" fill="#2F7D4F"/><path d="M104 136Q100 104 112 86" fill="none"/></g>`,
  frutas: `<g ${INK}><circle cx="52" cy="90" r="40" fill="#F2B632"/><path d="M52 50Q50 34 58 24" fill="none"/><path d="M58 30Q76 16 90 26Q76 42 58 30Z" fill="#2F7D4F"/><circle cx="104" cy="104" r="30" fill="#B93C0B"/><path d="M104 74Q106 62 114 56" fill="none"/></g><circle cx="38" cy="78" r="7" fill="#FFFAF3"/><circle cx="94" cy="96" r="5" fill="#FFFAF3"/>`,
  carnes: `<g ${INK}><path d="M20 70Q18 30 64 26Q116 22 122 62Q126 100 92 114Q60 126 40 112Q22 100 20 70Z" fill="#B93C0B"/><path d="M40 70Q44 48 66 46Q96 46 100 66" fill="none" stroke="#FFFAF3"/><circle cx="62" cy="82" r="14" fill="#FFFAF3"/><path d="M92 112L112 132" fill="none"/><circle cx="118" cy="130" r="8" fill="#FFFAF3"/></g>`,
  granos: `<g ${INK}><path d="M34 52Q20 96 28 128Q70 140 112 128Q120 96 106 52Z" fill="#D9C7AC"/><path d="M42 52Q70 62 98 52L104 34H36Z" fill="#F2B632"/><path d="M48 40Q70 22 92 40Z" fill="#B93C0B"/><path d="M52 88H88" fill="none"/></g><g fill="#B93C0B" stroke="#2A1810" stroke-width="4"><ellipse cx="56" cy="108" rx="9" ry="6"/><ellipse cx="76" cy="112" rx="9" ry="6"/><ellipse cx="94" cy="104" rx="9" ry="6"/></g>`,
  abarrotes: `<g ${INK}><path d="M24 50H90V134H24Z" fill="#D9C7AC"/><path d="M24 50L34 30H80L90 50" fill="#F2B632"/><rect x="34" y="70" width="46" height="34" rx="6" fill="#FFFAF3"/><rect x="96" y="60" width="32" height="74" rx="10" fill="#B93C0B"/><path d="M96 82H128M96 112H128" fill="none"/><rect x="104" y="44" width="16" height="16" rx="4" fill="#2F7D4F"/></g>`,
  ropa: `<g ${INK}><path d="M48 18L18 36L30 66L44 60V130H96V60L110 66L122 36L92 18Q70 40 48 18Z" fill="#2F7D4F"/><path d="M48 18Q70 40 92 18" fill="#F2B632"/><path d="M58 84H82" fill="none" stroke="#FFFAF3"/></g>`,
  calzado: `<g ${INK}><path d="M30 30H66V78Q90 84 116 90Q132 96 130 118H16Q12 70 30 30Z" fill="#B93C0B"/><path d="M14 118H130V130H14Z" fill="#2A1810"/><path d="M66 78L60 96M82 82L76 100M98 86L92 104" fill="none" stroke="#FFFAF3"/><path d="M30 30H66V46H28Z" fill="#F2B632"/></g>`,
  artesanias: `<g ${INK}><path d="M50 18H90V34Q118 52 116 88Q112 128 70 132Q28 128 24 88Q22 52 50 34Z" fill="#B93C0B"/><path d="M28 74H112V96H28Z" fill="#F2B632"/><path d="M40 85L52 78L64 92L76 78L88 92L100 78" fill="none"/><path d="M44 18H96" fill="none"/></g>`,
  ferreteria: `<g ${INK}><path d="M58 36H74V88H58Z" fill="#F2B632"/><path d="M44 12H92V38H44Q34 26 16 32Q22 12 44 12Z" fill="#D9C7AC"/><path d="M91 38Q91 32 100 32Q109 32 109 38V66H91Z" fill="#B93C0B"/><rect x="8" y="78" width="124" height="59" rx="12" fill="#2F7D4F"/><path d="M8 100H132" fill="none"/><rect x="58" y="91" width="24" height="20" rx="5" fill="#F2B632"/></g>`,
  salud: `<g ${INK}><rect x="30" y="38" width="80" height="99" rx="18" fill="#B93C0B"/><rect x="40" y="10" width="60" height="28" rx="8" fill="#F2B632"/><path d="M56 19V29M70 19V29M84 19V29" fill="none" stroke-width="5"/><path d="M30 62H110V118H30Z" fill="#FFFAF3"/></g><path d="M62 70H78V82H90V98H78V110H62V98H50V82H62Z" fill="#2F7D4F"/>`,
  belleza: `<g ${INK}><path d="M36 84H54V130Q54 137 45 137Q36 137 36 130Z" fill="#B93C0B"/><circle cx="45" cy="50" r="38" fill="#F2B632"/><circle cx="45" cy="50" r="24" fill="#FFFAF3"/><path d="M36 52L48 39" fill="none" stroke="#D9C7AC"/><path d="M93 74V46Q110 28 119 40V74Z" fill="#B93C0B"/><path d="M89 72H123V92H89Z" fill="#F2B632"/><path d="M83 90H129V137H83Z" fill="#2F7D4F"/></g>`,
  hospedaje: `<g ${INK}><path d="M6 44Q6 36 13 36Q20 36 20 44V137H6Z" fill="#F2B632"/><path d="M120 76Q120 68 127 68Q134 68 134 76V137H120Z" fill="#F2B632"/><rect x="20" y="96" width="100" height="26" fill="#FFFAF3"/><rect x="26" y="70" width="40" height="28" rx="11" fill="#FFFAF3"/><path d="M58 122V96Q58 80 76 80H120V122Z" fill="#2F7D4F"/><path d="M58 98H120" fill="none"/></g>`,
  servicios: `<g ${INK}><rect x="24" y="22" width="92" height="114" rx="14" fill="#D9C7AC"/><rect x="48" y="12" width="44" height="22" rx="8" fill="#B93C0B"/><path d="M40 62L50 72L66 54M40 98L50 108L66 90" fill="none" stroke="#2F7D4F" stroke-width="8"/><path d="M76 64H100M76 100H100" fill="none"/></g>`,
}

/** For the "why buy here" ideas and the owner card. */
const SCENE_ART = {
  chat: `<g ${INK}><path d="M14 30Q14 16 28 16H112Q126 16 126 30V84Q126 98 112 98H58L32 124V98H28Q14 98 14 84Z" fill="#1F7A43"/><path d="M44 50H96M44 70H80" fill="none" stroke="#FFFAF3" stroke-width="8"/></g>`,
  canasta: `<g ${INK}><path d="M30 60Q30 14 70 14Q110 14 110 60" fill="none" stroke-width="8"/><path d="M14 60H126L114 132H26Z" fill="#B93C0B"/><path d="M22 82H118M26 106H114" fill="none"/><circle cx="46" cy="52" r="14" fill="#F2B632"/><circle cx="70" cy="48" r="14" fill="#2F7D4F"/><circle cx="94" cy="52" r="14" fill="#F2B632"/></g>`,
  carrito: `<g ${INK}><path d="M6 24H26L42 100H114L128 44H32" fill="none" stroke-width="8"/><path d="M36 44H126L114 100H44Z" fill="#F2B632"/><path d="M68 44L72 100M96 44L94 100" fill="none"/><circle cx="52" cy="122" r="11" fill="#2F7D4F"/><circle cx="106" cy="122" r="11" fill="#2F7D4F"/></g>`,
  sopa: CATEGORY_ART.comida,
} as const

export type SceneArt = keyof typeof SCENE_ART

function Drawing({ art, size, label }: { art: string; size: number; label?: string }) {
  return (
    <svg
      viewBox="0 0 140 140"
      width={size}
      height={size}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
      dangerouslySetInnerHTML={{ __html: art }}
    />
  )
}

export function CategoryArt({ category, size = 72 }: { category: VendorCategoryWithPage; size?: number }) {
  return <Drawing art={CATEGORY_ART[category]} size={size} />
}

export function SceneDrawing({ scene, size = 96, label }: { scene: SceneArt; size?: number; label?: string }) {
  return <Drawing art={SCENE_ART[scene]} size={size} label={label} />
}

const AWNING_TONES = {
  orange: ['#B93C0B', '#9A3007'],
  yellow: ['#F2B632', '#E0A21F'],
  green: ['#2F7D4F', '#256640'],
} as const

export type AwningTone = keyof typeof AWNING_TONES

/** Two canvas flaps with a wavy edge. Never two flaps of one colour, never the section's own colour. */
export function Awning({ left, right, className }: { left: AwningTone; right: AwningTone; className?: string }) {
  const [l, lShade] = AWNING_TONES[left]
  const [r, rShade] = AWNING_TONES[right]
  return (
    <svg aria-hidden="true" viewBox="0 0 1080 250" preserveAspectRatio="none" className={className}>
      <path d="M560 0H1080V150Q960 190 850 128Q700 214 560 96Z" fill={r} />
      <path d="M850 0V128Q960 190 1080 150V0Z" fill={rShade} />
      <path d="M0 0H640Q650 60 668 104Q520 214 352 132Q170 250 0 158Z" fill={l} />
      <path d="M352 0V132Q170 250 0 158V0Z" fill={lShade} />
    </svg>
  )
}

export function LogoMark({ width = 64 }: { width?: number }) {
  return (
    <svg aria-hidden="true" viewBox="160 246 760 330" width={width} height={Math.round((width * 330) / 760)}>
      <path d="M170 270H318V480Q244 590 170 480Z" fill="#B93C0B" />
      <path d="M318 270H466V480Q392 590 318 480Z" fill="#F2B632" />
      <path d="M466 270H614V480Q540 590 466 480Z" fill="#2F7D4F" />
      <path d="M614 270H762V480Q688 590 614 480Z" fill="#F2B632" />
      <path d="M762 270H910V480Q836 590 762 480Z" fill="#B93C0B" />
      <rect x="160" y="246" width="760" height="34" rx="17" fill="#2A1810" />
    </svg>
  )
}

/** Pin and clock for a business's place and hours. Palette fill, brown stroke, 20 px. */
export function PinIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" className={className}>
      <path d="M12 22s7-6.6 7-12a7 7 0 0 0-14 0c0 5.4 7 12 7 12Z" fill="#B93C0B" stroke="#2A1810" strokeWidth="2" />
      <circle cx="12" cy="10" r="2.6" fill="#FFFAF3" />
    </svg>
  )
}

export function ClockIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" className={className}>
      <circle cx="12" cy="12" r="9" fill="#F2B632" stroke="#2A1810" strokeWidth="2" />
      <path d="M12 7v5l3 2" fill="none" stroke="#2A1810" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export function CashIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" className={className}>
      <rect x="2" y="6" width="20" height="12" rx="2" fill="#2F7D4F" stroke="#2A1810" strokeWidth="2" />
      <circle cx="12" cy="12" r="3" fill="#FFFAF3" stroke="#2A1810" strokeWidth="2" />
    </svg>
  )
}

export function BankIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" className={className}>
      <path d="M3 9L12 3L21 9Z" fill="#F2B632" stroke="#2A1810" strokeWidth="2" strokeLinejoin="round" />
      <path d="M6 10V17M10 10V17M14 10V17M18 10V17" stroke="#2A1810" strokeWidth="2" />
      <path d="M3 20H21" stroke="#2A1810" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}
