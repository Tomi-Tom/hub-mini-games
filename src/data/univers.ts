/**
 * L'univers de chaque jeu, tel que sa direction artistique l'a fixé.
 *
 * Belotom est un bistrot, Yamstom un atelier, Bataillotom un vestiaire : la
 * plaque du hub en garde un accent — une couleur pour le liseré et la notice,
 * une matière en pastille — sans quitter sa nuit d'acier. Un jeu sans univers
 * arrêté garde l'accent de sa cartouche, et la plaque ne porte pas d'étiquette.
 *
 * Les couleurs viennent des rapports de direction artistique
 * (`_suivi/rapports/belotom-da-bistrot.md`, `yamstom-da.md`,
 * `bataillotom-da.md`). Elles vivent au hub, et pas dans `@tombp/arcade` :
 * c'est un habillage de vitrine, pas une donnée que les jeux relisent.
 */
export interface Univers {
  /** Le nom affiché sur la pastille, en capitales sans accent (police à pixels). */
  nom: string
  /** L'accent : liseré de la plaque, filet de la notice. Lisible sur la nuit. */
  accent: string
  /** La matière, dessinée en CSS dans la pastille et le coin de la notice. */
  matiere: 'tapis' | 'bois' | 'carrelage'
  /** Les deux teintes de la matière. */
  fond: string
  trame: string
}

export const UNIVERS: Readonly<Record<string, Univers>> = {
  // Le Bistrot : tapis bordeaux sur chêne ciré, sous une suspension chaude.
  'TBP-001': { nom: 'LE BISTROT', accent: '#d9a441', matiere: 'tapis', fond: '#6e2328', trame: '#8a3036' },
  // L'Atelier : hêtre, fonte et le boîtier jaune du bouton coup-de-poing.
  'TBP-006': { nom: "L'ATELIER", accent: '#e9b824', matiere: 'bois', fond: '#c9a06a', trame: '#b0864f' },
  // Le Vestiaire : carrelage, tableau blanc, feutres bleu et rouge.
  'TBP-005': { nom: 'LE VESTIAIRE', accent: '#eef0ec', matiere: 'carrelage', fond: '#d9dcd3', trame: '#1f4fa0' },
}

export function universDe(id: string): Univers | null {
  return UNIVERS[id] ?? null
}
