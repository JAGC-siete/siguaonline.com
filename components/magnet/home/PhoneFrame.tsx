import type { ReactNode } from 'react'
import { cn } from '../../../lib/utils'

/**
 * A phone drawn in CSS: no brand device photo, no image weight.
 * The "Ejemplo" label sits on the frame, outside the screen, so it never reads as part of a real business page.
 */
export default function PhoneFrame({
  label,
  className,
  children,
}: {
  label: string
  className?: string
  children: ReactNode
}) {
  return (
    <figure className={cn('relative mx-auto w-full max-w-[300px]', className)}>
      <div className="rounded-[2.5rem] border border-wyc-line bg-wyc-slate p-2.5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.6)]">
        <div className="relative overflow-hidden rounded-[2rem] bg-white">
          <div className="absolute left-1/2 top-2 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-wyc-night" aria-hidden />
          {children}
        </div>
      </div>
      <figcaption className="absolute -top-3 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-wyc-amber px-3 py-1 text-xs font-bold uppercase tracking-wide text-wyc-night">
        {label}
      </figcaption>
    </figure>
  )
}
