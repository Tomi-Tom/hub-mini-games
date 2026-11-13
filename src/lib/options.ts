import { useCallback, useState } from 'react'

/**
 * Les deux réglages d'affichage du hub, gardés d'une visite à l'autre.
 *
 * - `crt` : les lignes de balayage sur le rack, le bombé du tube et la légère
 *   aberration des titres. Coupé, l'écran est net de bord à bord.
 * - `intro` : l'écran d'attente et le démarrage de console à la première
 *   visite. Coupé, on arrive directement sur le rack. Le retour d'un jeu les
 *   saute de toute façon.
 *
 * Une clé à part de `tombp.volume` : le son est partagé avec les jeux, ces
 * réglages-là n'appartiennent qu'au hub.
 */
export interface Options {
  crt: boolean
  intro: boolean
}

export const CLE_OPTIONS = 'tombp.hub.options'
const DEFAUT: Options = { crt: true, intro: true }

export function lireOptions(): Options {
  try {
    const brut = localStorage.getItem(CLE_OPTIONS)
    if (!brut) return DEFAUT
    const o = JSON.parse(brut) as Partial<Options>
    return { crt: o.crt !== false, intro: o.intro !== false }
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
