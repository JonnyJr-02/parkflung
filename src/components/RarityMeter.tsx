import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { screenHeight } from '../game/keyboard'
import { sfx } from '../game/sound'
import { OUTCOMES, TIER_INFO, type Outcome } from '../game/tiers'

/** The smallest rung (pill height plus the gap, in CSS pixels) and the pill's share of it. */
const MIN_RUNG = 52
const MAX_RUNG = 124
const PILL_SHARE = 46 / 52
/** Pills stop growing here; a taller rung only spreads them apart. */
const MAX_PILL = 76
const INTRO_MS = 520
/** The rarer the answer, the longer the climb (same timings as the slot machine had). */
const CLIMB_MS: Record<Outcome, number> = { miss: 3200, c: 3800, n: 4600, r: 5400, e: 6400, t: 7600 }
/** How far the bar creeps past the answer's rung before falling back: it teases the next one. */
const TEASE: Record<Outcome, number> = { miss: 0.85, c: 0.35, n: 0.4, r: 0.45, e: 0.5, t: 0.4 }
/** Where the bar creeps to, in the bulb under the ladder, before pushing on to the bottom rung. */
const BELOW_MISS = 0.3
const SETTLE_MS = 450
const HOLD_MS = 1100
/** A false stop: how long the bar hangs there before it climbs on. */
const FAKE_HOLD_MS = 650
/** The climb after a false stop: a start, plus a little for each rung. */
const ON_MS = 1100
const ON_PER_RUNG_MS = 650
/** The chance of a false stop on each rung below the real one, and how many at most. */
const FAKE_CHANCE = 0.35
const MAX_FAKES = 2

/** Time from the start to `onDone` when the bar falls back onto the answer, without false stops. */
export function revealMs(outcome: Outcome): number {
  return INTRO_MS + CLIMB_MS[outcome] + SETTLE_MS + HOLD_MS
}

/**
 * How the reveal ends: true when the bar waits a rung below and then pushes on up to the answer,
 * false when it creeps towards the rung above and falls back onto the answer. Half and half for
 * every rarity, a miss included; Marco B. has nothing above, so it always goes up.
 */
export function pushesOn(outcome: Outcome, random: () => number = Math.random): boolean {
  return outcome === 't' || random() < 0.5
}

/** One stop of the bar: where it pauses (a rung's middle), how far it creeps, the rung that flickers. */
export interface ClimbStop {
  /** Level of the pause: a rung's middle (rung i is at i + 0.5), or 0 under the ladder. */
  pause: number
  /** How far the bar creeps towards the rung above before it stops. */
  far: number
  /** The rung above that flickers while the bar creeps. */
  tease: number
  /** Milliseconds to climb here from the stop before. */
  ms: number
  /** A false stop: after it the bar climbs on to the next one. */
  fake: boolean
}

/**
 * The stops of the bar, from the bottom up. The last one is the real one: there it falls back on
 * the answer, or pushes on to it. Before it, on the rungs below, the bar can stop as if it was
 * undecided, and then climb on higher instead: from the outside the false stops look just like the
 * real one. `ladder` goes from the bottom rung up; `target` is the answer's rung.
 */
export function planClimb(
  ladder: readonly Outcome[],
  target: number,
  pushOn: boolean,
  random: () => number = Math.random,
): { stops: ClimbStop[]; goal: number } {
  // The top rung (Marco B.) fills the thermometer right to the end; the others stop at their middle.
  const goal = target === ladder.length - 1 ? ladder.length : target + 0.5
  const realRung = pushOn ? target - 1 : target
  const apparent: Outcome | undefined = ladder[realRung]
  const realPause = realRung >= 0 ? realRung + 0.5 : 0
  const realFar = apparent ? realPause + TEASE[apparent] : BELOW_MISS
  const fakeRungs: number[] = []
  for (let rung = 0; rung < realRung; rung++) if (random() < FAKE_CHANCE) fakeRungs.push(rung)
  // At most two, the highest ones: the bar stops, then climbs on to the next stop.
  const chosen = fakeRungs.slice(-MAX_FAKES)
  const stops: ClimbStop[] = []
  let level = 0
  for (const rung of chosen) {
    const pause = rung + 0.5
    const far = pause + TEASE[ladder[rung]!]
    // The first stop is timed like a real stop on that rung, so its speed gives nothing away.
    const ms = stops.length === 0 ? CLIMB_MS[ladder[rung]!] : ON_MS + ON_PER_RUNG_MS * (far - level)
    stops.push({ pause, far, tease: rung + 1, ms, fake: true })
    level = far
  }
  const ms = stops.length === 0 ? CLIMB_MS[apparent ?? ladder[0]!] : ON_MS + ON_PER_RUNG_MS * Math.max(0.5, realFar - level)
  stops.push({ pause: realPause, far: realFar, tease: realRung + 1, ms, fake: false })
  return { stops, goal }
}

