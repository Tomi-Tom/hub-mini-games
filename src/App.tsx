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
import { Chargement } from './components/Chargement'
import { OptionsMenu } from './components/OptionsMenu'
import { lireOptions, useOptions } from './lib/options'
import { Rideau, useVolume } from '@tombp/arcade'
import { hashDepuisId, idDepuisHash, indexDepuisHash } from './lib/hash'
import { ecartAnneau } from './lib/anneau'
import { VolumeBar } from './components/VolumeBar'
import { ConsolePoche } from './components/poche/ConsolePoche'
import { estTelephone, useTelephone } from './lib/telephone'
import { toucherClac } from './lib/toucher'
import {
  sfxBoot,
  sfxCartridge,
  sfxDisque,
  sfxCurseur,
  sfxFerme,
  sfxOuvre,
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
   * chargement, alors que tous les jeux ramènent ici par un lien. La cérémonie
   * qui rend la première visite mémorable devenait un péage à chaque
   * aller-retour. On la garde entière la première fois, et une seule.
   *
   * Deux portes la sautent : une adresse qui nomme une cartouche (on revient
   * d'un jeu, ou on suit un lien partagé), et la marque laissée par une visite
   * précédente. Le premier geste, qui débloque le son, se capte aussi bien sur
   * le rack lui-même.
   */
  const telephone = useTelephone()
  const [phase, setPhase] = useState<Phase>(() => {
    // Au téléphone, pas de cérémonie : la machine est déjà allumée dans la main,
    // et le premier geste sur la cartouche débloque le son tout aussi bien.
    if (estTelephone()) return 'hub'
    if (idDepuisHash(window.location.hash) !== null) return 'hub'
    if (!lireOptions().intro) return 'hub'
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
  // haut et avec tous les jeux. Couper ici coupe partout.
  const { coupe: muted, basculer: basculerSon } = useVolume()
  const [launching, setLaunching] = useState(false)
  const [chargement, setChargement] = useState(false)
  const [clock, setClock] = useState('--:--')
  const [searching, setSearchingBrut] = useState(false)
  const [optionsOuvertes, setOptionsOuvertes] = useState(false)
  const { options, changer: changerOption } = useOptions()
  // Ouvrir et fermer la recherche font leur petit bruit de menu.
  const setSearching = useCallback((v: boolean) => {
    setSearchingBrut(v)
    if (v) sfxOuvre()
    else sfxFerme()
  }, [])
  const stageRef = useRef<HTMLDivElement>(null)
  const rackRef = useRef<HTMLDivElement>(null)
  const slotRef = useRef<HTMLDivElement>(null)
  const wheelLock = useRef(0)
  const [tirage, setTirage] = useState(0)
  const tireRecent = useRef(0)
  const tirageRef = useRef(0)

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
  // crans rendrait le bouton « précédent » inutilisable.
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
    const partir = () => {
      window.location.href = target.url as string
    }
    // Sans mouvement : pas d'insertion ni d'extinction, l'écran de chargement
    // tout de suite, et le départ.
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setChargement(true)
      sfxLaunch()
      window.setTimeout(partir, 420)
      return
    }
    // Le son est calé sur l'animation : le frottement pendant la descente, le
    // claquement du connecteur quand la cartouche touche le fond, le souffle
    // du tube qui s'éteint, puis le disque qui prend sa vitesse.
    window.setTimeout(sfxCartridge, 560)
    window.setTimeout(sfxLaunch, 1230)
    window.setTimeout(sfxPowerDown, 1360)
    window.setTimeout(() => {
      setChargement(true)
      sfxDisque()
    }, 1900)
    window.setTimeout(partir, 2150)
  }, [index, launching, rack])

  /**
   * Le lancement au téléphone. La cartouche est déjà dans la main : la console
   * mesure et joue l'insertion elle-même, sans extinction du tube derrière. Une
   * seconde au lieu de deux.
   */
  const lancerPoche = useCallback(() => {
    if (launching) return
    const url = rack[index]?.url
    if (!url) {
      sfxDeny()
      return
    }
    setLaunching(true)
    const calme = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
    const partir = () => {
      window.location.href = url
    }
    if (calme) {
      setChargement(true)
      sfxLaunch()
      window.setTimeout(partir, 420)
      return
    }
    sfxCartridge()
    window.setTimeout(toucherClac, 320)
    window.setTimeout(sfxLaunch, 400)
    window.setTimeout(() => {
      setChargement(true)
      sfxDisque()
    }, 780)
    window.setTimeout(partir, 1000)
  }, [index, launching, rack])

  // Un appareil qu'on plie ou qu'on redresse en pleine cérémonie : on la saute.
  useEffect(() => {
    if (telephone) setPhase('hub')
  }, [telephone])

  // Le curseur de menu : un tic à chaque fois que le focus clavier change de
  // commande. Rien à la souris — le survol n'a pas à faire de bruit.
  useEffect(() => {
    const surFocus = (e: FocusEvent) => {
      const el = e.target
      if (!(el instanceof HTMLElement) || !el.matches(':focus-visible')) return
      if (el.closest('.options-menu, .search-panel')) return
      sfxCurseur()
    }
    document.addEventListener('focusin', surFocus)
    return () => document.removeEventListener('focusin', surFocus)
  }, [])

  // Le retour arrière depuis un jeu peut ressortir la page du cache du
  // navigateur telle qu'on l'a quittée : tube éteint, écran de chargement.
  // On rallume.
  useEffect(() => {
    const surRetour = (e: PageTransitionEvent) => {
      if (!e.persisted) return
      setLaunching(false)
      setChargement(false)
    }
    window.addEventListener('pageshow', surRetour)
    return () => window.removeEventListener('pageshow', surRetour)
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
    // Au téléphone, les touches de la console ont leur propre sens : Entrée doit
    // presser celle qui a le focus, pas lancer le jeu.
    if (!live || searching || telephone) return
    const onKey = (e: KeyboardEvent) => {
      // Les raccourcis du hub ne doivent pas voler le clavier aux commandes qui
      // en vivent : le curseur de volume se règle aux flèches, et son bouton de
      // coupure s'active à la barre d'espace — deux touches qui, sans ce
      // garde-fou, feraient tourner le rack et lancer le jeu par-dessus.
      if (e.target instanceof HTMLElement && e.target.closest('.volume-bar, .options-menu')) return
      if (optionsOuvertes) return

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
        case 'o':
          setOptionsOuvertes(true)
          sfxOuvre()
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [live, searching, move, launch, optionsOuvertes, setSearching, telephone])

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
      wheelLock.current = now + 240
      move(delta > 0 ? 1 : -1)
    }
    el.addEventListener('wheel', onWheel, { passive: true })
    return () => el.removeEventListener('wheel', onWheel)
  }, [live, searching, move, telephone])

  /*
   * Tirer le rack au doigt ou à la souris.
   *
   * Le rack suit le geste en continu (`tirage`, en crans : 0,4 veut dire « à
   * 40 % du chemin vers la suivante »), sans transition. Au lâcher, la vitesse
   * du geste décide du nombre de crans — un coup sec en fait passer deux ou
   * trois — et la transition reprend, avec la courbe à léger rebond : le rack
   * a du poids, il dépasse un peu sa cible et s'y pose.
   */
  useEffect(() => {
    const el = stageRef.current
    if (!el || !live || searching) return
    let depart: number | null = null
    let largeur = 1
    let tire = false
    let echantillons: { x: number; t: number }[] = []

    const down = (e: PointerEvent) => {
      if (e.button !== 0) return
      if (e.target instanceof HTMLElement && e.target.closest('.nav')) return
      depart = e.clientX
      largeur = rackRef.current?.getBoundingClientRect().width || 300
      tire = false
      echantillons = [{ x: e.clientX, t: performance.now() }]
    }
    const moveP = (e: PointerEvent) => {
      if (depart === null) return
      const dx = e.clientX - depart
      if (!tire && Math.abs(dx) < 8) return
      tire = true
      echantillons.push({ x: e.clientX, t: performance.now() })
      if (echantillons.length > 6) echantillons.shift()
      // Au-delà de deux crans, le rack résiste : il s'étire de moins en moins.
      const brut = -dx / (largeur * 0.95)
      const borne = Math.sign(brut) * (Math.abs(brut) <= 2 ? Math.abs(brut) : 2 + (Math.abs(brut) - 2) * 0.35)
      tirageRef.current = borne
      setTirage(borne)
    }
    const up = () => {
      if (depart === null) return
      depart = null
      if (!tire) return
      tireRecent.current = performance.now()
      // La vitesse se lit sur le dernier dixième de seconde du geste : un
      // glissé lent qu'on relâche n'a pas d'élan, même s'il a été long.
      const b = echantillons[echantillons.length - 1]
      const a = echantillons.find((e) => e.t >= b.t - 100) ?? echantillons[0]
      const dt = Math.max(16, b.t - a.t)
      // Vitesse en crans par seconde, puis un quart de seconde d'élan.
      const vitesse = (-(b.x - a.x) / (largeur * 0.95)) * (1000 / dt)
      const crans = Math.max(-3, Math.min(3, Math.round(tirageRef.current + vitesse * 0.22)))
      tirageRef.current = 0
      setTirage(0)
      if (crans !== 0) {
        setIndex((i) => (((i + crans) % N) + N) % N)
        sfxMove()
      }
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
  }, [live, searching, N, telephone])

  const selectAt = (i: number) => {
    if (launching) return
    // Le clic qui termine un glissé n'est pas un choix.
    if (performance.now() - tireRecent.current < 250) return
    if (i === index) {
      sfxConfirm()
      launch()
    } else {
      setIndex(i)
      sfxMove()
    }
  }

  if (telephone) {
    return (
      <div className="app sur-telephone" data-crt="off">
        <Background />
        {sauteLaCeremonie.current && <Rideau sens="ouverture" />}
        <ConsolePoche
          rack={rack}
          index={Math.min(index, N - 1)}
          lancement={launching}
          onIndex={setIndex}
          onLancer={lancerPoche}
        />
        {chargement && <Chargement game={game} />}
      </div>
    )
  }

  return (
    <div
      className={`app phase-${phase} ${launching ? 'is-launching' : ''} ${searching ? 'is-searching' : ''}`}
      data-crt={options.crt ? 'on' : 'off'}
      data-balayage={options.balayage ? 'on' : 'off'}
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
          {/* Les lignes de balayage du tube, sur le rack seulement : la plaque,
              où l'on lit, reste nette. */}
          <span className="crt-scan" aria-hidden="true" />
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

          <div
            className={`rack ${tirage !== 0 ? 'is-dragging' : ''}`}
            ref={rackRef}
            role="listbox"
            aria-label="Mini-jeux disponibles"
          >
            {rack.map((g, i) => {
              const offset = ecartAnneau(i, index, N)
              return (
                <Cartridge
                  key={g.id}
                  game={g}
                  offset={offset - tirage}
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
              font déjà le travail, elles, et une dizaine d'arrêts sur des cibles de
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
          <span className="options-ancre">
            <button
              type="button"
              className="hint hint-btn options-open"
              aria-expanded={optionsOuvertes}
              aria-haspopup="menu"
              onClick={() => {
                setOptionsOuvertes((o) => !o)
                if (optionsOuvertes) sfxFerme()
                else sfxOuvre()
              }}
            >
              <kbd>O</kbd> options
            </button>
            {optionsOuvertes && (
              <OptionsMenu options={options} changer={changerOption} onClose={() => setOptionsOuvertes(false)} />
            )}
          </span>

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
      <div className="crt-eclair" aria-hidden="true" />
      {chargement && <Chargement game={game} />}
    </div>
  )
}
