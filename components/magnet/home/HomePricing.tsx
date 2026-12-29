import { useState } from 'react'
import { Check, MessageCircle } from 'lucide-react'
import { Container, Price, focusRing, outlineButtonDark, primaryButton } from './ui'
import { DEMO_LOCAL_COPY, WEBYCITAS_PRICING_PACKS, formatLempiras } from '../../../lib/magnet/demo-local'
import {
  HOME_PLAN_FEATURES,
  HOME_PRICING_COPY,
  HOME_RECOMMENDED_PLAN,
  modularExample,
  webycitasWhatsAppHref,
  yearlyAmount,
  yearlySaving,
  type BillingPeriod,
} from '../../../lib/magnet/home'
import { trackCTAClick } from '../../../lib/analytics/googleAds'
import { cn } from '../../../lib/utils'

const copy = HOME_PRICING_COPY

export default function HomePricing({ onCta }: { onCta: (planId: string) => void }) {
  const [period, setPeriod] = useState<BillingPeriod>('monthly')

  return (
    <section id="precios" aria-labelledby="precios-title" className="scroll-mt-20 bg-wyc-night py-16 sm:py-24">
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <h2
            id="precios-title"
            className="font-display text-[32px] font-extrabold leading-tight tracking-[-0.02em] text-white sm:text-[44px]"
          >
            {DEMO_LOCAL_COPY.pricing.title}
          </h2>
          <PeriodToggle period={period} onChange={setPeriod} />
        </div>

        <ul className="mt-10 grid gap-5 md:grid-cols-3 md:items-stretch">
          {WEBYCITAS_PRICING_PACKS.map((pack) => {
            const recommended = pack.id === HOME_RECOMMENDED_PLAN
            const amount = period === 'monthly' ? pack.monthly : yearlyAmount(pack.monthly)
            const unit = period === 'monthly' ? '/mes' : '/año'
            return (
              <li
                key={pack.id}
                className={cn(
                  'relative flex flex-col rounded-2xl border bg-wyc-slate p-6 sm:p-7',
                  recommended ? 'border-wyc-amber md:-my-3 md:py-10' : 'border-wyc-line'
                )}
              >
                {recommended ? (
                  <span className="absolute -top-3 left-6 rounded-full bg-wyc-amber px-3 py-1 text-xs font-bold uppercase tracking-wide text-wyc-night">
                    {copy.recommended}
                  </span>
                ) : null}
                <h3 className="font-display text-xl font-extrabold tracking-[-0.01em] text-white">{pack.name}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-white/70">{pack.blurb}</p>

                <p className="mt-6 flex flex-wrap items-baseline gap-x-1.5 text-white">
                  <Price amount={formatLempiras(amount)} prefix={pack.perModule ? '+' : undefined} className="text-[44px] leading-none" />
                  <span className="text-base font-medium text-white/70">
                    {unit}
                    {pack.perModule ? ' por módulo' : ''}
                  </span>
                </p>
                <p className="mt-2 min-h-[1.5rem] text-sm font-semibold text-wyc-amber-soft">
                  {period === 'monthly'
                    ? `o ${formatLempiras(yearlyAmount(pack.monthly))} al año${pack.perModule ? ' por módulo' : ''}`
                    : `Te ahorras ${formatLempiras(yearlySaving(pack.monthly))}${pack.perModule ? ' por módulo' : ''}`}
                </p>

                <ul className="mt-6 flex-1 space-y-3 border-t border-wyc-line pt-6">
                  {HOME_PLAN_FEATURES[pack.id].map((feature) => (
                    <li key={feature} className="flex items-start gap-3 text-[15px] leading-snug text-white/85">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-wyc-green" strokeWidth={3} aria-hidden />
                      {feature}
                    </li>
                  ))}
                </ul>
                {pack.perModule ? <p className="mt-4 text-sm text-white/60">{modularExample(period)}</p> : null}

                <button
                  type="button"
                  className={cn(recommended ? primaryButton : outlineButtonDark, 'mt-7 w-full')}
                  onClick={() => onCta(pack.id)}
                >
                  {copy.cta}
                </button>
              </li>
            )
          })}
        </ul>

        <div className="mx-auto mt-10 max-w-2xl text-center">
          <p className="text-[15px] leading-relaxed text-white/70">{DEMO_LOCAL_COPY.pricing.note}</p>
          <a
            href={webycitasWhatsAppHref()}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackCTAClick('whatsapp', 'home_pricing')}
            className={cn(
              'mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg font-semibold text-white underline-offset-4 transition-colors duration-150 hover:underline',
              focusRing
            )}
          >
            <MessageCircle className="h-5 w-5 text-wyc-green" strokeWidth={1.75} aria-hidden />
            {copy.whatsapp}
          </a>
        </div>
      </Container>
    </section>
  )
}

function PeriodToggle({ period, onChange }: { period: BillingPeriod; onChange: (p: BillingPeriod) => void }) {
  const options: { id: BillingPeriod; label: string }[] = [
    { id: 'monthly', label: copy.monthly },
    { id: 'yearly', label: copy.yearly },
  ]
  return (
    <div className="mt-8 flex flex-col items-center gap-3">
      <div role="group" aria-label="Forma de pago" className="inline-flex rounded-xl border border-wyc-line bg-wyc-slate p-1">
        {options.map((option) => {
          const active = period === option.id
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(option.id)}
              className={cn(
                'min-h-[44px] min-w-[120px] rounded-lg px-5 text-[15px] font-semibold transition-colors duration-150',
                active ? 'bg-white text-wyc-ink' : 'text-white/75 hover:text-white',
                focusRing
              )}
            >
              {option.label}
            </button>
          )
        })}
      </div>
      <span
        className={cn(
          'rounded-full border px-3 py-1 text-sm font-semibold transition-colors duration-150',
          period === 'yearly'
            ? 'border-wyc-amber/40 bg-wyc-amber/15 text-wyc-amber-soft'
            : 'border-wyc-line text-white/60'
        )}
      >
        {period === 'yearly' ? copy.yearlyBadge : `Paga el año y llévate ${copy.yearlyBadge}`}
      </span>
    </div>
  )
}
