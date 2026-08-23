import { useCallback, useEffect, useRef, useState } from 'react'
import { GAMES, type Game } from './data/games'
import { appliquerConfig, chargerConfig } from './lib/rack'
import { SearchPanel } from './components/SearchPanel'
import { ToMaiMaiLink } from './components/ToMaiMaiLink'
import { AttractScreen } from './components/AttractScreen'
import { Background } from './components/Background'
import { BootSequence } from './components/BootSequence'
import { Cartridge } from './components/Cartridge'
import { InfoPanel } from './components/InfoPanel'
import { VolumeBar } from './components/VolumeBar'
import {
  isMuted,
  setMuted,
  sfxBoot,
  sfxCartridge,
  sfxConfirm,
  sfxDeny,
  sfxLaunch,
  sfxMove,
  sfxPowerDown,
} from './lib/audio'

/** Distance signée la plus courte entre deux index sur un anneau de `n`. */
function ringOffset(i: number, index: number, n: number) {
  let d = (((i - index) % n) + n) % n
  if (d > n / 2) d -= n
  return d
}

type Phase = 'attract' | 'boot' | 'hub'

export function App() {
  const [phase, setPhase] = useState<Phase>('attract')
  const [index, setIndex] = useState(0)
  // Semé depuis la préférence retenue, sinon le bouton afficherait « SON ON »
  // pendant que la fonderie, elle, se sait coupée.
  const [muted, setMutedState] = useState(isMuted)
  const [launching, setLaunching] = useState(false)
  const [clock, setClock] = useState('--:--')
  const [searching, setSearching] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const rackRef = useRef<HTMLDivElement>(null)
  const slotRef = useRef<HTMLDivElement>(null)
  const wheelLock = useRef(0)

  /*
   * Le rack part complet et se réduit si `public/rack.json` le demande.
   *
   * Dans cet ordre, et pas l'inverse : la configuration arrive après le premier
   * rendu, et démarrer sur une liste vide ferait clignoter l'écran d'accueil
   * pour rien. Le fichier absent ou cassé laisse donc simplement le rack tel
   * qu'il est.
   */
  const [rack, setRack] = useState<Game[]>(() => [...GAMES])

  useEffect(() => {
    let vivant = true
    void chargerConfig().then((config) => {
      if (vivant && config !== null) setRack(appliquerConfig(GAMES, config))
    })
    return () => {
      vivant = false
    }
  }, [])

  const N = rack.length
  // Une cartouche masquée pendant qu'on la regardait ne doit pas rendre
  // `game` indéfini : on retombe sur la première.
  const game = rack[Math.min(index, N - 1)] ?? GAMES[0] as Game
  const live = phase === 'hub' && !launching

  const move = useCallback(
    (dir: 1 | -1) => {
      if (launching) return
      setIndex((i) => (((i + dir) % N) + N) % N)
      sfxMove()
    },
    [launching, N],
  )

  /**
   * Le lancement : on mesure la distance qui sépare la cartouche de la fente,
   * on la donne au CSS, et l'animation fait descendre la cartouche dedans avant
   * de basculer sur le jeu.
   */
  const launch = useCallback(() => {
    if (launching) return
    const target = rack[index]
    // Un chantier se lance aussi, du moment qu'il a une adresse. Le statut dit
    // dans quel état il est ; il n'a pas à interdire d'y aller voir — c'est même
    // tout l'intérêt de publier un prototype.
    if (!target.url) {
      sfxDeny()
      return
    }

    // `cadre` et non `rack` : ce dernier nomme désormais la liste des cartouches
    // affichées, et la variable locale la masquerait juste au-dessus de son
    // usage.
    const cadre = rackRef.current?.getBoundingClientRect()
    const slot = slotRef.current?.getBoundingClientRect()
    if (cadre && slot) {
      // 0.56 laisse la cartouche dépasser à peu près de moitié une fois en
      // place, ce qui se lit mieux qu'une cartouche complètement avalée.
      const travel = slot.top - cadre.bottom + cadre.height * 0.56
      document.documentElement.style.setProperty('--plug-dist', `${Math.max(160, travel)}px`)
    }

    setLaunching(true)
    // Le son est calé sur l'animation : le frottement pendant la descente, le
    // claquement du connecteur quand la cartouche touche le fond, puis le
    // souffle du tube qui s'éteint.
    window.setTimeout(sfxCartridge, 560)
    window.setTimeout(sfxLaunch, 1230)
    window.setTimeout(sfxPowerDown, 1360)
    window.setTimeout(() => {
      window.location.href = target.url as string
    }, 2060)
  }, [index, launching])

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
    if (!live || searching) return
    const onKey = (e: KeyboardEvent) => {
      // Les raccourcis du hub ne doivent pas voler le clavier aux commandes qui
      // en vivent : le curseur de volume se règle aux flèches, et son bouton de
      // coupure s'active à la barre d'espace — deux touches qui, sans ce
      // garde-fou, feraient tourner le rack et lancer le jeu par-dessus.
      if (e.target instanceof HTMLElement && e.target.closest('.volume-bar')) return

      switch (e.key) {
        // « / » est le raccourci de recherche partout où il en existe un, et
        // « f » celui que cherchent les doigts habitués aux navigateurs.
        case '/':
        case 'f':
          e.preventDefault()
          setSearching(true)
          break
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
  }, [live, searching, move, launch])

  // Molette et trackpad, avec un verrou de 320 ms pour que le rack ne parte pas
  // en toupie au moindre coup de doigt.
  useEffect(() => {
    const el = stageRef.current
    if (!el || !live || searching) return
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
  }, [live, searching, move])

  // Glisser au doigt ou à la souris.
  useEffect(() => {
    const el = stageRef.current
    if (!el || !live || searching) return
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
  }, [live, searching, move])

  const selectAt = (i: number) => {
    if (launching) return
    if (i === index) {
      sfxConfirm()
      launch()
    } else {
      setIndex(i)
      sfxMove()
    }
  }

  return (
    <div
      className={`app phase-${phase} ${launching ? 'is-launching' : ''}`}
      data-status={game.status}
    >
      <Background />

      {/* La barre de son est fixée en haut à droite : elle ne prend aucune place
          dans la mise en page du rack. Elle reste montée en permanence — c'est
          elle qui guette le premier geste, et ce geste est le clic sur l'écran
          d'attente — mais s'escamote quand elle n'a rien à régler ou quand elle
          passerait sous un voile (recherche, lancement). */}
      <VolumeBar masquee={phase === 'attract' || searching || launching} />

      {phase === 'attract' && (
        <AttractScreen
          onStart={() => {
            setPhase('boot')
            sfxBoot()
          }}
        />
      )}

      {phase === 'boot' && <BootSequence onDone={() => setPhase('hub')} />}

      {searching && live && (
        <SearchPanel
          games={rack}
          onClose={() => setSearching(false)}
          onPick={(id) => {
            const at = rack.findIndex((g) => g.id === id)
            if (at >= 0) {
              setIndex(at)
              sfxConfirm()
            }
            setSearching(false)
          }}
        />
      )}

      <div className="frame">
        <header className="topbar">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true" />
            <span className="brand-text">
              TOMBP <em>INTERACTIVE</em>
            </span>
          </div>
          <p className="screen-title">SÉLECTION DU DISQUE</p>
          <button
            type="button"
            className="search-open"
            onClick={() => setSearching(true)}
            aria-label="Rechercher un jeu"
            title="Rechercher — touche /"
          >
            <span aria-hidden="true">⌕</span> CHERCHER
          </button>
          <div className="sysinfo">
            <span>MEM 2048K</span>
            <span className="dot" />
            <span>PAL</span>
            <span className="dot" />
            <span>{clock}</span>
          </div>
        </header>

        <main className="stage" ref={stageRef}>
          {/* Un projecteur derrière la cartouche sélectionnée, à sa couleur. */}
          <span
            className="spotlight"
            key={game.id}
            aria-hidden="true"
            style={{
              ['--halo' as string]: game.palette.glow,
              ['--halo-2' as string]: game.palette.accent,
            }}
          />

          <button type="button" className="nav nav-prev" onClick={() => move(-1)} aria-label="Cartouche précédente">
            <span className="nav-glyph" aria-hidden="true">
              ◀
            </span>
          </button>

          <div className="rack" ref={rackRef} role="listbox" aria-label="Mini-jeux disponibles">
            {rack.map((g, i) => {
              const offset = ringOffset(i, index, N)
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

          <button type="button" className="nav nav-next" onClick={() => move(1)} aria-label="Cartouche suivante">
            <span className="nav-glyph" aria-hidden="true">
              ▶
            </span>
          </button>

          <div className="pager">
            {rack.map((g, i) => (
              <button
                key={g.id}
                type="button"
                className={`pip ${i === index ? 'on' : ''}`}
                onClick={() => {
                  if (launching) return
                  setIndex(i)
                  sfxMove()
                }}
                aria-label={`Aller à la cartouche ${i + 1}, ${g.title}`}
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

          {/* La signature ferme la barre, du côté opposé aux raccourcis : c'est
              un crédit, pas une commande, et il ne doit pas se lire comme une
              touche de plus. Le renvoi vers ToMaiMai la rejoint pour la même
              raison — c'est un lien, pas une touche. */}
          <div className="hints-fin">
            <ToMaiMaiLink />
            <span className="signature">
              fait par{' '}
              <a href="https://www.tombp.fr" target="_blank" rel="noopener noreferrer">
                Tomi-Tom
                <span className="sr-only"> (nouvel onglet)</span>
              </a>
            </span>
          </div>
        </footer>
      </div>

      {/* Le lecteur, en bas de l'écran. Il ne sort de sa cachette qu'au moment
          où la cartouche doit s'y enfoncer. */}
      <div className="deck" ref={slotRef} aria-hidden="true">
        <div className="deck-slot">
          <span className="deck-slot-mouth" />
        </div>
        <div className="deck-body">
          <span className="deck-led" />
          <span className="deck-label">TOMBP INTERACTIVE</span>
          <span className="deck-ridges" />
        </div>
      </div>

      <div className="launch-wipe" aria-hidden="true" />
    </div>
  )
}
