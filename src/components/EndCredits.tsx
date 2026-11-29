import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import jo from '../assets/credits/01-jo.jpg'
import chri from '../assets/credits/02-chri.jpg'
import ale from '../assets/credits/03-ale.jpg'
import tina from '../assets/credits/04-tina.jpg'
import sara from '../assets/credits/05-sara.jpg'
import roma from '../assets/credits/06-roma.jpg'
import colo from '../assets/credits/07-colo.jpg'
import vale from '../assets/credits/08-vale.jpg'
import nico from '../assets/credits/09-nico.jpg'
import { sfx } from '../game/sound'
import { WORLDS } from '../game/worlds'
import { prefersReducedMotion, startShow } from './Finale'

/** Who did what. */
export const CREDITS: ReadonlyArray<{ role: string; name: string }> = [
  { role: 'Creato da', name: 'Claude' },
  { role: 'Ideato da', name: 'Claude' },
  { role: 'Graphic design', name: 'Claude' },
  { role: 'Music design', name: 'Claude' },
]

/** And who did not, each with a photo under the name. */
export const NO_MERIT: ReadonlyArray<{ name: string; photo: string }> = [
  { name: 'Jo', photo: jo },
  { name: 'Chri', photo: chri },
  { name: 'Ale', photo: ale },
  { name: 'Tina', photo: tina },
  { name: 'Sara', photo: sara },
  { name: 'Roma', photo: roma },
  { name: 'Colo', photo: colo },
  { name: 'Vale', photo: vale },
  { name: 'Nico', photo: nico },
]

/** How long the big title stays before the credits start rolling. */
const TITLE_MS = 4000
/**
 * How fast the credits roll, in pixels a second: slow, like at the cinema. The roll lasts as long
 * as its height needs at this speed (with the photos, about a minute and a half on a phone).
 */
const ROLL_SPEED = 39

/** In development, `?titoli&ferma` shows the credits standing still, all at once, to check them. */
function standingStill(): boolean {
  return import.meta.env.DEV && new URLSearchParams(location.search).has('ferma')
}

type Phase = 'title' | 'roll' | 'end'

/**
 * The end of the whole game, after the arrival of the last world and its summary: a big title, then
 * the credits roll up the screen like at the cinema. It cannot be skipped: the button comes only at
 * the end, and goes back to the start.
 */
export function EndCredits({ onDone }: { onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const still = standingStill()
  const [phase, setPhase] = useState<Phase>(still ? 'roll' : 'title')
  const [ready, setReady] = useState(false)
  const rollRef = useRef<HTMLDivElement>(null)

  // The roll takes as long as its height needs at the same slow speed.
  useLayoutEffect(() => {
    const roll = rollRef.current
    if (phase !== 'roll' || !roll || still) return
    roll.style.animationDuration = `${((roll.offsetHeight + window.innerHeight) / ROLL_SPEED).toFixed(1)}s`
  }, [phase, still])

  // Fireworks for the title and again for the end; while the credits roll the sky stays quiet.
  const fireworks = phase !== 'roll'
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !fireworks || prefersReducedMotion()) return
    return startShow(canvas, 5)
  }, [fireworks])

  useEffect(() => {
    sfx.unlock(true)
    try {
      navigator.vibrate?.([120, 80, 120, 80, 400])
    } catch {
      // Vibration is a bonus.
    }
    if (still) return
    const timer = window.setTimeout(() => setPhase('roll'), prefersReducedMotion() ? 2500 : TITLE_MS)
    return () => clearTimeout(timer)
  }, [still])

  useEffect(() => {
    if (phase === 'roll' && prefersReducedMotion() && !still) {
      // Without motion the credits stand still on screen for a while.
      const timer = window.setTimeout(() => setPhase('end'), 6000)
      return () => clearTimeout(timer)
    }
    if (phase === 'end') {
      sfx.unlock()
      const timer = window.setTimeout(() => setReady(true), prefersReducedMotion() ? 0 : 1600)
      return () => clearTimeout(timer)
    }
  }, [phase])

  useEffect(() => {
    if (ready) buttonRef.current?.focus({ preventScroll: true })
  }, [ready])

  return (
    <div className={`credits phase-${phase}`} role="dialog" aria-modal="true" aria-label="Il gioco è finito">
      <canvas ref={canvasRef} className="finale-canvas" aria-hidden="true" />
      <div className="credits-title" aria-hidden={phase !== 'title'}>
        <p className="credits-kicker">Hai finito tutti e {WORLDS.length} i mondi</p>
        <h1 className="credits-big">
          <span className="line one">Il gioco</span>
          <span className="line two">è finito!</span>
        </h1>
        <ol className="credits-worlds" aria-hidden="true">
          {WORLDS.map((world, index) => (
            <li key={world.id} style={{ '--i': index } as CSSProperties}>
              {world.icon}
            </li>
          ))}
        </ol>
      </div>
      {phase !== 'title' && (
        <div className={still ? 'credits-viewport still' : 'credits-viewport'}>
          <div
            ref={rollRef}
            className={still ? 'credits-roll still' : 'credits-roll'}
            onAnimationEnd={(event) => {
              if (event.target === event.currentTarget) setPhase('end')
            }}
          >
            <p className="credits-logo">
              Park<em>Flung</em>
            </p>
            {CREDITS.map((credit) => (
              <div key={credit.role} className="credits-row">
                <p className="credits-role">{credit.role}</p>
                <p className="credits-name">{credit.name}</p>
              </div>
            ))}
            <div className="credits-row credits-nobody">
              <p className="credits-role">Assolutamente nessun merito</p>
              <ol className="credits-list">
                {NO_MERIT.map(({ name, photo }, index) => (
                  <li key={name} className="credits-person" style={{ '--i': index } as CSSProperties}>
                    <span className="credits-person-name">
                      <span className="credits-number">{index + 1}.</span> {name}
                    </span>
                    <img className="credits-photo" src={photo} alt={name} width={150} height={150} decoding="async" />
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}
      {phase === 'end' && (
        <div className="credits-end">
          <p className="credits-fine">Fine</p>
          <p className="credits-thanks">Grazie per aver giocato a ParkFlung</p>
        </div>
      )}
      <button ref={buttonRef} type="button" className={ready ? 'finale-button show' : 'finale-button'} onClick={onDone} tabIndex={ready ? 0 : -1}>
        Torna all'inizio
      </button>
    </div>
  )
}
