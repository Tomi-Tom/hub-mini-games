/**
 * `@tombp/arcade` — le cadre commun de la collection.
 *
 * Le contrat tient en une phrase : **le cadre est commun, l'intérieur est
 * libre.** Même gabarit d'accueil, même retour, même son, même transition,
 * même fin, même signature — et chaque jeu garde sa matière, sa palette et son
 * vocabulaire.
 *
 * Aucun composant d'ici n'écrit une couleur en dur : tous passent par les
 * quatre variables déclarées dans `arcade.css`, que le jeu redéfinit.
 */

export { FICHES, GAMES, fiche } from './fiches'
export type { Fiche, Game, Statut, GameStatus } from './fiches'

export {
  CLE_VOLUME,
  VOLUME_DEFAUT,
  abonnerVolume,
  lireVolume,
  ecrireVolume,
  useVolume,
} from './volume'
export type { ReglageSon } from './volume'

export { bruitages, deverrouiller, appliquerVolume, contexte, bus } from './bruitages'
export type { Verdict } from './bruitages'

export { LienArcade } from './LienArcade'
export type { LienArcadeProps } from './LienArcade'

export { BoutonSon } from './BoutonSon'
export type { BoutonSonProps } from './BoutonSon'

export { Rideau, DUREE_RIDEAU } from './Rideau'
export type { RideauProps } from './Rideau'

export { DosDeBoite } from './DosDeBoite'
export type { DosDeBoiteProps } from './DosDeBoite'

export { EcranFin } from './EcranFin'
export type { EcranFinProps, ActionFin } from './EcranFin'
