/*
 * An anonymous counter shared by everyone who plays, kept by Abacus (abacus.jasoncameron.dev, free,
 * no account). Two numbers, nothing personal: how many different phones have ever opened the game
 * (each counts itself once) and how many questions are played each week. Offline, the questions
 * wait on the phone and are sent later.
 */

const API = 'https://abacus.jasoncameron.dev'
/** The real counters; in development a test namespace, so trying the game does not count. */
const NAMESPACE = import.meta.env.DEV ? 'parkflung-prova' : 'parkflung-jonnyjr-02'
const PEOPLE = 'persone'
const COUNTED_KEY = 'parkflung:contato'
const WAITING_KEY = 'parkflung:da-contare'

/** "2026-w49": the ISO week of a day (weeks start on Monday). */
export function weekKey(date: Date = new Date()): string {
  const day = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const weekday = day.getUTCDay() || 7
  day.setUTCDate(day.getUTCDate() + 4 - weekday)
  const yearStart = Date.UTC(day.getUTCFullYear(), 0, 1)
  const week = Math.ceil(((day.getTime() - yearStart) / 86_400_000 + 1) / 7)
  return `${day.getUTCFullYear()}-w${String(week).padStart(2, '0')}`
}

function questionsKey(week: string): string {
  return `domande-${week}`
}

async function hit(key: string): Promise<boolean> {
  try {
    const response = await fetch(`${API}/hit/${NAMESPACE}/${key}`)
    return response.ok
  } catch {
    return false
  }
}

async function get(key: string): Promise<number | null> {
  try {
    const response = await fetch(`${API}/get/${NAMESPACE}/${key}`)
    // A counter nobody has hit yet does not exist: that is a zero.
    if (response.status === 404 || response.status === 400) return 0
    if (!response.ok) return null
    const data = (await response.json()) as { value?: number }
    return typeof data.value === 'number' ? data.value : 0
  } catch {
    return null
  }
}

function readWaiting(): Record<string, number> {
  try {
    const data = JSON.parse(localStorage.getItem(WAITING_KEY) ?? '{}') as Record<string, number>
    return data && typeof data === 'object' ? data : {}
  } catch {
    return {}
  }
}

function writeWaiting(waiting: Record<string, number>) {
  try {
    if (Object.keys(waiting).length === 0) localStorage.removeItem(WAITING_KEY)
    else localStorage.setItem(WAITING_KEY, JSON.stringify(waiting))
  } catch {
    // Without storage a question played offline is simply not counted.
  }
}

let sending = false

/** Sends the questions still waiting (played offline), one by one. */
async function flush() {
  if (sending) return
  sending = true
  try {
    const waiting = readWaiting()
    for (const week of Object.keys(waiting)) {
      while ((waiting[week] ?? 0) > 0) {
        if (!(await hit(questionsKey(week)))) {
          writeWaiting(waiting)
          return
        }
        waiting[week]! -= 1
        if (waiting[week] === 0) delete waiting[week]
        writeWaiting(waiting)
      }
    }
  } finally {
    sending = false
  }
}

/** One more question played this week (any outcome, a pass included). */
export function countQuestion(): void {
  const waiting = readWaiting()
  const week = weekKey()
  waiting[week] = (waiting[week] ?? 0) + 1
  writeWaiting(waiting)
  void flush()
}

/** At start: this phone counts itself once among the people, and the questions left waiting go. */
export function installCounter(): void {
  void (async () => {
    try {
      if (!localStorage.getItem(COUNTED_KEY) && (await hit(PEOPLE))) localStorage.setItem(COUNTED_KEY, '1')
    } catch {
      // Counted another time.
    }
    await flush()
  })()
}

export interface Counts {
  people: number
  thisWeek: number
  lastWeek: number
}

/** The numbers as they are now, or null without a connection. */
export async function readCounts(now: Date = new Date()): Promise<Counts | null> {
  const lastWeekDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7)
  const [people, thisWeek, lastWeek] = await Promise.all([
    get(PEOPLE),
    get(questionsKey(weekKey(now))),
    get(questionsKey(weekKey(lastWeekDay))),
  ])
  if (people === null || thisWeek === null || lastWeek === null) return null
  return { people, thisWeek, lastWeek }
}
