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
import { Rideau, useVolume } from '@tombp/arcade'
import { hashDepuisId, idDepuisHash, indexDepuisHash } from './lib/hash'
import { ecartAnneau } from './lib/anneau'
import { VolumeBar } from './components/VolumeBar'
import {
  sfxBoot,
  sfxCartridge,
  sfxConfirm,
  sfxDeny,
  sfxLaunch,
  sfxMove,
  sfxPowerDown,
} from './lib/audio'

type Phase = 'attract' | 'boot' | 'hub'

export function App() {
  /*
   * Le rite d'entrée devient un rite de **première visite**.
   *
   * Mesuré : 2 182 ms entre le clic sur START et un rack utilisable, à chaque
   * chargement, alors que les onze jeux ramènent ici par un lien. La cérémonie
   * qui rend la première visite mémorable devenait un péage à chaque
   * aller-retour. On la garde entière la première fois, et une seule.
   *
   * Deux portes la sautent : une adresse qui nomme une cartouche (on revient
   * d'un jeu, ou on suit un lien partagé), et la marque laissée par une visite
   * précédente. Le premier geste, qui débloque le son, se capte aussi bien sur
   * le rack lui-même.
   */
  const [phase, setPhase] = useState<Phase>(() => {
    if (idDepuisHash(window.location.hash) !== null) return 'hub'
    try {
      return localStorage.getItem('tombp.deja-venu') === '1' ? 'hub' : 'attract'
    } catch {
      return 'attract'
    }
  })
  const [index, setIndex] = useState(() => indexDepuisHash(window.location.hash, GAMES))
  // On arrive d'un jeu : la moitié manquante de l'insertion, le rideau qui se
  // rouvre. Mémorisé au premier rendu, sinon le rideau se relèverait à chaque
  // changement de cartouche puisque l'URL la suit.
  const sauteLaCeremonie = useRef(idDepuisHash(window.location.hash) !== null)
  // Le réglage de son du paquet : une seule clé, partagée avec la barre du
  // haut et avec les onze jeux. Couper ici coupe partout.
  const { coupe: muted, basculer: basculerSon } = useVolume()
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

  // Le rack affiché n'est pas toujours le catalogue : quand `rack.json`
  // arrive, l'index se recale sur l'identifiant de l'URL et pas sur un rang.
  useEffect(() => {
    setIndex(indexDepuisHash(window.location.hash, rack))
  }, [rack])

  // L'URL suit la cartouche, sans empiler d'entrées dans l'historique : les
  // flèches du rack ne sont pas une navigation, et remplir l'historique de
  // onze crans rendrait le bouton « précédent » inutilisable.
  useEffect(() => {
    if (phase !== 'hub') return
    const jeu = rack[index]
    if (jeu) window.history.replaceState(null, '', hashDepuisId(jeu.id))
  }, [phase, index, rack])

  // Le retour arrière du navigateur, et un lien collé dans la barre d'adresse.
  useEffect(() => {
    const surHash = () => setIndex(indexDepuisHash(window.location.hash, rack))
    window.addEventListener('hashchange', surHash)
    return () => window.removeEventListener('hashchange', surHash)
  }, [rack])

  // La marque de première visite s'écrit à l'arrivée sur le rack, pas au clic
  // sur START : quelqu'un qui recharge pendant le boot n'a rien vu.
  useEffect(() => {
    if (phase !== 'hub') return
    try {
      localStorage.setItem('tombp.deja-venu', '1')
    } catch {
      /* tant pis : il reverra la cérémonie, ce n'est pas une faute grave */
    }
  }, [phase])

  // Au clic sur START, l'élément focalisé est démonté et rien ne reprend le
  // focus : le Tab suivant repart au milieu du document. On donne le focus à
  // la cartouche active dès qu'elle existe.
  useEffect(() => {
    if (phase !== 'hub') return
    const active = rackRef.current?.querySelector<HTMLElement>('.case.is-active')
    active?.focus({ preventScroll: true })
  }, [phase])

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
          basculerSon()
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

      {phase === 'attract' && (
        <AttractScreen
          onStart={() => {
            setPhase('boot')
            sfxBoot()
          }}
        />
      )}

      {phase === 'boot' && <BootSequence onDone={() => setPhase('hub')} />}

      {/* L'arrivée, quand on saute la cérémonie : le point se rouvre en ligne,
          puis en plein écran — l'inverse exact de l'extinction du tube qui a
          fermé le jeu. */}
      {phase === 'hub' && sauteLaCeremonie.current && <Rideau sens="ouverture" />}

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

      {/* Le voile de recherche se dit `aria-modal`, mais rien ne l'était : la
          tabulation sortait du panneau et allait presser CHERCHER, les flèches
          de navigation et LANCER, tous posés sous le voile et parfaitement
          atteignables. `inert` rend au dialogue ce que son attribut promettait
          — et c'est ce que l'audit mobile voyait par l'autre bout, en comptant
          douze cibles recouvertes. */}
      <div className="frame" inert={searching && live}>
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
          {/* La barre de son vit dans la barre du haut, et non plus fixée à
              côté d'elle : en `position: fixed` elle était hors de la grille,
              et à 320 px elle atterrissait sur « CHERCHER », qu'elle coupait en
              deux. Le mode `inline` existait depuis le début pour ce cas exact.
              Elle reste montée en permanence — c'est elle qui guette le premier
              geste, et ce geste est le clic sur l'écran d'attente — mais
              s'escamote quand elle n'a rien à régler ou quand elle passerait
              sous un voile (recherche, lancement). */}
          <VolumeBar inline masquee={phase === 'attract' || searching || launching} />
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
              const offset = ecartAnneau(i, index, N)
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

          {/* Changer de cartouche mettait tout le panneau à jour en silence :
              zéro élément aria-live dans le document, mesuré. Un utilisateur
              non voyant pouvait tourner le rack sans jamais savoir où il
              était arrivé. Une seule phrase, polie, pas assertive : on
              n'interrompt pas quelqu'un qui lit la fiche. */}
          <p className="sr-only" role="status" aria-live="polite">
            {game.title}, {game.subtitle}. Cartouche {index + 1} sur {N}.
          </p>

          <button type="button" className="nav nav-next" onClick={() => move(1)} aria-label="Cartouche suivante">
            <span className="nav-glyph" aria-hidden="true">
              ▶
            </span>
          </button>

        </main>

        {/* La pagination vit entre la scène et la plaque, pas sur la
            marchandise : elle était posée pile sur le bandeau « TOMBP · TBP-00x »
            de la coque, le seul endroit où la cartouche porte son numéro. */}
        <div className="pager">
          {/* Les pastilles ne sont pas dans l'ordre de tabulation : les flèches
              font déjà le travail, elles, et onze arrêts sur des cibles de
              treize pixels avant l'action principale est une taxe, pas une
              aide. Elles restent cliquables. */}
          {rack.map((g, i) => (
            <button
              key={g.id}
              type="button"
              className={`pip ${i === index ? 'on' : ''}`}
              tabIndex={-1}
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
              basculerSon()
              if (muted) sfxMove()
            }}
          >
            <kbd>M</kbd> son {muted ? 'OFF' : 'ON'}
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
