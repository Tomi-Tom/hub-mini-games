import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { Game } from '../../data/games'
import { ecartAnneau } from '../../lib/anneau'
import { libellePlaces } from '../../lib/tablee'
import { toucherArme, toucherCran } from '../../lib/toucher'
import { sfxFerme, sfxMove, sfxOuvre } from '../../lib/audio'
import { CoverArt } from '../CoverArt'
import { VolumeBar } from '../VolumeBar'
import { Rayon } from './Rayon'
import './poche.css'

/**
 * Le hub au téléphone : une console de poche.
 *
 * Ce n'est pas le rack du PC en plus étroit, c'est un autre objet. La cartouche
 * occupe l'écran, la machine occupe le pouce, et les trois gestes sont ceux
 * qu'on faisait avec une vraie :
 *
 *   glisser de côté    changer de cartouche
 *   toucher            la retourner, pour lire le dos
 *   tirer vers le bas  l'enfoncer dans la fente, et jouer
 *
 * Chaque geste a son bouton : aucun n'est le seul chemin.
 *
 * Pendant un geste, rien ne passe par React : `--t` (le décalage, en crans) et
 * `--y` (la descente, en pixels) s'écrivent directement sur la racine.
 */

/** Au-delà de cette descente, lâcher la cartouche la lance. */
const SEUIL = 84
const CLE_INSEREE = 'tombp.poche.inseree'

interface Geste {
  id: number
  x: number
  y: number
  axe: 'x' | 'y' | null
  pas: number
  t: number
  dy: number
  arme: boolean
  traces: { x: number; y: number; t: number }[]
}

interface Props {
  rack: readonly Game[]
  index: number
  lancement: boolean
  onIndex: (index: number) => void
  onLancer: () => void
}

function dejaInseree(): boolean {
  try {
    return localStorage.getItem(CLE_INSEREE) === '1'
  } catch {
    return false
  }
}

