import type { Game } from '../data/games'

/**
 * « Vous êtes combien ? » — la question qu'on se pose téléphone en main.
 *
 * Le nombre de places se lit dans `players` (« 2 À 8 JOUEURS »), la seule
 * source. Les robots, eux, ne sont écrits nulle part dans les fiches : la liste
 * ci-dessous est relevée dans le salon de chaque jeu.
 */
export const COMPLETE_PAR_ROBOTS: ReadonlySet<string> = new Set([
  'TBP-001', // Belotom
  'TBP-003', // Lutom
  'TBP-004', // MastomMind
  'TBP-005', // Bataillotom
  'TBP-006', // Yamstom
  'TBP-007', // Motustom
])

/** La dernière touche du rayon vaut « 6 ou plus ». */
export const SIX_ET_PLUS = 6

export function places(game: Game): { min: number; max: number } {
  const m = /^(\d+)(?:\s*À\s*(\d+))?/i.exec(game.players)
  if (!m) return { min: 1, max: Infinity }
  const min = Number(m[1])
  return { min, max: m[2] ? Number(m[2]) : min }
}

export type Accueil = 'oui' | 'robots' | 'non'

/** Ce jeu se joue-t-il à `n` ? `robots` : oui, en complétant la table. */
export function accueille(game: Game, n: number): Accueil {
  const { min, max } = places(game)
  if (n >= SIX_ET_PLUS) return max >= SIX_ET_PLUS ? 'oui' : 'non'
  if (n > max) return 'non'
  if (n >= min) return 'oui'
  return COMPLETE_PAR_ROBOTS.has(game.id) ? 'robots' : 'non'
}

/** Les jeux pour `n` joueurs : d'abord ceux qui n'ont besoin de personne d'autre. */
export function pourTablee(games: readonly Game[], n: number | null): { game: Game; accueil: Accueil }[] {
  if (n === null) return games.map((game) => ({ game, accueil: 'oui' as const }))
  const tous = games.map((game) => ({ game, accueil: accueille(game, n) }))
  return [...tous.filter((j) => j.accueil === 'oui'), ...tous.filter((j) => j.accueil === 'robots')]
}

/** « 2 à 8 joueurs », sans les équipes ni les capitales du rack. */
export function libellePlaces(game: Game): string {
  return game.players.split('·')[0].trim().toLowerCase()
}
