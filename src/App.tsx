import { useCallback, useEffect, useRef, useState } from 'react'
import { GAMES } from './data/games'
import { Background } from './components/Background'
import { BootSequence } from './components/BootSequence'
import { Cartridge } from './components/Cartridge'
import { InfoPanel } from './components/InfoPanel'
import { isMuted, setMuted, sfxBoot, sfxConfirm, sfxDeny, sfxLaunch, sfxMove } from './lib/audio'

const N = GAMES.length

/** Distance signée la plus courte entre deux index sur un anneau. */
function ringOffset(i: number, index: number) {
  let d = (((i - index) % N) + N) % N
  if (d > N / 2) d -= N
  return d
}

export function App() {
  const [booting, setBooting] = useState(true)
  const [index, setIndex] = useState(0)
  const [muted, setMutedState] = useState(false)
  const [launching, setLaunching] = useState(false)
  const [clock, setClock] = useState('--:--')
  const stageRef = useRef<HTMLDivElement>(null)
  const wheelLock = useRef(0)

  const game = GAMES[index]

  const move = useCallback((dir: 1 | -1) => {
    setIndex((i) => (((i + dir) % N) + N) % N)
    sfxMove()
  }, [])

  const launch = useCallback(() => {
    const target = GAMES[index]
    if (target.status !== 'live' || !target.url) {
      sfxDeny()
      return
    }
    sfxLaunch()
    setLaunching(true)
    window.setTimeout(() => {
      window.location.href = target.url as string
    }, 620)
  }, [index])

  // Le contexte audio ne peut démarrer qu'après un geste de l'utilisateur :
  // on profite du tout premier pour lâcher le son de boot.
  useEffect(() => {
    let armed = false
    const wake = () => {
      if (armed) return
      armed = true
      sfxBoot()
    }
    window.addEventListener('pointerdown', wake, { once: true })
    window.addEventListener('keydown', wake, { once: true })
    return () => {
      window.removeEventListener('pointerdown', wake)
      window.removeEventListener('keydown', wake)
    }
  }, [])

  useEffect(() => {
    const tick = () => {
      const d = new Date()
      setClock(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`)
    }
    tick()
    const id = window.setInterval(tick, 15_000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    if (booting) return
    const onKey = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowRight':
        case 'd':
          e.preventDefault()
          move(1)
          break
        case 'ArrowLeft':
        case 'q':
        case 'a':
          e.preventDefault()
          move(-1)
          break
        case 'Enter':
        case ' ':
          e.preventDefault()
          launch()
          break
        case 'm':
          setMutedState((m) => {
            setMuted(!m)
            return !m
          })
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [booting, move, launch])

  // Molette / trackpad : on verrouille 320 ms après chaque cran pour éviter
  // que le rack ne parte en toupie.
  useEffect(() => {
    const el = stageRef.current
    if (!el || booting) return
    const onWheel = (e: WheelEvent) => {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      if (Math.abs(delta) < 12) return
      const now = performance.now()
      if (now < wheelLock.current) return
      wheelLock.current = now + 320
      move(delta > 0 ? 1 : -1)
    }
    el.addEventListener('wheel', onWheel, { passive: true })
    return () => el.removeEventListener('wheel', onWheel)
  }, [booting, move])

  // Glisser au doigt / à la souris.
  useEffect(() => {
    const el = stageRef.current
    if (!el || booting) return
    let startX: number | null = null
    let fired = false

    const down = (e: PointerEvent) => {
      startX = e.clientX
      fired = false
    }
    const moveP = (e: PointerEvent) => {
      if (startX === null || fired) return
      const dx = e.clientX - startX
      if (Math.abs(dx) > 55) {
        fired = true
        move(dx < 0 ? 1 : -1)
      }
    }
    const up = () => {
      startX = null
    }

    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', moveP)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', moveP)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [booting, move])

  const selectAt = (i: number) => {
    if (i === index) {
      sfxConfirm()
      launch()
    } else {
      setIndex(i)
      sfxMove()
    }
  }

  return (
    <div className={`app ${booting ? 'is-booting' : ''} ${launching ? 'is-launching' : ''}`}>
      <Background />
      {booting && <BootSequence onDone={() => setBooting(false)} />}

      <div className="frame">
        <header className="topbar">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true" />
            <span className="brand-text">
              TOMBP <em>INTERACTIVE</em>
            </span>
          </div>
          <p className="screen-title">SÉLECTION DU DISQUE</p>
          <div className="sysinfo">
            <span>MEM 2048K</span>
            <span className="dot" />
            <span>PAL</span>
            <span className="dot" />
            <span>{clock}</span>
          </div>
        </header>

        <main className="stage" ref={stageRef}>
          {/* Un projecteur derrière le disque sélectionné, à sa couleur. */}
          <span
            className="spotlight"
            key={game.id}
            aria-hidden="true"
            style={{
              ['--halo' as string]: game.palette.glow,
              ['--halo-2' as string]: game.palette.accent,
            }}
          />

          <button
            type="button"
            className="nav nav-prev"
            onClick={() => move(-1)}
            aria-label="Disque précédent"
          >
            ◀
          </button>

          <div className="rack" role="listbox" aria-label="Mini-jeux disponibles">
            {GAMES.map((g, i) => {
              const offset = ringOffset(i, index)
              return (
                <Cartridge
                  key={g.id}
                  game={g}
                  offset={offset}
                  active={offset === 0}
                  onSelect={() => selectAt(i)}
                />
              )
            })}
          </div>

          <button type="button" className="nav nav-next" onClick={() => move(1)} aria-label="Disque suivant">
            ▶
          </button>

          <div className="pager">
            {GAMES.map((g, i) => (
              <button
                key={g.id}
                type="button"
                className={`pip ${i === index ? 'on' : ''}`}
                onClick={() => {
                  setIndex(i)
                  sfxMove()
                }}
                aria-label={`Aller au disque ${i + 1} : ${g.title}`}
              />
            ))}
            <span className="pager-count">
              {String(index + 1).padStart(2, '0')} / {String(N).padStart(2, '0')}
            </span>
          </div>
        </main>

        <InfoPanel game={game} onLaunch={launch} />

        <footer className="hints">
          <span className="hint">
            <kbd>◀</kbd>
            <kbd>▶</kbd> naviguer
          </span>
          <span className="hint">
            <kbd>ENTRÉE</kbd> lancer
          </span>
          <button
            type="button"
            className="hint hint-btn"
            onClick={() => {
              const next = !muted
              setMuted(next)
              setMutedState(next)
              if (!next) sfxMove()
            }}
          >
            <kbd>M</kbd> son {isMuted() ? 'OFF' : 'ON'}
          </button>
        </footer>
      </div>

      <div className="launch-wipe" aria-hidden="true" />
    </div>
  )
}
