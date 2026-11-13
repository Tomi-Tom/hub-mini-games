import { useCallback, useState } from 'react'

/**
 * Les deux réglages d'affichage du hub, gardés d'une visite à l'autre.
 *
 * - `crt` : les lignes de balayage du décor, le bombé du tube et la légère
 *   aberration des titres. Coupé, l'écran est net de bord à bord.
 * - `balayage` : les mêmes lignes sur le rack lui-même (coupé par défaut).
 * - `intro` : l'écran d'attente et le démarrage de console à la première
 *   visite. Coupé, on arrive directement sur le rack. Le retour d'un jeu les
 *   saute de toute façon.
 *
 * Une clé à part de `tombp.volume` : le son est partagé avec les jeux, ces
 * réglages-là n'appartiennent qu'au hub.
 */
export interface Options {
  crt: boolean
  /**
   * Les lignes de balayage **par-dessus le rack**. Coupées par défaut : c'est
   * un calque de la taille de la scène à recomposer à chaque image, et sur une
   * machine modeste il coûte des images par seconde. Les lignes du décor, elles,
   * sont gratuites et suivent `crt`.
   */
  balayage: boolean
  intro: boolean
}

export const CLE_OPTIONS = 'tombp.hub.options'
const DEFAUT: Options = { crt: true, balayage: false, intro: true }

export function lireOptions(): Options {
  try {
    const brut = localStorage.getItem(CLE_OPTIONS)
    if (!brut) return DEFAUT
    const o = JSON.parse(brut) as Partial<Options>
    return { crt: o.crt !== false, balayage: o.balayage === true, intro: o.intro !== false }
  } catch {
    return DEFAUT
  }
}

export function useOptions() {
  const [options, setOptions] = useState<Options>(lireOptions)
  const changer = useCallback((cle: keyof Options) => {
    setOptions((o) => {
      const suivant = { ...o, [cle]: !o[cle] }
      try {
        localStorage.setItem(CLE_OPTIONS, JSON.stringify(suivant))
      } catch {
        /* le réglage vaut pour la visite, c'est déjà ça */
      }
      return suivant
    })
  }, [])
  return { options, changer }
}
