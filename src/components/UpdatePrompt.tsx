import { useEffect, useRef, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { CHANGELOG } from '../game/changelog'
import { getState } from '../game/store'

const CHECK_EVERY_MS = 30 * 60 * 1000
/** How long the loading bar fills before the new version takes over. */
const LOADING_MS = 1800
const UPDATED_KEY = 'parkflung:updated'
/** The version whose notes were last shown. */
const NOTES_KEY = 'parkflung:notes'

/**
 * Whether to show the notes of this version: once after each update, to whoever had already
 * played (someone opening the game for the first time gets no list of changes).
 */
function notesDue(): boolean {
  // In development a feast's preview (?festa=…) shows the feast, not the notes.
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('festa')) return false
  try {
    const seen = localStorage.getItem(NOTES_KEY)
    if (seen === __APP_VERSION__) return false
    const { games, reached, seen: played } = getState()
    const playedBefore = games.length > 0 || reached.length > 0 || Object.keys(played).length > 0
    if (!playedBefore && seen === null) {
      localStorage.setItem(NOTES_KEY, __APP_VERSION__)
      return false
    }
    return true
  } catch {
    return false
  }
}

/** After an update: what changed in the last five versions, newest first. */
function PatchNotes({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLOListElement>(null)
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true })
    // Start from the newest version, at the top of the list.
    if (listRef.current) listRef.current.scrollTop = 0
  }, [])
  return (
    <div className="update-backdrop notes-backdrop">
      <div className="update notes" role="dialog" aria-modal="true" aria-labelledby="notes-title">
        <p className="update-kicker">Versione {__APP_VERSION__}</p>
        <h2 id="notes-title" className="update-title">
          Le novità
        </h2>
        <ol ref={listRef} className="notes-list">
          {CHANGELOG.slice(0, 5).map((release, index) => (
            <li key={release.version} className={index === 0 ? 'notes-release latest' : 'notes-release'}>
              <p className="notes-head">
                <span className="notes-version">{release.version}</span>
                {release.title}
                {index === 0 && <span className="notes-new">nuovo</span>}
              </p>
              <ul className="notes-changes">
                {release.changes.map((change) => (
                  <li key={change}>{change}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <button ref={closeRef} type="button" className="btn" onClick={onClose}>
          Fantastico, giochiamo
        </button>
      </div>
    </div>
  )
}

/**
 * A popup in the middle of the screen when a new version has been downloaded. "Aggiorna" fills a
 * loading bar, then the new version takes over and the page reloads; "Più tardi" keeps the
 * current version until the next launch.
 */
export function UpdatePrompt() {
  const [updating, setUpdating] = useState(false)
  const [justUpdated, setJustUpdated] = useState(false)
  const [notes, setNotes] = useState(notesDue)
  const updateRef = useRef<HTMLButtonElement>(null)
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return
      // Installed apps can stay open for days: look for a new version now and then, and on return.
      const check = () => {
        if (navigator.onLine) registration.update().catch(() => undefined)
      }
      setInterval(check, CHECK_EVERY_MS)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check()
      })
    },
  })

  useEffect(() => {
    try {
      if (sessionStorage.getItem(UPDATED_KEY)) {
        sessionStorage.removeItem(UPDATED_KEY)
        setJustUpdated(true)
        const timer = setTimeout(() => setJustUpdated(false), 2800)
        return () => clearTimeout(timer)
      }
    } catch {
      // Without session storage there is simply no "updated" toast.
    }
  }, [])

  useEffect(() => {
    if (needRefresh) updateRef.current?.focus()
  }, [needRefresh])

  function update() {
    setUpdating(true)
    try {
      sessionStorage.setItem(UPDATED_KEY, '1')
    } catch {
      // Not needed for the update itself.
    }
    window.setTimeout(() => {
      void updateServiceWorker(true)
      // If the new version does not take over by itself, reload anyway.
      window.setTimeout(() => window.location.reload(), 4000)
    }, LOADING_MS)
  }

  return (
    <>
      {needRefresh && (
        <div className="update-backdrop">
          <div className="update" role="alertdialog" aria-modal="true" aria-labelledby="update-title" aria-describedby="update-text">
            <p className="update-kicker">Nuova versione</p>
            <h2 id="update-title" className="update-title">
              ParkFlung si è aggiornata
            </h2>
            {updating ? (
              <>
                <p id="update-text" className="update-text">
                  Sto installando l'aggiornamento…
                </p>
                <div
                  className="update-bar"
                  role="progressbar"
                  aria-label="Installazione dell'aggiornamento"
                  style={{ animationDuration: `${LOADING_MS}ms` }}
                >
                  <span />
                </div>
              </>
            ) : (
              <>
                <p id="update-text" className="update-text">
                  Tocca Aggiorna per usarla subito. Se sei in mezzo a una partita, la partita ricomincia.
                </p>
                <button ref={updateRef} type="button" className="btn" onClick={update}>
                  Aggiorna
                </button>
                <button type="button" className="link" onClick={() => setNeedRefresh(false)}>
                  Più tardi
                </button>
              </>
            )}
          </div>
        </div>
      )}
      {notes && (
        <PatchNotes
          onClose={() => {
            try {
              localStorage.setItem(NOTES_KEY, __APP_VERSION__)
            } catch {
              // Then the notes come back next time: no harm.
            }
            setNotes(false)
          }}
        />
      )}
      {justUpdated && !notes && (
        <p className="update-toast" role="status">
          Aggiornata alla versione {__APP_VERSION__}
        </p>
      )}
    </>
  )
}
