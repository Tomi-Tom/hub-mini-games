import type { Game } from '../data/games'

/**
 * La recherche du rack.
 *
 * Sept cartouches tiennent à l'écran, donc chercher ne sert à rien aujourd'hui.
 * Ce n'est pas pour aujourd'hui : le rack grandit d'un jeu toutes les semaines,
 * et le jour où il en compte vingt, faire défiler pour retrouver le Yams sera
 * pénible. Autant que la mécanique existe avant d'en avoir besoin.
 *
 * Trois décisions, et elles tiennent toutes à ce que les gens tapent vraiment.
 *
 * **On cherche sur tout, pas seulement sur le titre.** Quelqu'un qui cherche un
 * jeu de dés tape « dés », pas « Yamstom ». Le genre, le nombre de joueurs et le
 * pitch comptent donc autant que le nom.
 *
 * **Les accents ne comptent pas.** « dés » et « des » doivent trouver la même
 * chose, sans quoi la recherche punit celui qui tape vite.
 *
 * **Le classement suit l'endroit où ça matche.** Un mot trouvé dans le titre
 * vaut mieux que le même mot noyé dans un pitch de trois lignes : sans ce
 * classement, chercher « belote » remonterait Belotom en quatrième position,
 * derrière trois jeux dont le pitch mentionne la belote.
 */

/** Dépouille pour comparer : minuscules, sans accent, espaces resserrés. */
export function fold(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Ce qui pèse dans le classement, du plus fort au plus faible. */
const FIELDS: { of: (game: Game) => string; weight: number }[] = [
  { of: (game) => game.title, weight: 100 },
  { of: (game) => game.genre, weight: 40 },
  { of: (game) => game.subtitle, weight: 30 },
  { of: (game) => game.players, weight: 24 },
  { of: (game) => game.id, weight: 20 },
  { of: (game) => game.blurb, weight: 10 },
]

/**
 * Le score d'un jeu pour une requête, ou `0` s'il ne correspond pas.
 *
 * Chaque mot de la requête doit se retrouver quelque part : taper « dés 2 »
 * ne doit pas remonter tous les jeux de dés, seulement ceux qui se jouent
 * aussi à deux. Un mot absent partout élimine le jeu, quelle que soit la
 * qualité des autres correspondances.
 */
export function scoreGame(game: Game, query: string): number {
  const words = fold(query).split(' ').filter(Boolean)
  if (words.length === 0) return 0

  const fields = FIELDS.map((field) => ({ text: fold(field.of(game)), weight: field.weight }))
  let total = 0

  for (const word of words) {
    let best = 0
    for (const field of fields) {
      const at = field.text.indexOf(word)
      if (at < 0) continue
      // Un mot qui commence le champ vaut mieux qu'un mot trouvé au milieu :
      // « bat » doit d'abord donner Bataillotom, pas « on se bat ».
      const bonus = at === 0 ? 1.5 : field.text[at - 1] === ' ' ? 1.2 : 1
      best = Math.max(best, field.weight * bonus)
    }
    if (best === 0) return 0
    total += best
  }

  return total
}

/** Les jeux qui correspondent, les plus pertinents d'abord. */
export function searchGames(games: readonly Game[], query: string): Game[] {
  if (fold(query) === '') return [...games]
  return games
    .map((game) => ({ game, score: scoreGame(game, query) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.game)
}
