import { useEffect, useRef, useState } from 'react'
import type { Game } from '../../data/games'
import { SIX_ET_PLUS, libellePlaces, pourTablee } from '../../lib/tablee'
import { toucherCran } from '../../lib/toucher'
import { sfxCurseur } from '../../lib/audio'
import { CoverArt } from '../CoverArt'
import { ToMaiMaiLink } from '../ToMaiMaiLink'

/**
 * Le rayon : toutes les cartouches d'un coup d'œil.
 *
 * Il remplace la recherche au clavier du PC. Sur un téléphone, on ne tape pas
 * un nom de jeu : on est trois sur un canapé et on se demande à quoi jouer.
 * Les touches du nombre sont donc en bas, sous le pouce, et la grille au-dessus.
 */
export function Rayon({
  rack,
  actuel,
  onFermer,
}: {
  rack: readonly Game[]
  actuel: string
  /** L'identifiant choisi, ou `null` si on referme sans choisir. */
  onFermer: (id: string | null) => void
}) {
  const [nombre, setNombre] = useState<number | null>(null)
  const fermer = useRef<HTMLButtonElement>(null)
  const jeux = pourTablee(rack, nombre)

  useEffect(() => {
    const avant = document.activeElement
    fermer.current?.focus({ preventScroll: true })
    const surTouche = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFermer(null)
    }
    window.addEventListener('keydown', surTouche)
    return () => {
      window.removeEventListener('keydown', surTouche)
      if (avant instanceof HTMLElement) avant.focus({ preventScroll: true })
    }
  }, [onFermer])

  const auHasard = () => {
    const autres = jeux.filter((j) => j.game.id !== actuel)
    const parmi = autres.length > 0 ? autres : jeux
    const tire = parmi[Math.floor(Math.random() * parmi.length)]
    if (tire) onFermer(tire.game.id)
  }

  return (
    <div className="rayon-voile">
      <button type="button" className="rayon-dehors" tabIndex={-1} aria-hidden="true" onClick={() => onFermer(null)} />
      <div className="rayon" role="dialog" aria-modal="true" aria-label="Le rayon">
        <header className="rayon-tete">
          <h2>Le rayon</h2>
          <button type="button" ref={fermer} className="rayon-fermer" onClick={() => onFermer(null)}>
            Fermer
          </button>
        </header>

        <div className="rayon-defile">
          <ul className="rayon-grille">
            {jeux.map(({ game, accueil }) => (
              <li key={game.id}>
                <button
                  type="button"
                  className="rayon-jeu"
                  aria-current={game.id === actuel}
                  onClick={() => onFermer(game.id)}
                  style={{ ['--coque' as string]: game.palette.shell ?? game.palette.base }}
                >
                  <span className="rayon-image">
                    <CoverArt game={game} />
                  </span>
                  <span className="sr-only">{game.title}, </span>
                  <span className="rayon-places">
                    {accueil === 'robots' ? 'avec des robots' : libellePlaces(game)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="rayon-pied">
            <ToMaiMaiLink />
            <a href="https://www.tombp.fr" target="_blank" rel="noopener noreferrer">
              fait par Tomi-Tom<span className="sr-only"> (nouvel onglet)</span>
            </a>
          </p>
        </div>

        <div className="rayon-clavier">
          <p id="rayon-question">
            Vous êtes combien ?
            <span role="status">{jeux.length > 1 ? `${jeux.length} jeux` : `${jeux.length} jeu`}</span>
          </p>
          <div className="rayon-nombres" role="group" aria-labelledby="rayon-question">
            {[1, 2, 3, 4, 5, SIX_ET_PLUS].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={nombre === n}
                aria-label={n === SIX_ET_PLUS ? '6 ou plus' : String(n)}
                onClick={() => {
                  setNombre((actuelN) => (actuelN === n ? null : n))
                  sfxCurseur()
                  toucherCran()
                }}
              >
                {n === SIX_ET_PLUS ? '6+' : n}
              </button>
            ))}
          </div>
          <button type="button" className="rayon-hasard" onClick={auHasard}>
            Choisir au hasard
          </button>
        </div>
      </div>
    </div>
  )
}
