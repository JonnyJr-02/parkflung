/*
 * The feasts of the year. Three days before and three days after each one the whole game takes its
 * colours, its music and its decorations, every year by itself. Easter (and Carnival, 47 days
 * before it) move: they are worked out for each year.
 */

export type HolidayId = 'capodanno' | 'epifania' | 'carnevale' | 'pasqua' | 'ferragosto' | 'halloween' | 'natale'

export interface Holiday {
  id: HolidayId
  name: string
  /** "a Natale", "all'Epifania": for the trophy's name. */
  at: string
  icon: string
  /** The popup, the first time the game is opened in those days. */
  title: string
  greeting: string
  /** What changes, for the popup. */
  look: string
  /** The days, said in words, for the trophy. */
  days: string
}

export const HOLIDAYS: Record<HolidayId, Holiday> = {
  capodanno: {
    id: 'capodanno',
    at: "a Capodanno",
    name: 'Capodanno',
    icon: '🎆',
    title: 'È arrivato Capodanno!',
    greeting: 'Buon anno!',
    look: 'fuochi d\'artificio nel cielo, coriandoli dorati e un brindisi in musica',
    days: 'dal 29 dicembre al 3 gennaio',
  },
  epifania: {
    id: 'epifania',
    at: "all'Epifania",
    name: 'Epifania',
    icon: '🧹',
    title: 'È arrivata la Befana!',
    greeting: 'Buona Befana!',
    look: 'la Befana che vola sulla scopa, stelle che cadono e una filastrocca',
    days: 'dal 4 al 9 gennaio',
  },
  carnevale: {
    id: 'carnevale',
    at: "a Carnevale",
    name: 'Carnevale',
    icon: '🎭',
    title: 'È arrivato Carnevale!',
    greeting: 'Buon Carnevale!',
    look: 'coriandoli, stelle filanti, maschere nel cielo e musica da festa',
    days: 'dal sabato prima al venerdì dopo il martedì grasso',
  },
  pasqua: {
    id: 'pasqua',
    at: "a Pasqua",
    name: 'Pasqua',
    icon: '🐣',
    title: 'È arrivata la Pasqua!',
    greeting: 'Buona Pasqua!',
    look: 'colori di primavera, petali nel vento e un uovo che vola nel cielo',
    days: 'dal giovedì prima al mercoledì dopo Pasqua',
  },
  ferragosto: {
    id: 'ferragosto',
    at: "a Ferragosto",
    name: 'Ferragosto',
    icon: '🍉',
    title: 'È arrivato Ferragosto!',
    greeting: 'Buon Ferragosto!',
    look: 'colori d\'estate, un aereo con lo striscione e musica da spiaggia',
    days: 'dal 12 al 18 agosto',
  },
  halloween: {
    id: 'halloween',
    at: "a Halloween",
    name: 'Halloween',
    icon: '🎃',
    title: 'È arrivato Halloween!',
    greeting: 'Dolcetto o scherzetto!',
    look: 'pipistrelli e un fantasma nel cielo, zucche, foglie secche e una musica da brivido',
    days: 'dal 28 ottobre al 3 novembre',
  },
  natale: {
    id: 'natale',
    at: "a Natale",
    name: 'Natale',
    icon: '🎄',
    title: 'È arrivato il Natale!',
    greeting: 'Buon Natale!',
    look: 'la neve, la slitta di Babbo Natale nel cielo e Jingle Bells',
    days: 'dal 22 al 28 dicembre',
  },
}

/** How many days before and after the feast the game keeps its look. */
export const MARGIN_DAYS = 3

/** Easter Sunday (Gregorian calendar, the anonymous algorithm), at local midnight. */
export function easterSunday(year: number): Date {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return new Date(year, month - 1, day)
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

/** The day of each feast in a year. */
export function feastDays(year: number): Array<{ id: HolidayId; day: Date }> {
  const easter = easterSunday(year)
  return [
    { id: 'capodanno', day: new Date(year, 0, 1) },
    { id: 'epifania', day: new Date(year, 0, 6) },
    // Martedì grasso: 47 days before Easter.
    { id: 'carnevale', day: addDays(easter, -47) },
    { id: 'pasqua', day: easter },
    { id: 'ferragosto', day: new Date(year, 7, 15) },
    { id: 'halloween', day: new Date(year, 9, 31) },
    { id: 'natale', day: new Date(year, 11, 25) },
  ]
}

export interface ActiveHoliday {
  id: HolidayId
  /** Once a year: "natale-2026". The popup is shown once for each. */
  key: string
  /** The last day of the look. */
  until: Date
}

/** The feast that `date` belongs to (the nearer one when two are close), with its day. */
function feastOn(date: Date): { id: HolidayId; day: Date } | null {
  const today = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  let best: { id: HolidayId; day: Date; gap: number } | null = null
  for (const year of [today.getFullYear() - 1, today.getFullYear(), today.getFullYear() + 1]) {
    for (const feast of feastDays(year)) {
      const gap = Math.round((today.getTime() - feast.day.getTime()) / 86_400_000)
      if (Math.abs(gap) > MARGIN_DAYS) continue
      if (!best || Math.abs(gap) < Math.abs(best.gap)) best = { ...feast, gap }
    }
  }
  return best && { id: best.id, day: best.day }
}

/** The last day of a feast's look: three days after it, or the day before a nearer feast takes over. */
function lastDay(id: HolidayId, day: Date): Date {
  let until = addDays(day, MARGIN_DAYS)
  while (feastOn(until)?.id !== id) until = addDays(until, -1)
  return until
}

/**
 * The feast whose days (the feast ± 3 days) hold `date`, or null. When two are close (New Year
 * and the Epiphany), the nearer one wins.
 */
export function holidayOn(date: Date): ActiveHoliday | null {
  const feast = feastOn(date)
  if (!feast) return null
  return { id: feast.id, key: `${feast.id}-${feast.day.getFullYear()}`, until: lastDay(feast.id, feast.day) }
}

function isHolidayId(value: string | null): value is HolidayId {
  return value !== null && value in HOLIDAYS
}

/**
 * The feast of today. In development `?festa=natale` (or another feast) shows its look on any day,
 * and `?festa=no` none.
 */
export function activeHoliday(now: Date = new Date()): ActiveHoliday | null {
  if (import.meta.env.DEV && typeof location !== 'undefined') {
    const wanted = new URLSearchParams(location.search).get('festa')
    if (wanted === 'no') return null
    if (isHolidayId(wanted)) {
      const day = feastDays(now.getFullYear()).find((feast) => feast.id === wanted)!.day
      return { id: wanted, key: `${wanted}-prova`, until: lastDay(wanted, day) }
    }
  }
  return holidayOn(now)
}

/** "28 dicembre". */
export function dayInWords(date: Date): string {
  return date.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })
}
