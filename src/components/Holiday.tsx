import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { sfx } from '../game/sound'
import { activeHoliday, dayInWords, HOLIDAYS, type HolidayId } from '../game/holidays'

/** What falls (or rises) over the whole game in the days of each feast. */
const FALLING: Record<HolidayId, string[]> = {
  natale: ['❄', '❅', '❆'],
  capodanno: ['', '✦', ''],
  epifania: ['✦', '★', '✧'],
  carnevale: ['', '', ''],
  pasqua: ['', '', ''],
  ferragosto: ['', '', ''],
  halloween: ['🦇', '🍂', '🍬'],
}

/**
 * The decorations of the feast over the whole game: snowflakes at Christmas, gold confetti and
 * sparkles at New Year, falling stars for the Befana, confetti at Carnival, petals at Easter,
 * bubbles at Ferragosto. Light, few, and they never catch a tap.
 */
export function HolidayLayer({ id }: { id: HolidayId }) {
  const shapes = FALLING[id]
  return (
    <div className={`holiday-layer holiday-${id}`} aria-hidden="true">
      {Array.from({ length: 16 }, (_, n) => (
        <span
          key={n}
          className={`holiday-bit bit-${n % 3}`}
          style={
            {
              '--x': `${(n * 37 + 7) % 100}%`,
              '--d': `${(n * 1.7) % 9}s`,
              '--t': `${9 + ((n * 5) % 7)}s`,
              '--s': `${0.7 + ((n * 3) % 5) / 6}`,
              '--h': `${(n * 47) % 360}`,
            } as CSSProperties
          }
        >
          {shapes[n % 3]}
        </span>
      ))}
    </div>
  )
}

/** Santa's sleigh and two reindeer, facing right (about 120 × 45 units). */
function Sleigh() {
  return (
    <g className="hs-sleigh">
      <path className="hs-reins" d="M40 -12 L 74 -14 M 74 -14 L 102 -16" />
      {[70, 98].map((x, n) => (
        <g key={x} transform={`translate(${x} ${-12 - n * 2})`}>
          <path className="hs-legs" d="M-7 4 l-3 7 M-3 4 l1 7 M5 4 l-2 7 M8 4 l3 7" />
          <ellipse className="hs-deer" cx={0} cy={0} rx={11} ry={5} />
          <path className="hs-deer" d="M8 -2 L 12 -9 L 16 -8 L 13 -2 Z" />
          <circle className="hs-deer" cx={15} cy={-9} r={3.2} />
          <path className="hs-antler" d="M13 -12 l-2 -6 M13 -15 l-4 -2 M16 -12 l1 -6 M16.5 -15 l3 -2" />
          {n === 1 && <circle className="hs-nose" cx={18.4} cy={-8.4} r={1.6} />}
        </g>
      ))}
      <path className="hs-runner" d="M-2 6 Q -6 6 -6 2 M -2 6 H 40 Q 46 6 46 0" />
      <path className="hs-body" d="M0 3 H 34 Q 42 3 42 -8 L 38 -8 Q 36 -4 30 -4 H 8 Q 4 -4 3 -12 L -1 -12 Z" />
      <circle className="hs-sack" cx={9} cy={-10} r={7} />
      <circle className="hs-santa" cx={22} cy={-12} r={7} />
      <circle className="hs-face" cx={24} cy={-22} r={4.5} />
      <path className="hs-beard" d="M20 -21 Q 24 -12 29 -21 Z" />
      <path className="hs-hat" d="M19.5 -24 Q 24 -34 29 -24 Z" />
      <circle className="hs-pompom" cx={18} cy={-30} r={1.8} />
    </g>
  )
}

/** The Befana on her broom, facing right, with her sack. */
function Befana() {
  return (
    <g className="hs-befana">
      <path className="hs-trail" d="M-30 -2 l3 1 l-3 1 M-44 -6 l3 1 l-3 1 M-56 2 l3 1 l-3 1" />
      <path className="hs-bristles" d="M0 -1 L -18 -9 M0 0 L -19 -3 M0 1 L -19 3 M0 2 L -17 8" />
      <path className="hs-stick" d="M-2 0 L 62 -6" />
      <circle className="hs-bag" cx={16} cy={-12} r={7} />
      <path className="hs-cloak" d="M20 -4 L 30 -28 L 42 -5 Z" />
      <circle className="hs-face" cx={32} cy={-29} r={4.6} />
      <path className="hs-nose-b" d="M36 -30 L 40 -27 L 35.5 -27.5 Z" />
      <path className="hs-scarf" d="M26.5 -30 Q 32 -40 37.5 -30 Q 32 -33 26.5 -30 Z M27 -30 L 23 -25 L 27.5 -28 Z" />
      <path className="hs-boot" d="M40 -5 l5 2 l-1 2 l-5 -1 Z" />
    </g>
  )
}

