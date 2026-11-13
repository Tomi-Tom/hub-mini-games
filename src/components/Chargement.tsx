import { createPortal } from 'react-dom'
import type { Game } from '../data/games'
import { universDe } from '../data/univers'

/**
 * L'écran de chargement, entre la cartouche avalée et le jeu.
 *
 * Il apparaît quand le tube s'est éteint, et il reste là tant que le
 * navigateur n'a pas dessiné la page du jeu : c'est lui qu'on regarde pendant
 * le réseau, au lieu d'un écran noir. Un disque qui tourne, le titre, la
 * couleur de l'univers, et « CHARGEMENT » qui égrène ses points — rien qui ne
 * s'anime autrement que par `transform` et `opacity`.
 *
 * Il vit hors de `.app`, par un portail : l'extinction du tube écrase `.app`
 * en un point, et l'écran de chargement doit, lui, rester plein cadre.
 */
export function Chargement({ game }: { game: Game }) {
  const univers = universDe(game.id)
  return createPortal(
    <div
      className="chargement"
      role="status"
      aria-live="assertive"
      style={{
        ['--c-accent' as string]: univers?.accent ?? game.palette.glow,
        ['--c-base' as string]: game.palette.shell ?? game.palette.base,
      }}
    >
      <div className="chargement-disque" aria-hidden="true">
        <span className="disque-face" />
        <span className="disque-trou" />
      </div>
      <p className="chargement-titre">{game.title}</p>
      <p className="chargement-texte">
        CHARGEMENT
        <span className="chargement-points" aria-hidden="true">
          <span>.</span>
          <span>.</span>
          <span>.</span>
        </span>
      </p>
      <p className="chargement-id" aria-hidden="true">
        {game.id} · TOMBP INTERACTIVE
      </p>
    </div>,
    document.body,
  )
}
