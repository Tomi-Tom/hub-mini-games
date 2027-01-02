import type { Game } from '../data/games'

/**
 * La jaquette collée sur la cartouche.
 *
 * Ce n'est plus un dessin SVG : les neuf jaquettes du rack sont de vraies
 * scènes 3D low-poly, rendues une fois pour toutes à 240×256 avec les défauts
 * d'une PlayStation (sommets aimantés, textures affines, couleur 15 bits
 * tramée), puis rangées dans `public/covers/` en WebP sans perte — 10 à 17 Ko
 * chacune. Elles sortent de l'atelier `scripts/jaquettes-ps1/` (voir son README).
 *
 * Le titre est dessiné dans l'image (c'est le logo du jeu) : le texte que lit
 * un lecteur d'écran est porté par la cartouche, pas par l'image, qui reste
 * décorative.
 *
 * Un jeu sans jaquette — ceux que `rack.json` a retirés et qui ne
 * reviendraient que si le fichier manquait — garde une étiquette en texte :
 * le rack ne doit jamais montrer une image cassée.
 */
export const JAQUETTES: ReadonlySet<string> = new Set([
  'TBP-001',
  'TBP-002',
  'TBP-003',
  'TBP-004',
  'TBP-005',
  'TBP-006',
  'TBP-007',
  'TBP-008',
  'TBP-012',
  'TBP-013',
  'TBP-014',
  'TBP-015',
  'TBP-016',
  'TBP-017',
  'TBP-018',
  'TBP-019',
])

export function aUneJaquette(game: Game): boolean {
  return JAQUETTES.has(game.id)
}

export function jaquette(game: Game): string {
  return `/covers/${game.id.toLowerCase()}.webp`
}

interface Props {
  game: Game
  /** La cartouche du centre est l'image la plus grande de l'écran : elle passe devant. */
  prioritaire?: boolean
}

export function CoverArt({ game, prioritaire = false }: Props) {
  if (!aUneJaquette(game)) {
    return (
      <span className="cover-art cover-art--texte" aria-hidden="true">
        <span>{game.title}</span>
      </span>
    )
  }
  return (
    <img
      className="cover-art"
      src={jaquette(game)}
      width={240}
      height={256}
      alt=""
      decoding="async"
      loading={prioritaire ? 'eager' : 'lazy'}
      // L'attribut est en minuscules dans le DOM ; React 19 le connaît sous ce nom.
      fetchPriority={prioritaire ? 'high' : 'auto'}
      draggable={false}
    />
  )
}