/** A carnival mask with feathers, and streamers across the sky. */
function Mask() {
  return (
    <g className="hs-carnival">
      <path className="hs-streamer a" d="M-170 -40 C -150 -60, -130 -20, -110 -40 S -70 -60, -50 -40" />
      <path className="hs-streamer b" d="M40 -60 C 60 -80, 80 -40, 100 -60 S 140 -80, 160 -60" />
      <path className="hs-streamer c" d="M-120 20 C -100 0, -80 40, -60 20" />
      <g className="hs-mask">
        <path className="hs-feather a" d="M-6 -12 C -20 -40, -8 -52, -2 -56 C -4 -40, 0 -24, -2 -12 Z" />
        <path className="hs-feather b" d="M4 -12 C 14 -38, 26 -46, 34 -46 C 24 -34, 14 -22, 8 -10 Z" />
        <path className="hs-feather c" d="M-10 -10 C -28 -30, -40 -32, -46 -30 C -36 -22, -24 -14, -14 -6 Z" />
        <path className="hs-face-mask" d="M-32 -6 C -30 -18, -12 -20, 0 -12 C 12 -20, 30 -18, 32 -6 C 30 8, 12 12, 0 5 C -12 12, -30 8, -32 -6 Z" />
        <path className="hs-mask-pattern" d="M-24 4 L -18 -2 L -12 4 M12 4 L 18 -2 L 24 4" />
        <ellipse className="hs-eye" cx={-13} cy={-6} rx={7} ry={4} />
        <ellipse className="hs-eye" cx={13} cy={-6} rx={7} ry={4} />
        <path className="hs-ribbon" d="M32 -4 C 40 0, 44 10, 40 20 M-32 -4 C -40 0, -44 10, -40 20" />
      </g>
    </g>
  )
}

/** A painted Easter egg as a hot-air balloon, with a little basket. */
function EggBalloon() {
  return (
    <g className="hs-egg">
      <path className="hs-rope" d="M-12 22 L -7 40 M12 22 L 7 40 M0 26 L 0 40" />
      <rect className="hs-basket" x={-9} y={40} width={18} height={11} rx={2} />
      <path className="hs-weave" d="M-9 45 H 9 M-3 40 V 51 M3 40 V 51" />
      <path className="hs-shell" d="M0 -34 C 18 -34, 26 -6, 24 8 C 22 22, 12 28, 0 28 C -12 28, -22 22, -24 8 C -26 -6, -18 -34, 0 -34 Z" />
      <path className="hs-zigzag" d="M-23 -2 L -15 -8 L -8 -2 L 0 -8 L 8 -2 L 15 -8 L 23 -2" />
      <path className="hs-band" d="M-24 10 H 24" />
      <circle className="hs-dot a" cx={-8} cy={-20} r={3} />
      <circle className="hs-dot b" cx={8} cy={-20} r={3} />
      <circle className="hs-dot a" cx={-12} cy={18} r={2.5} />
      <circle className="hs-dot b" cx={0} cy={20} r={2.5} />
      <circle className="hs-dot a" cx={12} cy={18} r={2.5} />
    </g>
  )
}

/** A small plane towing a «Buon Ferragosto!» banner, flying left. */
function BannerPlane() {
  return (
    <g className="hs-plane">
      <path className="hs-towline" d="M22 0 L 36 0" />
      <rect className="hs-banner" x={36} y={-9} width={112} height={18} rx={2} />
      <text className="hs-banner-text" x={92} y={4}>
        BUON FERRAGOSTO!
      </text>
      <path className="hs-fuselage" d="M-14 0 C -14 -5, -6 -6, 4 -5 L 20 -3 L 24 -10 L 27 -10 L 26 0 L 4 3 C -6 4, -14 4, -14 0 Z" />
      <path className="hs-wing" d="M-2 -1 L 6 -16 L 11 -16 L 7 -1 Z M-2 1 L 6 12 L 10 12 L 7 1 Z" />
      <circle className="hs-window" cx={-8} cy={-2} r={1.8} />
      <path className="hs-prop" d="M-15 -7 L -15 7" />
    </g>
  )
}

/** A little flock of bats flapping their wings, and a ghost. */
function Bats() {
  const bats: Array<[number, number, number]> = [
    [0, 0, 1],
    [28, -14, 0.8],
    [52, 6, 0.7],
    [20, 18, 0.6],
    [70, -8, 0.55],
  ]
  return (
    <g className="hs-bats">
      {bats.map(([x, y, s], n) => (
        <g key={n} transform={`translate(${x} ${y}) scale(${s})`}>
          <g className="hs-bat" style={{ animationDelay: `${n * -0.13}s` } as CSSProperties}>
            <path d="M0 -2 Q -5 -9 -14 -7 Q -10 -3 -12 2 Q -7 -1 -3 2 L 0 0 L 3 2 Q 7 -1 12 2 Q 10 -3 14 -7 Q 5 -9 0 -2 Z" />
            <path d="M-2 -3 L -3 -6 L -1 -4 L 1 -4 L 3 -6 L 2 -3 Z" />
          </g>
        </g>
      ))}
    </g>
  )
}

