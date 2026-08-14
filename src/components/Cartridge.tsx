import type { Game } from '../data/games'
import { CoverArt } from './CoverArt'

interface Props {
  game: Game
  /** Distance signée par rapport au disque sélectionné (0 = au centre). */
  offset: number
  active: boolean
  onSelect: () => void
}

const STEP_X = 224
const STEP_Z = 190
const STEP_ROT = 34

export function Cartridge({ game, offset, active, onSelect }: Props) {
  const dist = Math.abs(offset)
  const side = Math.sign(offset)

  // Le boîtier au centre s'avance et se redresse ; les autres partent en biais,
  // comme un rack de jeux qu'on feuillette.
  const transform = [
    `translateX(${offset * STEP_X + side * 46}px)`,
    `translateZ(${active ? 90 : -dist * STEP_Z}px)`,
    `rotateY(${active ? 0 : -side * STEP_ROT}deg)`,
    `scale(${active ? 1 : Math.max(0.72, 1 - dist * 0.09)})`,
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
        ['--base' as string]: game.palette.base,
        ['--glow' as string]: game.palette.glow,
        ['--accent' as string]: game.palette.accent,
      }}
      onClick={onSelect}
      aria-label={`${game.title} — ${game.subtitle}`}
      aria-current={active}
      tabIndex={active ? 0 : -1}
    >
      <span className="case-3d">
        <span className="case-face">
          <CoverArt game={game} />
          <span className="case-band">
            <span className="case-band-title">{game.title}</span>
            <span className="case-band-sub">{game.subtitle}</span>
          </span>
          <span className="case-rating">{game.status === 'live' ? 'A' : '?'}</span>
          <span className="case-gloss" />
          <span className="case-jewel" />
        </span>

        <span className="case-spine">
          <span className="case-spine-text">{game.title}</span>
          <span className="case-spine-id">{game.id}</span>
        </span>

        <span className="case-edge" />
        <span className="case-back" />
      </span>

      {/* Reflet au sol : le boîtier est posé sur un plan brillant. */}
      <span className="case-mirror" aria-hidden="true">
        <CoverArt game={game} />
      </span>

      <span className="case-shadow" />
    </button>
  )
}