export function ConsolePoche({ rack, index, lancement, onIndex, onLancer }: Props) {
  const racine = useRef<HTMLDivElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const geste = useRef<Geste | null>(null)
  const finDeGeste = useRef(0)
  const [retournee, setRetournee] = useState(false)
  const [rayon, setRayon] = useState(false)
  const [apprend] = useState(() => !dejaInseree())
  const choix = useRef<string | null>(null)

  const N = rack.length
  const game = rack[index] ?? rack[0]

  const poser = (nom: '--t' | '--y' | '--prise', valeur: string) => racine.current?.style.setProperty(nom, valeur)

  const aller = useCallback(
    (crans: number) => {
      // Synchrone : le décalage du doigt et l'index changent dans la même image,
      // sinon la cartouche revient d'un cran avant de repartir.
      flushSync(() => {
        setRetournee(false)
        if (crans !== 0) onIndex((((index + crans) % N) + N) % N)
      })
      poser('--t', '0')
      if (crans !== 0) {
        sfxMove()
        toucherCran()
      }
    },
    [index, N, onIndex],
  )

  // L'insertion : la distance se mesure, la cartouche s'enfonce à moitié.
  useLayoutEffect(() => {
    if (!lancement) {
      poser('--y', '0px')
      poser('--prise', '0')
      return
    }
    setRetournee(false)
    const cart = scene.current?.querySelector<HTMLElement>('.poche-cart.est-active')
    const cadre = scene.current?.getBoundingClientRect()
    if (cart && cadre) {
      const bas = cart.offsetTop + cart.offsetHeight / 2
      poser('--y', `${Math.round(cadre.height - bas + cart.offsetHeight * 0.55)}px`)
      poser('--prise', '1')
    }
    try {
      localStorage.setItem(CLE_INSEREE, '1')
    } catch {
      /* la leçon se rejouera, ce n'est pas grave */
    }
  }, [lancement])

  const down = (e: React.PointerEvent) => {
    if (lancement || !e.isPrimary || e.button !== 0) return
    geste.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      axe: null,
      pas: (scene.current?.querySelector<HTMLElement>('.poche-cart')?.offsetWidth ?? 300) + 16,
      t: 0,
      dy: 0,
      arme: false,
      traces: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }],
    }
  }

  const move = (e: React.PointerEvent) => {
    const g = geste.current
    if (!g || g.id !== e.pointerId) return
    const dx = e.clientX - g.x
    const dy = e.clientY - g.y
    if (g.axe === null) {
      if (Math.hypot(dx, dy) < 10) return
      // Retournée, la cartouche se lit : le doigt vertical fait défiler le dos.
      if (Math.abs(dx) <= Math.abs(dy) && retournee) return
      g.axe = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
      racine.current?.classList.add('est-tenue')
      scene.current?.setPointerCapture(e.pointerId)
    }
    g.traces.push({ x: e.clientX, y: e.clientY, t: e.timeStamp })
    if (g.traces.length > 6) g.traces.shift()

    if (g.axe === 'x') {
      const brut = -dx / g.pas
      g.t = Math.abs(brut) <= 1 ? brut : Math.sign(brut) * (1 + (Math.abs(brut) - 1) * 0.3)
      poser('--t', g.t.toFixed(4))
      return
    }
    // Vers le haut il n'y a rien : la cartouche résiste.
    g.dy = dy > 0 ? dy : dy * 0.18
    poser('--y', `${g.dy.toFixed(1)}px`)
    poser('--prise', Math.min(1, Math.max(0, g.dy / SEUIL)).toFixed(3))
    const arme = g.dy >= SEUIL
    if (arme && !g.arme) toucherArme()
    g.arme = arme
  }

  const lacher = (e: React.PointerEvent, annule: boolean) => {
    const g = geste.current
    if (!g || g.id !== e.pointerId) return
    geste.current = null
    racine.current?.classList.remove('est-tenue')
    if (g.axe === null) return
    finDeGeste.current = performance.now()

    const b = g.traces[g.traces.length - 1]
    const a = g.traces.find((p) => p.t >= b.t - 100) ?? g.traces[0]
    const dt = Math.max(16, b.t - a.t)
    // Un doigt qui s'est arrêté avant de se lever n'a plus d'élan.
    const elan = e.timeStamp - b.t < 80

    if (g.axe === 'x') {
      const v = elan ? (-(b.x - a.x) / g.pas) * (1000 / dt) : 0
      aller(annule ? 0 : Math.max(-1, Math.min(1, Math.round(g.t + v * 0.2))))
      return
    }
    const vy = elan ? (b.y - a.y) / dt : 0
    if (!annule && (g.arme || (g.dy > 36 && vy > 0.7))) {
      onLancer()
      return
    }
    poser('--y', '0px')
    poser('--prise', '0')
  }

  /** Le clic que le navigateur émet au bout d'un glissé n'est pas un toucher. */
  const vraiToucher = () => performance.now() - finDeGeste.current > 300

  const retourner = () => {
    if (lancement) return
    setRetournee((r) => !r)
    if (retournee) sfxFerme()
    else sfxOuvre()
  }

  // Le rayon se ferme aussi avec le bouton « retour » du téléphone : il pose
  // une entrée d'historique, et toute fermeture passe par elle.
  const ouvrirRayon = () => {
    if (lancement) return
    window.history.pushState({ rayon: true }, '')
    choix.current = null
    setRayon(true)
    sfxOuvre()
  }
  const fermerRayon = useCallback((id: string | null) => {
    choix.current = id
    window.history.back()
  }, [])
  useEffect(() => {
    if (!rayon) return
    const surRetour = () => {
      setRayon(false)
      const at = rack.findIndex((g) => g.id === choix.current)
      if (at < 0) {
        sfxFerme()
        return
      }
      setRetournee(false)
      onIndex(at)
      sfxMove()
      toucherCran()
    }
    window.addEventListener('popstate', surRetour)
    return () => window.removeEventListener('popstate', surRetour)
  }, [rayon, rack, onIndex])

  return (
    <div
      ref={racine}
      className={`poche ${lancement ? 'est-inseree' : ''} ${apprend ? 'novice' : ''} ${apprend && !lancement && !retournee ? 'apprend' : ''}`}
      style={{ ['--lueur' as string]: game.palette.glow, ['--accent' as string]: game.palette.accent }}
    >
      <span className="poche-halo" key={game.id} aria-hidden="true" />

      <main
        className="poche-scene"
        ref={scene}
        inert={rayon}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => lacher(e, false)}
        onPointerCancel={(e) => lacher(e, true)}
      >
        <h1 className="sr-only">Choisir un jeu</h1>
        <p className="sr-only" role="status" aria-live="polite">
          {game.title}, {game.subtitle}. Cartouche {index + 1} sur {N}.
        </p>

        <span className="poche-gueule" aria-hidden="true" />

        {rack.map((g, i) => {
          const o = ecartAnneau(i, index, N)
          if (Math.abs(o) > 2) return null
          return (
            <CartouchePoche
              key={g.id}
              game={g}
              ecart={o}
              retournee={o === 0 && retournee}
              onToucher={() => vraiToucher() && retourner()}
              onRetourner={retourner}
            />
          )
        })}

        <button
          type="button"
          className="poche-bord poche-bord--gauche"
          aria-label="Cartouche précédente"
          onClick={() => vraiToucher() && !lancement && aller(-1)}
        />
        <button
          type="button"
          className="poche-bord poche-bord--droite"
          aria-label="Cartouche suivante"
          onClick={() => vraiToucher() && !lancement && aller(1)}
        />

        {apprend && (
          <p className="poche-lecon" aria-hidden="true">
            Glissez la cartouche dans la fente
          </p>
        )}
        <span className="poche-levre" aria-hidden="true">
          <i className="poche-voyant" />
        </span>
      </main>

      <section className="poche-machine" aria-label="Commandes" inert={rayon}>
        <div className="poche-lcd">
          <p className="poche-lcd-titre">
            <strong>{game.title}</strong>
            <span aria-hidden="true">
              {index + 1}/{N}
            </span>
          </p>
          <p className="poche-lcd-faits">
            <span>{libellePlaces(game)}</span>
            <span>{game.faits.duree}</span>
          </p>
          <span className="poche-lcd-rang" aria-hidden="true">
            {rack.map((g, i) => (
              <i key={g.id} className={i === index ? 'on' : ''} />
            ))}
          </span>
        </div>

        <div className="poche-touches">
          <button type="button" className="poche-touche" onClick={ouvrirRayon} aria-haspopup="dialog">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 4h4v14H3zM9 4h4v14H9zM15.2 5l3.8-1 3.4 13.4-3.8 1zM2 21h20" />
            </svg>
            Rayon
          </button>
          <button type="button" className="poche-jouer" onClick={onLancer} disabled={lancement || !game.url}>
            {game.url ? 'Jouer' : 'Bientôt'}
          </button>
          <div className="poche-touche poche-touche--son">
            <VolumeBar inline />
            <span aria-hidden="true">Son</span>
          </div>
        </div>
        <p className="poche-marque" aria-hidden="true">
          TOMBP INTERACTIVE
        </p>
      </section>

      {rayon && <Rayon rack={rack} actuel={game.id} onFermer={fermerRayon} />}
    </div>
  )
}

