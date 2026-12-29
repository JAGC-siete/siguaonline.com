import type { ReactNode } from 'react'
import { cn } from '../../../lib/utils'

export const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wyc-amber'

const buttonBase = cn(
  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-6 text-base font-bold transition-colors duration-150 motion-reduce:transition-none',
  focusRing
)

/** Ink on green: 6.4:1, AA at any size. */
export const primaryButton = cn(buttonBase, 'bg-wyc-green text-wyc-night hover:bg-wyc-green-hover')

export const outlineButtonDark = cn(
  buttonBase,
  'border border-white/25 text-white hover:border-white/60 hover:bg-white/5'
)

export const whatsappButton = cn(buttonBase, 'bg-wyc-whatsapp text-white hover:bg-wyc-whatsapp-hover')

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('mx-auto w-full max-w-[1200px] px-4 sm:px-6', className)}>{children}</div>
}

/** "L." smaller than the figure; tabular numbers so the toggle doesn't make the price jump. */
export function Price({ amount, prefix, className }: { amount: string; prefix?: string; className?: string }) {
  const figure = amount.replace(/^L\.\s*/, '')
  return (
    <span className={cn('font-display font-extrabold tabular-nums tracking-[-0.02em]', className)}>
      {prefix ? <span className="text-[0.55em]">{prefix} </span> : null}
      <span className="text-[0.5em]">L. </span>
      {figure}
    </span>
  )
}
