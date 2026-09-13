/**
 * Distance signée la plus courte entre deux index sur un anneau de `n`.
 *
 * À égalité — la cartouche d'en face sur un rack pair — on passe par la
 * gauche : le cas n'existait pas sur onze, et il fallait bien le fixer pour
 * qu'un rack de deux se comporte toujours de la même façon.
 */
export function ecartAnneau(i: number, index: number, n: number): number {
  let d = (((i - index) % n) + n) % n
  if (d >= n / 2) d -= n
  return d
}

/**
 * Jusqu'où le rack montre sa marchandise.
 *
 * 2,6 donnait cinq cartouches sur onze : six jeux, la majorité du catalogue,
 * n'existaient pas à l'écran. Un rack qui cache 55 % de ce qu'il vend n'est pas
 * un rack, c'est une vitrine à un article. 3,4 en montre sept — la septième
 * n'est qu'une tranche, et c'est exactement ce qu'il faut : elle dit « il y en
 * a d'autres » sans réclamer d'être lue.
 */
export const VISIBLES = 3.4
