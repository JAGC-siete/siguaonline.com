import { CalendarCheck, MapPin, MessageCircle, ShoppingBag } from 'lucide-react'
import { DEMO_LOCAL_CATALOGS } from '../../../lib/magnet/demo-local'
import { HOME_EXAMPLES_COPY, type HomeExampleId } from '../../../lib/magnet/home'

/**
 * Static, decorative screens for the CSS phones. Each example business has its own
 * colors so it never reads as Webycitas itself; the full interactive page lives on /ejemplos/*.
 */

const THEME: Record<HomeExampleId, { bg: string; accent: string }> = {
  barberia: { bg: '#7C2D12', accent: '#7C2D12' },
  ferreteria: { bg: '#1E3A8A', accent: '#1E3A8A' },
  clinica: { bg: '#115E59', accent: '#115E59' },
}

function ScreenHeader({ id, action }: { id: HomeExampleId; action: string }) {
  const catalog = DEMO_LOCAL_CATALOGS[id]
  const theme = THEME[id]
  return (
    <div className="px-4 pb-5 pt-10 text-white" style={{ backgroundColor: theme.bg }}>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-white/75">{catalog.label}</p>
      <p className="mt-1 font-display text-xl font-extrabold tracking-[-0.02em]">{catalog.shopName}</p>
      <p className="mt-1 flex items-center gap-1 text-xs text-white/80">
        <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
        <span className="truncate">{catalog.neighborhood}</span>
      </p>
      <p className="mt-0.5 text-xs text-white/75">{catalog.hours}</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <span
          className="flex h-9 items-center justify-center gap-1.5 rounded-lg bg-white text-xs font-bold"
          style={{ color: theme.accent }}
        >
          {id === 'ferreteria' ? (
            <ShoppingBag className="h-4 w-4" strokeWidth={1.75} />
          ) : (
            <CalendarCheck className="h-4 w-4" strokeWidth={1.75} />
          )}
          {action}
        </span>
        <span className="flex h-9 items-center justify-center gap-1.5 rounded-lg bg-wyc-whatsapp text-xs font-bold text-white">
          <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
          WhatsApp
        </span>
      </div>
    </div>
  )
}

function PriceList({ id, title, soldOutIndex }: { id: HomeExampleId; title: string; soldOutIndex?: number }) {
  return (
    <div className="px-4 py-4">
      <p className="text-xs font-bold uppercase tracking-wider text-wyc-gray">{title}</p>
      <ul className="mt-2 divide-y divide-slate-200">
        {DEMO_LOCAL_CATALOGS[id].items.map((item, index) => {
          const soldOut = index === soldOutIndex
          return (
            <li key={item.name} className="flex items-center justify-between gap-3 py-2.5">
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{item.name}</span>
                <span className="block truncate text-[11px] text-wyc-gray">{item.detail}</span>
              </span>
              {soldOut ? (
                <span className="shrink-0 rounded bg-red-700 px-2 py-0.5 text-[11px] font-bold text-white">
                  {HOME_EXAMPLES_COPY.soldOut}
                </span>
              ) : (
                <span className="shrink-0 text-sm font-bold tabular-nums">{item.price}</span>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

const CLINIC_SLOTS = ['8:00', '9:30', '11:00', '14:00', '15:30']

function ClinicBooking() {
  return (
    <div className="px-4 py-4">
      <p className="text-xs font-bold uppercase tracking-wider text-wyc-gray">Reserva tu cita</p>
      <p className="mt-2 text-sm font-semibold">Consulta general · 30 min</p>
      <p className="text-[11px] text-wyc-gray">Elige la hora que te queda</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {CLINIC_SLOTS.map((slot, index) => (
          <span
            key={slot}
            className={
              index === 1
                ? 'flex h-9 items-center justify-center rounded-lg text-xs font-bold text-white'
                : 'flex h-9 items-center justify-center rounded-lg border border-slate-300 text-xs font-semibold'
            }
            style={index === 1 ? { backgroundColor: THEME.clinica.bg } : undefined}
          >
            {slot}
          </span>
        ))}
      </div>
      <span
        className="mt-4 flex h-10 items-center justify-center rounded-lg text-sm font-bold text-white"
        style={{ backgroundColor: THEME.clinica.bg }}
      >
        Confirmar 9:30
      </span>
    </div>
  )
}

export function ExampleScreen({ id, height = 460 }: { id: HomeExampleId; height?: number }) {
  return (
    <div className="overflow-hidden bg-white text-wyc-ink" style={{ height }} aria-hidden>
      {id === 'barberia' ? (
        <>
          <ScreenHeader id="barberia" action="Reservar" />
          <PriceList id="barberia" title="Servicios" />
        </>
      ) : null}
      {id === 'ferreteria' ? (
        <>
          <ScreenHeader id="ferreteria" action="Pedir" />
          <PriceList id="ferreteria" title="Productos" soldOutIndex={1} />
        </>
      ) : null}
      {id === 'clinica' ? (
        <>
          <ScreenHeader id="clinica" action="Reservar" />
          <ClinicBooking />
        </>
      ) : null}
    </div>
  )
}