function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
}

function buzz(ms: number) {
  try {
    navigator.vibrate?.(ms)
  } catch {
    // Haptics are a bonus.
  }
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 4)

/**
 * The rarities light up from the bottom while a thermometer beside them fills up, slower and
 * slower; at a stop the rung above flickers and the bar either falls back, pushes on to it, or (a
 * false stop) climbs on to stop again higher up. Level 0 is the bottom of the ladder; rung i has
 * its centre at i + 0.5. In hardcore the ladder starts with the miss; without hardcore there is no
 * miss and it starts with «bada che storia». The ladder grows to fill the phone's height.
 */
export function RarityMeter({
  outcome,
  typed,
  ladder = OUTCOMES,
  onDone,
}: {
  outcome: Outcome
  typed: string
  ladder?: readonly Outcome[]
  onDone: () => void
}) {
  const target = Math.max(0, ladder.indexOf(outcome))
  /** The miss rung lights only when it is the answer; any other bottom rung lights as the bar passes it. */
  const missAtBottom = ladder[0] === 'miss'
  const [lit, setLit] = useState(0)
  const [bottomLit, setBottomLit] = useState(false)
  const [tease, setTease] = useState(-1)
  const [done, setDone] = useState(false)
  const [rung, setRung] = useState(MIN_RUNG)
  const bodyRef = useRef<HTMLDivElement>(null)
  const fillRef = useRef<HTMLSpanElement>(null)
  const doneRef = useRef(onDone)
  doneRef.current = onDone
  const pill = Math.min(MAX_PILL, Math.round(rung * PILL_SHARE))
  const height = ladder.length * rung - (rung - pill)

  // Big rungs on a tall phone: the ladder fills the screen down to the bottom.
  useLayoutEffect(() => {
    const body = bodyRef.current
    if (!body) return
    const top = body.getBoundingClientRect().top + window.scrollY
    const room = screenHeight() - top - 64
    setRung(Math.round(Math.min(MAX_RUNG, Math.max(MIN_RUNG, (room + 6) / ladder.length))))
  }, [ladder.length])

  useEffect(() => {
    const timers: number[] = []
    let frame = 0
    const show = (level: number) => {
      const px = Math.max(0, level * rung - (rung - pill) / 2)
      fillRef.current?.style.setProperty('transform', `translateY(${(height - Math.min(height, px)).toFixed(1)}px)`)
    }
    show(0)
    let stopRoll = () => {}
    const finish = () => {
      stopRoll()
      setTease(-1)
      setDone(true)
      buzz(outcome === 'miss' ? 60 : 30)
      timers.push(window.setTimeout(() => doneRef.current(), HOLD_MS))
    }
    const pushOn = pushesOn(outcome)
    const { stops, goal } = planClimb(ladder, target, pushOn)
    if (prefersReducedMotion()) {
      show(goal)
      setLit(target)
      if (!missAtBottom) setBottomLit(true)
      finish()
      return () => timers.forEach(clearTimeout)
    }
    // The timeline: a climb to each stop, a hang at each false stop, then the last move.
    const legs: Array<{ from: number; stop: ClimbStop; start: number; end: number; hangEnd: number }> = []
    let clock = 0
    let from = 0
    for (const stop of stops) {
      const end = clock + stop.ms
      const hangEnd = stop.fake ? end + FAKE_HOLD_MS : end
      legs.push({ from, stop, start: clock, end, hangEnd })
      clock = hangEnd
      from = stop.far
    }
    const climbEnd = clock
    const last = stops[stops.length - 1]!
    let shown = 0
    let bottomHeard = false
    let settled = false
    let leg = -1
    let hanging = false
    timers.push(
      window.setTimeout(() => {
        const start = performance.now()
        const run = (now: number) => {
          const elapsed = now - start
          let level: number
          let teasing = -1
          if (elapsed < climbEnd) {
            const index = legs.findIndex((each) => elapsed < each.hangEnd)
            const current = legs[index]!
            if (index !== leg) {
              // A new climb: the roll starts again, with a lift after a false stop.
              leg = index
              hanging = false
              stopRoll()
              if (index > 0) sfx.up()
              stopRoll = sfx.roll()
            }
            if (elapsed < current.end) {
              const t = (elapsed - current.start) / (current.end - current.start)
              level = current.from + (current.stop.far - current.from) * easeOut(t)
            } else {
              // Hanging at a false stop, the roll quiet.
              if (!hanging) stopRoll()
              hanging = true
              level = current.stop.far
            }
            const { pause, tease: above } = current.stop
            if (level > Math.max(0.1, pause + 0.15) && above < ladder.length) teasing = above
          } else {
            if (!settled) {
              // The moment of truth: the bar pushes on, or falls back.
              settled = true
              stopRoll()
              if (pushOn) sfx.up()
              else sfx.down()
            }
            const t = Math.min(1, (elapsed - climbEnd) / SETTLE_MS)
            const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
            level = last.far + (goal - last.far) * eased
          }
          show(level)
          // Rungs light up as the bar reaches their middle and stay lit (the miss only if it is the answer).
          if (!missAtBottom && level >= 0.5) {
            setBottomLit(true)
            if (!bottomHeard) sfx.rung(0)
            bottomHeard = true
          }
          const reached = Math.min(target, Math.max(0, Math.floor(level - 0.5)))
          if (reached > shown) {
            shown = reached
            setLit(reached)
            sfx.rung(reached)
            buzz(8)
          }
          setTease(teasing)
          if (elapsed < climbEnd + SETTLE_MS) frame = requestAnimationFrame(run)
          else finish()
        }
        frame = requestAnimationFrame(run)
      }, INTRO_MS),
    )
    return () => {
      timers.forEach(clearTimeout)
      cancelAnimationFrame(frame)
      stopRoll()
    }
  }, [outcome, target, height, rung, pill, ladder, missAtBottom])

  const fillClass = done ? `tier-${outcome}` : lit > 0 ? `tier-${ladder[lit]}` : bottomLit ? `tier-${ladder[0]}` : 'idle'
  const scale = Math.min(1.5, rung / MIN_RUNG)

  return (
    <section className={`meter${done ? ' done' : ''}`} aria-live="polite">
      <p className="meter-kicker">Hai detto</p>
      <p className="meter-answer">{typed ? `«${typed}»` : 'niente…'}</p>
      <p className="meter-title">
        {done ? TIER_INFO[outcome].label : 'Quanto è rara'}
        {!done && (
          <span className="meter-dots" aria-hidden="true">
            <span>.</span>
            <span>.</span>
            <span>.</span>
          </span>
        )}
      </p>
      <div
        ref={bodyRef}
        className="meter-body"
        style={{ '--h': `${height}px`, '--pill': `${pill}px`, '--gap': `${rung - pill}px`, '--s': scale, '--t': Math.min(1.2, scale) } as CSSProperties}
      >
        <ol className="meter-steps">
          {ladder.map((tier, index) => {
            const on = index === 0 ? (missAtBottom ? done && outcome === tier : bottomLit) : index <= lit
            const state = on ? 'on' : tease === index ? 'tease' : 'off'
            return (
              <li key={tier} className={`meter-step tier-${tier} ${state}${done && tier === outcome ? ' win' : ''}`}>
                <span className="meter-label">{TIER_INFO[tier].label}</span>
                <span className="meter-points">{TIER_INFO[tier].points}</span>
              </li>
            )
          })}
        </ol>
        <div className={`thermo ${fillClass}`} aria-hidden="true">
          <span className="thermo-tube">
            <span className="thermo-fill" ref={fillRef} />
            {ladder.map((tier, index) => (
              <span key={tier} className="thermo-tick" style={{ bottom: `${index * rung + pill / 2}px` }} />
            ))}
          </span>
          <span className="thermo-bulb" />
        </div>
      </div>
    </section>
  )
}
