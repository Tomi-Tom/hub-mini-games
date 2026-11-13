import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

/**
 * La notice du jeu, page par page, comme une boîte de dialogue de RPG.
 *
 * La fenêtre a une hauteur fixe, que la plaque lui donne et que la longueur du
 * texte ne touche jamais. Un pitch court y tient et laisse voir le cadre ; un
 * pitch long se replie sous un fondu, et une flèche clignotante dit qu'il y a
 * une suite. La suite défile toute seule, doucement, au rythme de lecture —
 * une seule fois, puis le texte revient à son début et s'arrête — et la
 * flèche la tourne à la demande.
 *
 * Pas de défilement natif : il ferait apparaître une barre, il volerait la
 * molette au rack, et il couperait la ligne n'importe où. Ici, le texte monte
 * d'un nombre entier de lignes, par `transform`, et en garde toujours une de
 * la page précédente pour qu'on ne perde pas le fil.
 */
export interface EtatNotice {
  /** Le décalage en pixels de la page affichée. */
  decalage: number
  page: number
  pages: number
  /** Hauteur de la fenêtre, arrondie à un nombre entier de lignes. */
  hauteur: number | null
  suivante: () => void
  /** À brancher sur la fenêtre et sur le texte. */
  fenetreRef: React.RefObject<HTMLDivElement | null>
  texteRef: React.RefObject<HTMLParagraphElement | null>
  /** Survol ou focus : la notice se tient tranquille pendant qu'on la lit. */
  setTenue: (tenue: boolean) => void
}

const mouvementReduit = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true

/** Un quart de seconde par mot, avec un plancher : le temps de lire la page. */
const dureeDePage = (mots: number) => Math.max(4200, mots * 260)

export function useNotice(texte: string): EtatNotice {
  const fenetreRef = useRef<HTMLDivElement>(null)
  const texteRef = useRef<HTMLParagraphElement>(null)
  const [mesure, setMesure] = useState({ ligne: 0, lignes: 0, total: 0 })
  const [page, setPage] = useState(0)
  const [tenue, setTenue] = useState(false)
  const [auto, setAuto] = useState(true)

  // Chaque jeu repart de la première page, et rejoue sa lecture une fois.
  useLayoutEffect(() => {
    setPage(0)
    setAuto(true)
  }, [texte])

  useLayoutEffect(() => {
    const fenetre = fenetreRef.current
    const p = texteRef.current
    if (!fenetre || !p) return
    const mesurer = () => {
      const ligne = parseFloat(getComputedStyle(p).lineHeight) || 20
      const dispo = fenetre.parentElement?.clientHeight ?? fenetre.clientHeight
      // La fenêtre prend la place que la plaque lui laisse, arrondie à la ligne :
      // jamais une demi-ligne coupée en bas.
      const lignes = Math.max(2, Math.floor((dispo + 1) / ligne))
      const total = Math.max(1, Math.round(p.scrollHeight / ligne))
      setMesure((m) => (m.ligne === ligne && m.lignes === lignes && m.total === total ? m : { ligne, lignes, total }))
    }
    mesurer()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(mesurer)
    ro.observe(fenetre.parentElement ?? fenetre)
    ro.observe(p)
    return () => ro.disconnect()
  }, [texte])

  const { ligne, lignes, total } = mesure
  // On avance de toutes les lignes visibles moins une.
  const pas = Math.max(1, lignes - 1)
  const pages = lignes > 0 && total > lignes ? 1 + Math.ceil((total - lignes) / pas) : 1
  const derniere = pages - 1
  const lignesDecalees = page >= derniere ? Math.max(0, total - lignes) : page * pas
  const decalage = Math.round(lignesDecalees * ligne)

  const suivante = useCallback(() => {
    setAuto(false)
    setPage((p) => (p + 1) % pages)
  }, [pages])

  useEffect(() => {
    if (!auto || tenue || pages <= 1 || mouvementReduit()) return
    const mots = Math.round((texte.split(/\s+/).length * Math.min(lignes, total)) / Math.max(1, total))
    const id = window.setTimeout(() => {
      if (page >= derniere) {
        // Fin de la lecture : retour au début, puis plus rien ne bouge.
        setPage(0)
        setAuto(false)
      } else {
        setPage(page + 1)
      }
    }, dureeDePage(mots))
    return () => window.clearTimeout(id)
  }, [auto, tenue, page, pages, derniere, texte, lignes, total])

  return {
    decalage,
    page: Math.min(page, derniere),
    pages,
    hauteur: ligne > 0 && lignes > 0 ? Math.round(lignes * ligne) : null,
    suivante,
    fenetreRef,
    texteRef,
    setTenue,
  }
}
