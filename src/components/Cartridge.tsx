import type { Game } from '../data/games'
import { CoverArt, aUneJaquette } from './CoverArt'
import { VISIBLES } from '../lib/anneau'

interface Props {
  game: Game
  /** Distance signée par rapport à la cartouche sélectionnée (0 = au centre). */
  offset: number
  active: boolean
  onSelect: () => void
}

/* L'écartement est exprimé en pourcentage de la largeur d'une cartouche : le
   rack garde ainsi les mêmes proportions quand les tailles changent selon
   l'écran. La profondeur suit la même règle mais côté CSS — --z-lift et --z-step
   sont eux aussi tirés de la largeur de la cartouche, sans quoi une cartouche
   qui grandit sur un grand écran s'avancerait toujours de la même poignée de
   pixels et la 3D s'aplatirait. */
const STEP_X = 96
const GAP_X = 26
const STEP_ROT = 38
/* Un supplément d'écart à partir de la deuxième voisine. Le logo des jaquettes
   est en bas à gauche : à droite du centre, la tranche de la première voisine
   en couvrait les 23 premiers pixels sur la deuxième — le L de LUTOM. */
const SPREAD_X = 10

/**
 * La pose d'une cartouche à une distance `o` du centre, **continue** : le rack
 * se tire au doigt et à la souris, donc la distance passe par toutes les
 * valeurs entre deux crans. Pour une distance entière, la pose est exactement
 * celle d'avant ; entre le centre et la première voisine, elle se fond de
 * l'une à l'autre au lieu de sauter.
 */
export function poseCartouche(o: number): string {
  const dist = Math.abs(o)
  const side = Math.sign(o)
  const t = Math.min(1, dist) // 0 au centre, 1 dès la première voisine
  const x = o * STEP_X + side * (GAP_X * t + Math.max(0, dist - 1) * SPREAD_X)
  const z =
    dist < 1
      ? `calc(var(--z-lift) * ${(1 - t).toFixed(4)} - var(--z-step) * ${t.toFixed(4)})`
      : `calc(var(--z-step) * ${(-dist).toFixed(4)})`
  const rot = -12 * (1 - t) + -side * STEP_ROT * t
  const scale = dist < 1 ? 1 - 0.11 * t : Math.max(0.68, 1 - dist * 0.11)
  return [
    `translateX(${x.toFixed(3)}%)`,
    `translateZ(${z})`,
    `rotateY(${rot.toFixed(3)}deg)`,
    `scale(${scale.toFixed(4)})`,
  ].join(' ')
}

export function Cartridge({ game, offset, active, onSelect }: Props) {
  const dist = Math.abs(offset)

  // La cartouche du centre s'avance et se tourne de trois quarts, les autres
  // partent en biais comme un rack de jeux qu'on feuillette. Ces -12 degrés sont
  // la pose de repos, et ils vivent ici — pas dans l'animation de balancement :
  // le transform de .case se transitionne, donc la cartouche n'est jamais prise
  // à plat entre deux états.
  const transform = poseCartouche(offset)

  return (
    <button
      type="button"
      className={`case ${active ? 'is-active' : ''} ${game.status}`}
      /* La distance sort dans le DOM parce que la feuille de style en a besoin :
         au doigt, seules la cartouche du centre et ses deux voisines prennent le
         tap — au-delà, leur milieu passe sous un montant de navigation et le
         geste tourne le rack d'un cran au lieu d'aller où l'on visait. */
      data-dist={Math.round(dist)}
      style={{
        transform,
        zIndex: 50 - Math.round(dist * 10),
        /* Sept cartouches visibles et pas cinq ; les lointaines s'estompent
           au lieu de disparaître d'un coup, la septième n'est qu'une tranche. */
        opacity: dist > VISIBLES ? 0 : Math.max(0.25, 1 - Math.max(0, dist - 2) * 0.5),
        /* `pointer-events` est passé à la feuille de style : il dépend du
           pointeur, et un style en ligne battrait la requête média. */
        ['--ink' as string]: game.palette.ink,
        ['--base' as string]: game.palette.shell ?? game.palette.base,
        ['--glow' as string]: game.palette.glow,
        ['--accent' as string]: game.palette.accent,
      }}
      onClick={onSelect}
      /* Le rack est une `listbox` : chacune de ses cartouches est donc une
         option, et une seule est choisie. `aria-current` sur un bouton n'avait
         pas ce sens — il disait « la page courante », pas « l'élément choisi
         d'une liste ». */
      role="option"
      aria-selected={active}
      aria-label={`${game.title}, ${game.subtitle}`}
      tabIndex={active ? 0 : -1}
    >
      <span className="case-3d">
        {/* La coque plastique, coin supérieur droit tranché comme il se doit. */}
        <span className="case-face">
          {/* L'étiquette prend toute la largeur utile : c'est elle qu'on
              regarde. Le titre est dessiné dans la jaquette ; le texte reste
              là pour les lecteurs d'écran et pour un jeu sans jaquette. */}
          <span className={`cart-label ${aUneJaquette(game) ? 'has-cover' : ''}`}>
            <CoverArt game={game} prioritaire={active} />
            <span className="cart-label-band">
              <span className="cart-title">{game.title}</span>
              <span className="cart-sub">{game.subtitle}</span>
            </span>
          </span>

          <span className="cart-brand">
            <span className="cart-brand-mark" aria-hidden="true" />
            TOMBP
            <em>{game.id}</em>
          </span>

          <span className="cart-grip" aria-hidden="true" />
          <span className="cart-pins" aria-hidden="true" />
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

      {/* Reflet : la cartouche est posée sur un sol brillant. Seule celle du
          centre en a un — les autres n'en montraient qu'un fantôme à 0 %, qui
          coûtait pourtant une image et un calque chacune. */}
      {active && (
        <span className="case-mirror" aria-hidden="true">
          <span className="case-mirror-inner">
            <CoverArt game={game} prioritaire />
          </span>
        </span>
      )}

      <span className="case-shadow" aria-hidden="true" />
    </button>
  )
}
