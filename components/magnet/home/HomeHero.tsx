import { CalendarCheck, Check, MapPin, MessageCircle, Search } from 'lucide-react'
import PhoneFrame from './PhoneFrame'
import { Container, focusRing, primaryButton } from './ui'
import { DEMO_LOCAL_CATALOGS, DEMO_LOCAL_COPY, WEBYCITAS_LEAD_REF_NOTE, type WebycitasLeadRef } from '../../../lib/magnet/demo-local'
import { HOME_HERO_COPY, webycitasWhatsAppHref } from '../../../lib/magnet/home'
import { trackCTAClick } from '../../../lib/analytics/googleAds'
import { cn } from '../../../lib/utils'

const copy = DEMO_LOCAL_COPY.hero
const barberia = DEMO_LOCAL_CATALOGS.barberia

export default function HomeHero({ leadRef, onCta }: { leadRef?: WebycitasLeadRef; onCta: () => void }) {
  return (
    <section className="relative overflow-hidden bg-wyc-night pb-16 pt-6 sm:pb-24 sm:pt-12 lg:pt-16">
      <Container className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16">
        <div>
          {leadRef ? (
            <p className="mb-5 inline-flex max-w-full rounded-xl border border-wyc-line bg-wyc-slate px-3 py-1.5 text-sm leading-snug text-white/75">
              {WEBYCITAS_LEAD_REF_NOTE[leadRef]}
            </p>
          ) : null}
          <h1 className="font-display text-[40px] font-extrabold leading-[1.05] tracking-[-0.02em] text-white sm:text-[52px] lg:text-[64px]">
            {copy.headline}
          </h1>
          <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-white/75 sm:mt-6 sm:text-lg">
            {copy.subheadlineLead} <strong className="font-semibold text-white">{copy.subheadlineFeatures}</strong>{' '}
            {copy.subheadlineTail}
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:items-center sm:gap-5">
            <button type="button" className={cn(primaryButton, 'w-full sm:w-auto sm:px-8')} onClick={onCta}>
              {copy.ctaPrimary}
            </button>
            <a
              href={webycitasWhatsAppHref()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackCTAClick('whatsapp', 'home_hero')}
              className={cn(
                'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg text-base font-semibold text-white/85 underline-offset-4 transition-colors duration-150 hover:text-white hover:underline',
                focusRing
              )}
            >
              <MessageCircle className="h-5 w-5 text-wyc-green" strokeWidth={1.75} aria-hidden />
              {HOME_HERO_COPY.whatsappLink}
            </a>
          </div>
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 sm:mt-8" aria-label="Lo que te garantizamos">
            {HOME_HERO_COPY.guarantees.map((item) => (
              <li key={item} className="flex items-center gap-2 text-[15px] font-semibold text-white">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-wyc-green/20">
                  <Check className="h-3.5 w-3.5 text-wyc-green" strokeWidth={3} aria-hidden />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <HeroVisual />
      </Container>
    </section>
  )
}

/** Phone with the barbershop example and, over it, the "near me" search card from the current page. */
function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[420px] pb-28 pt-4">
      <SearchCard className="absolute bottom-0 left-0 z-30 w-[82%] sm:-left-6 lg:-left-14" />
      <PhoneFrame label={HOME_HERO_COPY.exampleBadge} className="ml-auto mr-1 sm:mr-6">
        <BarberiaScreen />
      </PhoneFrame>
    </div>
  )
}

function SearchCard({ className }: { className?: string }) {
  return (
    <div className={cn('rounded-2xl border border-wyc-line bg-wyc-slate p-4 shadow-[0_16px_40px_-16px_rgba(0,0,0,0.7)]', className)}>
      <div className="flex items-center gap-2 rounded-full border border-wyc-line bg-wyc-night px-3 py-2 text-sm text-white/75">
        <Search className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden />
        <span className="truncate">{barberia.mapsQuery}</span>
      </div>
      <div className="mt-3 flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-wyc-green/15">
          <MapPin className="h-5 w-5 text-wyc-green" strokeWidth={1.75} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white">{barberia.shopName}</p>
          <p className="text-[13px] text-white/60">{barberia.neighborhood}</p>
        </div>
      </div>
      <p className="mt-3 font-display text-base font-extrabold tracking-[-0.01em] text-wyc-amber-soft">
        {copy.mapsBenefit}
      </p>
    </div>
  )
}

/** Static, decorative mock: the real interactive example lives on its own page. */
function BarberiaScreen() {
  return (
    <div className="h-[460px] bg-white text-wyc-ink" aria-hidden>
      {/* The example business has its own colors so it never reads as Webycitas itself */}
      <div className="bg-[#7C2D12] px-4 pb-5 pt-10 text-white">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">{barberia.label}</p>
        <p className="mt-1 font-display text-xl font-extrabold tracking-[-0.02em]">{barberia.shopName}</p>
        <p className="mt-1 flex items-center gap-1 text-xs text-white/75">
          <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
          {barberia.neighborhood}
        </p>
        <p className="mt-0.5 text-xs text-white/60">{barberia.hours}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <span className="flex h-9 items-center justify-center gap-1.5 rounded-lg bg-white text-xs font-bold text-[#7C2D12]">
            <CalendarCheck className="h-4 w-4" strokeWidth={1.75} />
            Reservar
          </span>
          <span className="flex h-9 items-center justify-center gap-1.5 rounded-lg bg-wyc-whatsapp text-xs font-bold text-white">
            <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
            WhatsApp
          </span>
        </div>
      </div>
      <div className="px-4 py-4">
        <p className="text-xs font-bold uppercase tracking-wider text-wyc-gray">Servicios</p>
        <ul className="mt-2 divide-y divide-slate-200">
          {barberia.items.map((item) => (
            <li key={item.name} className="flex items-baseline justify-between gap-3 py-2.5">
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{item.name}</span>
                <span className="block truncate text-[11px] text-wyc-gray">{item.detail}</span>
              </span>
              <span className="shrink-0 text-sm font-bold tabular-nums">{item.price}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
