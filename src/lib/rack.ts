/**
 * Quels jeux le rack affiche, et dans quel ordre.
 *
 * La liste des cartouches vit dans `games.ts` — elle décrit ce qui existe.
 * `public/rack.json` décide de ce qu'on **montre**, et il est lu au démarrage
 * plutôt que compilé : on le modifie, on pousse, et le rack change sans qu'une
 * ligne de TypeScript ait été touchée.
 *
 * ─── LA RÈGLE QUI ÉVITE DE CHERCHER LONGTEMPS ───────────────────────────────
 *
 * **Un jeu absent du fichier reste affiché.** L'inverse — masquer par défaut,
 * n'afficher que ce qui est déclaré — paraît plus rigoureux et se paie au
 * premier oubli : on ajoute une cartouche dans `games.ts`, elle n'apparaît pas,
 * et rien nulle part ne dit pourquoi.
 *
 * Pour la même raison, toute anomalie rend le rack **complet** : fichier
 * manquant, JSON cassé, ou configuration qui masquerait absolument tout. Une
 * virgule mal placée ne doit pas donner une arcade vide, qui se lit comme une
 * panne et non comme un réglage.
 */

import type { Game } from '../data/games'

export interface ReglageJeu {
  actif?: boolean
  ordre?: number
}

export interface ConfigRack {
  jeux?: Record<string, ReglageJeu>
}

/** Où le fichier est servi. Chemin absolu : le hub vit à la racine du domaine. */
export const CHEMIN_RACK = '/rack.json'

/**
 * Applique la configuration à la liste des cartouches.
 *
 * Pure et sans réseau : c'est elle qu'on teste, le chargement n'étant qu'un
 * `fetch` autour.
 */
export function appliquerConfig(jeux: readonly Game[], config: ConfigRack | null): Game[] {
  const reglages = config?.jeux
  if (reglages === undefined || reglages === null || typeof reglages !== 'object') {
    return [...jeux]
  }

  const gardes = jeux.filter((jeu) => reglages[jeu.id]?.actif !== false)

  // Tout masquer est presque toujours une faute de frappe, jamais une intention :
  // un rack vide n'a rien à montrer et ressemble à une panne.
  if (gardes.length === 0) return [...jeux]

  // Les jeux sans `ordre` gardent celui de `games.ts` et passent après ceux qui
  // en ont un — sinon les déclarer partiellement mélangerait tout.
  const rang = (jeu: Game, index: number): number => {
    const ordre = reglages[jeu.id]?.ordre
    return typeof ordre === 'number' && Number.isFinite(ordre) ? ordre : 1_000 + index
  }

  return gardes
    .map((jeu, index) => ({ jeu, rang: rang(jeu, index) }))
    .sort((a, b) => a.rang - b.rang)
    .map(({ jeu }) => jeu)
}

/**
 * Va chercher la configuration.
 *
 * Rend `null` sur la moindre difficulté — hors ligne, 404, JSON cassé — et
 * l'appelant affiche alors le rack complet.
 */
export async function chargerConfig(chemin = CHEMIN_RACK): Promise<ConfigRack | null> {
  try {
    const reponse = await fetch(chemin, { cache: 'no-cache' })
    if (!reponse.ok) return null
    const brut: unknown = await reponse.json()
    if (brut === null || typeof brut !== 'object') return null
    return brut as ConfigRack
  } catch {
    return null
  }
}
