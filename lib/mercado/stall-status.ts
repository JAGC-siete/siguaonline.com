import { HONDURAS_TIMEZONE } from '../timezone'

/** 0 = Sunday … 6 = Saturday, like Date#getDay. */
export interface OpeningWindow {
  days: number[]
  startMin: number
  /** 1440 = midnight at the end of the day. */
  endMin: number
}

const EVERY_DAY = [1, 2, 3, 4, 5, 6, 0]
const DAY = '(lun(?:es)?|mar(?:tes)?|mi[eé](?:rcoles)?|jue(?:ves)?|vie(?:rnes)?|s[aá]b(?:ados?)?|dom(?:ingos?)?)\\.?(?![a-záéíóúñ])'
const DAY_RANGE = new RegExp(`(?<![a-záéíóúñ])${DAY}(?:\\s*(?:–|-|—|a|al)\\s*${DAY})?`, 'gi')
const TIME = '(\\d{1,2}):(\\d{2})\\s*([ap]\\.?\\s?m\\.?)?'
const TIME_RANGE = new RegExp(`${TIME}\\s*(?:–|-|—|a)\\s*${TIME}`, 'gi')
const ALL_DAY = /24\s*(?:horas|hrs?|h)\b/i
/** Words that change the meaning of the days around them in ways we do not try to read. */
const UNREADABLE = /excepto|menos|salvo|hasta|emergencia|domicilio/i
/** Without "am/pm", a start this early is almost always the afternoon ("1:00–5:00"). */
const EARLIEST_BARE_START = 5 * 60

function dayIndex(token: string): number {
  const key = token.slice(0, 3).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  return ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab'].indexOf(key)
}

function daysIn(text: string): number[] {
  if (/todos los d[ií]as|diario/i.test(text)) return EVERY_DAY
  const days = new Set<number>()
  for (const part of text.split(/[,;·|]/)) {
    if (/cerrado/i.test(part)) continue
    for (const match of part.matchAll(DAY_RANGE)) {
      const from = dayIndex(match[1]!)
      const to = match[2] ? dayIndex(match[2]) : from
      for (let day = from; ; day = (day + 1) % 7) {
        days.add(day)
        if (day === to) break
      }
    }
  }
  return EVERY_DAY.filter((day) => days.has(day))
}

function minutesOf(hour: string, minute: string, meridiem: string | undefined): number | null {
  let h = Number(hour)
  const m = Number(minute)
  if (m > 59) return null
  if (meridiem) {
    if (h < 1 || h > 12) return null
    h = (h % 12) + (/^p/i.test(meridiem) ? 12 : 0)
  }
  return h * 60 + m <= 1440 ? h * 60 + m : null
}

/** Days named in a part that says "cerrado". */
function closedDays(note: string): number[] {
  return note
    .replace(TIME_RANGE, ',')
    .split(/[,;·|()]/)
    .filter((part) => /cerrado/i.test(part))
    .flatMap((part) => daysIn(part.replace(/cerrado/gi, ' ')))
}

/** Text around the ranges we did read that still talks about days or times: the note says more than we understood. */
function hasUnreadHours(text: string): boolean {
  const rest = text.split(/[,;·|()]/).filter((part) => !/cerrado/i.test(part)).join(',')
  return /\d|fin(?:es)? de semana/i.test(rest)
}

/**
 * Reads the free-text hours note ("Lun–Vie 7:30–18:00, Sáb 7:30–16:00") into one entry per time
 * range. null when the days or the times are not clear: we would rather publish no structured
 * hours than wrong ones. The note itself is still shown as the owner wrote it.
 */
export function parseOpeningWindows(hoursNote: string | null): OpeningWindow[] | null {
  if (!hoursNote || UNREADABLE.test(hoursNote)) return null
  const closed = closedDays(hoursNote)
  const agrees = (windows: OpeningWindow[]) =>
    windows.some((window) => window.days.some((day) => closed.includes(day))) ? null : windows

  const ranges = [...hoursNote.matchAll(TIME_RANGE)]
  if (ranges.length === 0) {
    if (!ALL_DAY.test(hoursNote) || /\d/.test(hoursNote.replace(ALL_DAY, ''))) return null
    const days = daysIn(hoursNote)
    return agrees([{ days: days.length > 0 ? days : EVERY_DAY, startMin: 0, endMin: 1440 }])
  }

  const windows: OpeningWindow[] = []
  let previousDays: number[] = []
  let cursor = 0
  for (const match of ranges) {
    const label = hoursNote.slice(cursor, match.index)
    cursor = match.index + match[0].length
    if (hasUnreadHours(label)) return null

    const found = daysIn(label)
    // "Lun–Vie 8:00–12:00 y 13:00–17:00": a second range with no day of its own keeps the last ones.
    const days = found.length > 0 ? found : /[a-záéíóúñ]{2,}/i.test(label) ? [] : previousDays
    const [, startHour, startMinute, startMeridiem, endHour, endMinute, endMeridiem] = match
    const startMin = minutesOf(startHour!, startMinute!, startMeridiem)
    const endMin = minutesOf(endHour!, endMinute!, endMeridiem)
    if (
      days.length === 0 ||
      startMin === null ||
      endMin === null ||
      Boolean(startMeridiem) !== Boolean(endMeridiem) ||
      endMin <= startMin ||
      (!startMeridiem && startMin < EARLIEST_BARE_START) ||
      windows.some((earlier) => startMin < earlier.endMin && earlier.days.some((day) => days.includes(day)))
    ) {
      return null
    }
    windows.push({ days, startMin, endMin })
    previousDays = days
  }

  const tail = hoursNote.slice(cursor)
  if (hasUnreadHours(tail) || daysIn(tail).length > 0) return null
  return agrees(windows)
}

function hondurasClock(now: Date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: HONDURAS_TIMEZONE,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now)
  const read = (type: string) => parts.find((part) => part.type === type)?.value ?? ''

  return {
    day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(read('weekday')),
    minutes: Number(read('hour')) * 60 + Number(read('minute')),
  }
}

/** null when the listing has no hours we can read: say nothing instead of guessing. */
export function isOpenNow(hoursNote: string | null, now = new Date()): boolean | null {
  const windows = parseOpeningWindows(hoursNote)
  if (!windows) return null
  const { day, minutes } = hondurasClock(now)
  return windows.some(
    (window) => window.days.includes(day) && minutes >= window.startMin && minutes < window.endMin
  )
}