interface PropsCartouche {
  game: Game
  ecart: number
  retournee: boolean
  onToucher: () => void
  onRetourner: () => void
}

function CartouchePoche({ game, ecart, retournee, onToucher, onRetourner }: PropsCartouche) {
  const active = ecart === 0
  return (
    <div
      className={`poche-cart ${active ? 'est-active' : ''} ${retournee ? 'est-retournee' : ''}`}
      style={{
        ['--o' as string]: ecart,
        ['--coque' as string]: game.palette.shell ?? game.palette.base,
        ['--teinte' as string]: game.palette.accent,
      }}
      inert={!active}
      onClick={onToucher}
    >
      <div className="poche-corps">
        <div className="poche-face poche-devant" inert={retournee}>
          <div className="poche-etiquette">
            <CoverArt game={game} prioritaire={active} />
            {game.status !== 'live' && <span className="poche-chantier">En chantier</span>}
          </div>
          <button
            type="button"
            className="poche-retourner"
            onClick={(e) => {
              e.stopPropagation()
              onRetourner()
            }}
          >
            Lire le dos
          </button>
          <span className="poche-broches" aria-hidden="true" />
        </div>

        <div className="poche-face poche-dos" inert={!retournee}>
          <div className="poche-notice">
            <h2>{game.title}</h2>
            <p className="poche-genre">{game.genre.toLowerCase()}</p>
            <p>{game.blurb}</p>
          </div>
          <button
            type="button"
            className="poche-retourner"
            onClick={(e) => {
              e.stopPropagation()
              onRetourner()
            }}
          >
            Voir la jaquette
          </button>
          <span className="poche-broches" aria-hidden="true" />
        </div>
      </div>
    </div>
  )
}
