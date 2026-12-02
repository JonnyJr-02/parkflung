import { useEffect, useRef, useState } from 'react'
import type { Met } from '../game/surprise'
import type { WorldInfo } from '../game/worlds'
import { pointsOf, type Result } from './Game'

const WIDTH = 320
const HEIGHT = 200
const LEFT = 36
const RIGHT = 12
const TOP = 26
const BOTTOM = 26

/** The points after each question, starting from 0 before the first. */
export function runningScore(results: ReadonlyArray<Pick<Result, 'outcome' | 'double'>>): number[] {
  const out = [0]
  for (const result of results) out.push(out[out.length - 1]! + pointsOf(result))
  return out
}

/**
 * When each card was found: the question after which the walker reached its "?" square (the
 * square is met as soon as the points get to it). Only the Carta Rivincita and the Carta Diamante.
 */
export function cardMarks(running: readonly number[], world: WorldInfo, met: Met = {}): Array<{ at: number; kind: 'gold' | 'diamond' }> {
  const marks: Array<{ at: number; kind: 'gold' | 'diamond' }> = []
  world.spots.forEach((spot, index) => {
    const prize = met[index]
    if (prize !== 'card' && prize !== 'diamond') return
    const at = running.findIndex((points) => points >= spot.at)
    if (at > 0) marks.push({ at, kind: prize === 'card' ? 'gold' : 'diamond' })
  })
  return marks
}

/** A smooth line through the points that never bends below or above them (monotone cubic). */
export function smoothPath(points: ReadonlyArray<[number, number]>): string {
  if (points.length === 0) return ''
  if (points.length === 1) return `M${points[0]![0]} ${points[0]![1]}`
  const n = points.length
  const slopes: number[] = []
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = points[i]!
    const [x1, y1] = points[i + 1]!
    slopes.push((y1 - y0) / (x1 - x0 || 1))
  }
  const tangents = points.map((_, i) => {
    if (i === 0) return slopes[0]!
    if (i === n - 1) return slopes[n - 2]!
    const a = slopes[i - 1]!
    const b = slopes[i]!
    return a * b <= 0 ? 0 : (a + b) / 2
  })
  // Fritsch–Carlson: keep the curve from overshooting between points.
  for (let i = 0; i < n - 1; i++) {
    const slope = slopes[i]!
    if (slope === 0) {
      tangents[i] = 0
      tangents[i + 1] = 0
      continue
    }
    const a = tangents[i]! / slope
    const b = tangents[i + 1]! / slope
    const h = Math.hypot(a, b)
    if (h > 3) {
      tangents[i] = (3 / h) * a * slope
      tangents[i + 1] = (3 / h) * b * slope
    }
  }
  let d = `M${points[0]![0].toFixed(1)} ${points[0]![1].toFixed(1)}`
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = points[i]!
    const [x1, y1] = points[i + 1]!
    const dx = (x1 - x0) / 3
    d += ` C ${(x0 + dx).toFixed(1)} ${(y0 + tangents[i]! * dx).toFixed(1)}, ${(x1 - dx).toFixed(1)} ${(y1 - tangents[i + 1]! * dx).toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`
  }
  return d
}

/**
 * The points of the game, question after question, as a curve. It draws itself slowly the first
 * time it comes into view; gold and diamond dashed lines mark where the cards were found.
 */
export function ScoreChart({ results, target, world, met }: { results: Result[]; target: number; world: WorldInfo; met?: Met }) {
  const ref = useRef<HTMLDivElement>(null)
  const [drawn, setDrawn] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    if (typeof IntersectionObserver === 'undefined') {
      setDrawn(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setDrawn(true)
          observer.disconnect()
        }
      },
      { threshold: 0.5 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  if (results.length === 0) return null
  const running = runningScore(results)
  const n = results.length
  const top = Math.max(target, running[n]!)
  const x = (k: number) => LEFT + (k / n) * (WIDTH - LEFT - RIGHT)
  const y = (points: number) => HEIGHT - BOTTOM - (points / top) * (HEIGHT - TOP - BOTTOM)
  const points = running.map((value, k): [number, number] => [x(k), y(value)])
  const line = smoothPath(points)
  const area = `${line} L ${x(n).toFixed(1)} ${y(0).toFixed(1)} L ${x(0).toFixed(1)} ${y(0).toFixed(1)} Z`
  const marks = cardMarks(running, world, met)
  const middle = Math.max(1, Math.round(n / 2))

  return (
    <div ref={ref} className={drawn ? 'score-chart drawn' : 'score-chart'}>
      <p className="score-chart-title">Come sono andati i punti</p>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`I punti domanda dopo domanda: ${running[n]} punti in ${n} domande.`}>
        <defs>
          <linearGradient id="score-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="score-area-top" />
            <stop offset="1" className="score-area-bottom" />
          </linearGradient>
        </defs>
        {/* The grid: zero, half way and the arrival. */}
        {[0, target / 2, target].map((value) => (
          <g key={value}>
            <path className="score-grid" d={`M${LEFT} ${y(value).toFixed(1)} H ${WIDTH - RIGHT}`} />
            <text className="score-axis" x={LEFT - 6} y={y(value) + 4} textAnchor="end">
              {Math.round(value)}
            </text>
          </g>
        ))}
        <path className="score-goal" d={`M${LEFT} ${y(target).toFixed(1)} H ${WIDTH - RIGHT}`} />
        <text className="score-goal-label" x={LEFT + 4} y={y(target) - 5} textAnchor="start">
          🏁 traguardo {target}
        </text>
        {[1, middle, n]
          .filter((value, index, all) => all.indexOf(value) === index)
          .map((k) => (
            <text key={k} className="score-axis" x={x(k)} y={HEIGHT - 8} textAnchor="middle">
              {k}
            </text>
          ))}
        <path className="score-area" d={area} fill="url(#score-area)" />
        <path className="score-line" d={line} pathLength={1} />
        {marks.map((mark) => (
          <g key={`${mark.kind}-${mark.at}`} className={`score-card ${mark.kind}`}>
            <path d={`M${x(mark.at).toFixed(1)} ${TOP - 6} V ${y(0).toFixed(1)}`} />
            <text x={x(mark.at)} y={TOP - 10} textAnchor="middle">
              {mark.kind === 'gold' ? '🃏' : '💎'}
            </text>
          </g>
        ))}
        <circle className="score-end" cx={x(n)} cy={y(running[n]!)} r={4.5} />
      </svg>
      <p className="score-chart-axis">domande →</p>
    </div>
  )
}
