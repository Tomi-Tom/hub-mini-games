import type { Game } from '../data/games'
import { CoverArt } from './CoverArt'

interface Props {
  game: Game
  /** Distance signée par rapport à la cartouche sélectionnée (0 = au centre). */
  offset: number
  active: boolean
  onSelect: () => void
}

/* L'écartement est exprimé en pourcentage de la largeur d'une cartouche : le
   rack garde ainsi les mêmes proportions quand les tailles changent selon
   l'écran. */
const STEP_X = 96
const GAP_X = 26
const STEP_Z = 230
const STEP_ROT = 38

export function Cartridge({ game, offset, active, onSelect }: Props) {
  const dist = Math.abs(offset)
  const side = Math.sign(offset)

  // La cartouche du centre s'avance et se redresse, les autres partent en biais
  // comme un rack de jeux qu'on feuillette.
  const transform = [
    `translateX(${offset * STEP_X + side * GAP_X}%)`,
    `translateZ(${active ? 110 : -dist * STEP_Z}px)`,
    `rotateY(${active ? 0 : -side * STEP_ROT}deg)`,
    `scale(${active ? 1 : Math.max(0.68, 1 - dist * 0.11)})`,
  ].join(' ')

  return (
    <button
      type="button"
      className={`case ${active ? 'is-active' : ''} ${game.status}`}
      style={{
        transform,
        zIndex: 50 - Math.round(dist * 10),
        opacity: dist > 2.6 ? 0 : 1,
        pointerEvents: dist > 2.6 ? 'none' : 'auto',
        ['--ink' as string]: game.palette.ink,
        ['--base' as string]: game.palette.shell ?? game.palette.base,
        ['--glow' as string]: game.palette.glow,
        ['--accent' as string]: game.palette.accent,
      }}
      onClick={onSelect}
      aria-label={`${game.title}, ${game.subtitle}`}
      aria-current={active}
      tabIndex={active ? 0 : -1}
    >
      <span className="case-3d">
        {/* La coque plastique, coin supérieur droit tranché comme il se doit. */}
        <span className="case-face">
          <span className="cart-vents" aria-hidden="true" />

          <span className="cart-label">
            <CoverArt game={game} />
            <span className="cart-label-band">
              <span className="cart-title">{game.title}</span>
              <span className="cart-sub">{game.subtitle}</span>
            </span>
            <span className="cart-label-gloss" />
          </span>

          <span className="cart-brand">
            <span className="cart-brand-mark" aria-hidden="true" />
            TOMBP
            <em>{game.id}</em>
          </span>

          <span className="cart-grip" aria-hidden="true" />
          <span className="cart-pins" aria-hidden="true" />
          <span className="case-gloss" aria-hidden="true" />
          <span className="case-jewel" aria-hidden="true" />
        </span>

        <span className="case-spine">
          <span className="case-spine-text">{game.title}</span>
          <span className="case-spine-id">{game.id}</span>
        </span>

        <span className="case-edge" />
        <span className="case-bevel" />
        <span className="case-top" />
        <span className="case-back" />
      </span>

      {/* Reflet : la cartouche est posée sur un sol brillant. */}
      <span className="case-mirror" aria-hidden="true">
        <span className="case-mirror-inner">
          <CoverArt game={game} />
        </span>
      </span>

      <span className="case-shadow" aria-hidden="true" />
    </button>
  )
}