function Ghost() {
  return (
    <g className="hs-ghost">
      <path className="hs-sheet" d="M-13 12 L -13 -6 C -13 -20, 13 -20, 13 -6 L 13 12 L 8.7 7 L 4.3 12 L 0 7 L -4.3 12 L -8.7 7 Z" />
      <ellipse className="hs-ghost-eye" cx={-4.5} cy={-6} rx={2.2} ry={3} />
      <ellipse className="hs-ghost-eye" cx={4.5} cy={-6} rx={2.2} ry={3} />
      <ellipse className="hs-ghost-eye" cx={0} cy={2} rx={2.6} ry={3.2} />
      <path className="hs-ghost-arm" d="M-13 0 Q -20 -2 -21 -8 M13 0 Q 20 -2 21 -8" />
    </g>
  )
}

/** Fireworks bursting high in the sky. */
function Fireworks() {
  const bursts: Array<[number, number, string]> = [
    [70, 176, 'a'],
    [196, 156, 'b'],
    [120, 228, 'c'],
    [250, 214, 'a'],
  ]
  return (
    <g className="hs-fireworks">
      {bursts.map(([x, y, tone], n) => (
        <g key={n} transform={`translate(${x} ${y})`}>
          <g className={`hs-burst ${tone}`} style={{ animationDelay: `${n * 0.7}s` } as CSSProperties}>
            {Array.from({ length: 12 }, (_, ray) => {
              const angle = (ray / 12) * Math.PI * 2
              return (
                <path
                  key={ray}
                  d={`M${(Math.cos(angle) * 9).toFixed(1)} ${(Math.sin(angle) * 9).toFixed(1)} L ${(Math.cos(angle) * 34).toFixed(1)} ${(Math.sin(angle) * 34).toFixed(1)}`}
                />
              )
            })}
          </g>
        </g>
      ))}
    </g>
  )
}

/** The feast in the sky of every scene (poster units, the sky above the land). */
export function HolidaySky({ id }: { id: HolidayId }) {
  switch (id) {
    case 'natale':
      return (
        <g className="hs-fly">
          <g transform="translate(40 196) scale(0.85)">
            <Sleigh />
          </g>
        </g>
      )
    case 'epifania':
      return (
        <g className="hs-fly">
          <g transform="translate(40 200) scale(0.9)">
            <Befana />
          </g>
        </g>
      )
    case 'capodanno':
      return <Fireworks />
    case 'carnevale':
      return (
        <g transform="translate(160 190) scale(0.8)">
          <Mask />
        </g>
      )
    case 'pasqua':
      return (
        <g className="hs-float" transform="translate(196 178)">
          <EggBalloon />
        </g>
      )
    case 'halloween':
      return (
        <>
          <g className="hs-fly">
            <g transform="translate(40 190)">
              <Bats />
            </g>
          </g>
          <g className="hs-float" transform="translate(190 186)">
            <Ghost />
          </g>
        </>
      )
    case 'ferragosto':
      return (
        <g className="hs-fly reverse">
          <g transform="translate(250 180) scale(0.9)">
            <BannerPlane />
          </g>
        </g>
      )
  }
}

const SEEN_KEY = 'parkflung:festa'

/**
 * The first time the game is opened in the days of a feast (once a year for each feast): a popup
 * says so, with what changes and the trophy to win.
 */
export function HolidayPopup() {
  const [holiday] = useState(() => activeHoliday())
  const [open, setOpen] = useState(() => {
    if (!holiday) return false
    if (import.meta.env.DEV && new URLSearchParams(location.search).has('senzapopup')) return false
    try {
      return localStorage.getItem(SEEN_KEY) !== holiday.key
    } catch {
      return false
    }
  })
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    buttonRef.current?.focus({ preventScroll: true })
    sfx.unlock(true)
  }, [open])

  if (!holiday || !open) return null
  const info = HOLIDAYS[holiday.id]
  const close = () => {
    try {
      localStorage.setItem(SEEN_KEY, holiday.key)
    } catch {
      // Then it comes back next time: no harm.
    }
    setOpen(false)
  }
  return (
    <div className={`update-backdrop holiday-backdrop holiday-${holiday.id}`}>
      <div className="update holiday-pop" role="dialog" aria-modal="true" aria-labelledby="holiday-title">
        <p className="holiday-pop-icon" aria-hidden="true">
          {info.icon}
        </p>
        <p className="update-kicker">{info.greeting}</p>
        <h2 id="holiday-title" className="update-title">
          {info.title}
        </h2>
        <p className="update-text">
          Fino al {dayInWords(holiday.until)} ParkFlung è a tema {info.name}: {info.look}.
        </p>
        <p className="update-text holiday-pop-trophy">
          🏆 Finisci il Decanter in questi giorni per il trofeo «Decanter {info.at}» {info.icon}
        </p>
        <button ref={buttonRef} type="button" className="btn" onClick={close}>
          Che bello, giochiamo
        </button>
      </div>
    </div>
  )
}
