/**
 * Le retour sous le doigt.
 *
 * Android vibre, iOS ignore la demande : aucune information ne doit donc passer
 * par là seulement. Le son et le mouvement disent toujours la même chose.
 */
function vibrer(motif: number | number[]): void {
  try {
    navigator.vibrate?.(motif)
  } catch {
    /* refusé avant le premier geste, ou coupé par l'utilisateur */
  }
}

/** Un cran du rack. */
export const toucherCran = () => vibrer(8)
/** La cartouche est au-dessus de la fente : lâcher la fera partir. */
export const toucherArme = () => vibrer(16)
/** Le connecteur claque au fond. */
export const toucherClac = () => vibrer([24, 36, 40])
