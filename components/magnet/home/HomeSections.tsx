import Link from 'next/link'
import type { ReactNode } from 'react'
import {
  ArrowRight,
  Calculator,
  CalendarCheck,
  CalendarClock,
  ChevronDown,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquareText,
  NotebookPen,
  Package,
  SearchX,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { ExampleScreen } from './ExampleScreens'
import PhoneFrame from './PhoneFrame'
import { Container, focusRing, primaryButton } from './ui'
import { DEMO_LOCAL_COPY } from '../../../lib/magnet/demo-local'
import {
  HOME_EXAMPLES_COPY,
  HOME_EXAMPLE_IDS,
  HOME_FAQ,
  HOME_FLOAT_LABEL,
  HOME_FOOTER_COPY,
  HOME_OFFER_COPY,
  HOME_PROBLEM_SOLUTIONS,
  HOME_STEPS_COPY,
  homeExamplePath,
  webycitasWhatsAppHref,
} from '../../../lib/magnet/home'
import { PRIVACY_PUBLIC_PATH, TERMS_PUBLIC_PATH } from '../../../lib/marketing/legal-paths'
import { trackCTAClick } from '../../../lib/analytics/googleAds'
import { cn } from '../../../lib/utils'

const copy = DEMO_LOCAL_COPY

function SectionTitle({ id, dark, children, lead }: { id: string; dark?: boolean; children: ReactNode; lead?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <h2
        id={id}
        className={cn(
          'font-display text-[32px] font-extrabold leading-tight tracking-[-0.02em] sm:text-[44px]',
          dark ? 'text-white' : 'text-wyc-ink'
        )}
      >
        {children}
      </h2>
      {lead ? (
        <p className={cn('mt-4 text-[17px] leading-relaxed', dark ? 'text-white/70' : 'text-wyc-gray')}>{lead}</p>
      ) : null}
    </div>
  )
}

function IconBox({ icon: Icon, dark }: { icon: LucideIcon; dark?: boolean }) {
  return (
    <span
      className={cn(
        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
        dark ? 'bg-white/[0.06] text-white' : 'bg-wyc-green/10 text-green-800'
      )}
    >
      <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden />
    </span>
  )
}

const PROBLEM_ICONS: LucideIcon[] = [SearchX, CalendarClock, MessageSquareText, NotebookPen]

export function HomeProblems() {
  return (
    <section aria-labelledby="problema-title" id="problema" className="scroll-mt-20 bg-wyc-bone py-16 sm:py-24">
      <Container>
        <SectionTitle id="problema-title">{copy.problem.title}</SectionTitle>
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {copy.problem.items.map((item, index) => (
            <li key={item.title} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <IconBox icon={PROBLEM_ICONS[index]} />
              <h3 className="mt-4 font-display text-lg font-extrabold leading-snug tracking-[-0.01em] text-wyc-ink">
                {item.title}
              </h3>
              <p className="mt-2 flex-1 text-[15px] leading-relaxed text-wyc-gray">{item.body}</p>
              <p className="mt-4 flex items-start gap-2 border-t border-slate-200 pt-4 text-[15px] font-semibold text-green-800">
                <ArrowRight className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden />
                {HOME_PROBLEM_SOLUTIONS[index]}
              </p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}

const OFFER_ICONS: LucideIcon[] = [Globe, MapPin, CalendarCheck, Package, Users, Calculator]

export function HomeOffer({ onCta }: { onCta: () => void }) {
  const steps = copy.offer.steps
  const core = steps.slice(0, 2)
  const modules = steps.slice(2)
  return (
    <section aria-labelledby="oferta-title" id="como-funciona" className="scroll-mt-20 bg-wyc-night py-16 sm:py-24">
      <Container>
        <SectionTitle id="oferta-title" dark>
          {copy.offer.title}
        </SectionTitle>
        <ul className="mt-10 grid gap-5 md:grid-cols-2">
          {core.map((step, index) => (
            <li key={step.title} className="rounded-2xl border border-wyc-line bg-wyc-slate p-6 sm:p-8">
              <div className="flex items-center justify-between gap-3">
                <IconBox icon={OFFER_ICONS[index]} dark />
                <span className="rounded-full bg-wyc-green/15 px-3 py-1 text-sm font-bold text-green-300">
                  {HOME_OFFER_COPY.included}
                </span>
              </div>
              <h3 className="mt-5 font-display text-2xl font-extrabold tracking-[-0.02em] text-white">{step.title}</h3>
              <p className="mt-2 text-[17px] leading-relaxed text-white/75">{step.body}</p>
            </li>
          ))}
        </ul>
        <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {modules.map((step, index) => {
            const badge = 'badge' in step ? step.badge : undefined
            return (
              <li key={step.title} className="flex flex-col rounded-2xl border border-wyc-line bg-wyc-slate p-6">
                <IconBox icon={OFFER_ICONS[index + 2]} dark />
                {/* Badge under the title, never beside it: it used to cover the module name */}
                <h3 className="mt-4 font-display text-lg font-extrabold tracking-[-0.01em] text-white">{step.title}</h3>
                {badge ? (
                  <span className="mt-2 self-start rounded-full border border-wyc-amber/30 bg-wyc-amber/15 px-2.5 py-1 text-xs font-bold text-wyc-amber-soft">
                    {badge}
                  </span>
                ) : null}
                <p className="mt-3 text-[15px] leading-relaxed text-white/70">{step.body}</p>
              </li>
            )
          })}
        </ul>
        <div className="mt-10 flex justify-center">
          <button type="button" className={primaryButton} onClick={onCta}>
            {copy.offer.cta}
          </button>
        </div>
      </Container>
    </section>
  )
}

export function HomeExamples() {
  return (
    <section aria-labelledby="ejemplos-title" id="ejemplos" className="scroll-mt-20 bg-white py-16 sm:py-24">
      <Container>
        <SectionTitle id="ejemplos-title" lead={HOME_EXAMPLES_COPY.lead}>
          {HOME_EXAMPLES_COPY.title}
        </SectionTitle>
        {/* Swipeable row on phones; three columns from tablet up */}
        <ul className="-mx-4 mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 pt-4 md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0">
          {HOME_EXAMPLE_IDS.map((id) => (
            <li key={id} className="w-[80%] max-w-[300px] shrink-0 snap-center md:w-auto md:max-w-none">
              <Link
                href={homeExamplePath(id)}
                onClick={() => trackCTAClick(`ejemplo_${id}`, 'home_examples')}
                className={cn('group block rounded-[2.5rem]', focusRing)}
              >
                <PhoneFrame label={HOME_EXAMPLES_COPY.badge} className="transition-transform duration-200 group-hover:-translate-y-1 motion-reduce:transition-none">
                  <ExampleScreen id={id} height={420} />
                </PhoneFrame>
                <span className="mt-5 block text-center">
                  <span className="block text-sm font-semibold text-wyc-gray">{HOME_EXAMPLES_COPY.kinds[id]}</span>
                  <span className="mt-1 inline-flex items-center gap-1.5 font-semibold text-green-800 group-hover:underline">
                    {HOME_EXAMPLES_COPY.open}
                    <ArrowRight className="h-4 w-4" strokeWidth={2.25} aria-hidden />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}

export function HomeSteps() {
  return (
    <section aria-labelledby="pasos-title" id="pasos" className="scroll-mt-20 bg-wyc-bone py-16 sm:py-24">
      <Container>
        <SectionTitle id="pasos-title">{HOME_STEPS_COPY.title}</SectionTitle>
        <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {HOME_STEPS_COPY.steps.map((step, index) => (
            <li key={step.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-wyc-night font-display text-lg font-extrabold text-white">
                {index + 1}
              </span>
              <h3 className="mt-4 font-display text-lg font-extrabold leading-snug tracking-[-0.01em] text-wyc-ink">
                {step.title}
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-wyc-gray">{step.body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-center text-[17px] font-semibold text-wyc-ink">{HOME_STEPS_COPY.delivery}</p>
      </Container>
    </section>
  )
}

export function HomeFaq() {
  return (
    <section aria-labelledby="faq-title" id="preguntas" className="scroll-mt-20 bg-white py-16 sm:py-24">
      <Container className="max-w-[800px]">
        <SectionTitle id="faq-title">Preguntas frecuentes</SectionTitle>
        <div className="mt-10 space-y-3">
          {HOME_FAQ.map((item) => (
            // Native <details>: keyboard (Enter/Space) and screen readers work without extra ARIA.
            <details key={item.question} name="home-faq" className="group rounded-2xl border border-slate-200 bg-white shadow-sm">
              <summary
                className={cn(
                  'flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left text-[17px] font-semibold text-wyc-ink [&::-webkit-details-marker]:hidden',
                  focusRing
                )}
              >
                {item.question}
                <ChevronDown
                  className="h-5 w-5 shrink-0 text-wyc-gray transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none"
                  strokeWidth={1.75}
                  aria-hidden
                />
              </summary>
              <p className="px-5 pb-5 text-[17px] leading-relaxed text-wyc-gray">{item.answer}</p>
            </details>
          ))}
        </div>
        <p className="mt-8 text-center text-[17px] text-wyc-gray">
          ¿Otra duda?{' '}
          <a
            href={webycitasWhatsAppHref()}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackCTAClick('whatsapp', 'home_faq')}
            className={cn('rounded font-semibold text-green-800 underline underline-offset-4', focusRing)}
          >
            Pregúntanos por WhatsApp
          </a>
        </p>
      </Container>
    </section>
  )
}

export function HomeFooter() {
  return (
    <footer className="border-t border-wyc-line bg-wyc-night pb-28 pt-12 md:pb-12">
      <Container className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-wyc-green">
              <MapPin className="h-[18px] w-[18px] text-wyc-night" strokeWidth={2.25} aria-hidden />
            </span>
            <span className="font-display text-lg font-extrabold tracking-[-0.02em] text-white">Webycitas</span>
          </p>
          <p className="mt-3 text-[15px] text-white/70">{HOME_FOOTER_COPY.tagline}</p>
        </div>
        <ul className="space-y-2 text-[15px] text-white/75">
          <li>
            <a
              href={webycitasWhatsAppHref()}
              target="_blank"
              rel="noopener noreferrer"
              className={cn('inline-flex min-h-[32px] items-center gap-2 rounded hover:text-white', focusRing)}
            >
              <MessageCircle className="h-4 w-4" strokeWidth={1.75} aria-hidden />
              {HOME_FOOTER_COPY.whatsapp}
            </a>
          </li>
          <li className="flex items-center gap-2">
            <Mail className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            {HOME_FOOTER_COPY.email}
          </li>
          <li className="flex items-center gap-2">
            <MapPin className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            {HOME_FOOTER_COPY.country}
          </li>
        </ul>
        <nav aria-label="Enlaces legales" className="flex flex-col gap-2 text-[15px]">
          <Link href={PRIVACY_PUBLIC_PATH} className={cn('min-h-[32px] rounded text-white/75 hover:text-white', focusRing)}>
            {copy.form.privacy}
          </Link>
          <Link href={TERMS_PUBLIC_PATH} className={cn('min-h-[32px] rounded text-white/75 hover:text-white', focusRing)}>
            {copy.form.terms}
          </Link>
        </nav>
      </Container>
    </footer>
  )
}

export function WhatsAppFloat() {
  return (
    <a
      href={webycitasWhatsAppHref()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={HOME_FLOAT_LABEL}
      title={HOME_FLOAT_LABEL}
      onClick={() => trackCTAClick('whatsapp', 'home_float')}
      className={cn(
        'fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-wyc-whatsapp text-white shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition-colors duration-150 hover:bg-wyc-whatsapp-hover motion-reduce:transition-none',
        focusRing
      )}
    >
      <MessageCircle className="h-7 w-7" strokeWidth={1.75} aria-hidden />
    </a>
  )
}
