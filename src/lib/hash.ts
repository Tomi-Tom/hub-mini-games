import type { Game } from '../data/games'

/**
 * L'état du hub dans l'URL.
 *
 * `arcade.tombp.fr/#TBP-005` ouvre sur Bataillotom, sans cérémonie. C'est
 * partageable, rechargeable, et c'est ce que les onze jeux renvoient dans leur
 * lien retour : le parcours réel de quelqu'un qui essaie la collection est
 * hub → jeu → hub → jeu, et il coûtait 2 182 ms d'attract et de boot à chaque
 * retour, plus l'oubli systématique de la cartouche qu'on regardait.
 *
 * La forme est volontairement minuscule — un identifiant, rien d'autre — pour
 * qu'un jeu puisse la fabriquer sans dépendre de ce fichier.
 */

const FORME = /^#\/?(TBP-\d{3})$/i

export function idDepuisHash(hash: string): string | null {
  const m = FORME.exec(hash)
  return m ? m[1].toUpperCase() : null
}

export function hashDepuisId(id: string): string {
  return `#${id}`
}

/**
 * L'index de la cartouche dans le rack **affiché**, qui n'est pas toujours le
 * catalogue complet : `rack.json` peut en masquer. Un identifiant inconnu ou
 * masqué retombe sur la première, jamais sur -1.
 */
export function indexDepuisHash(hash: string, rack: readonly Game[]): number {
  const id = idDepuisHash(hash)
  if (id === null) return 0
  const at = rack.findIndex((g) => g.id === id)
  return at >= 0 ? at : 0
}
