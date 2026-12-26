import { useSyncExternalStore } from 'react'

/**
 * Est-on sur un téléphone ?
 *
 * Un doigt **et** un écran étroit, dans un sens ou dans l'autre. Les deux
 * comptent : une fenêtre de PC rétrécie garde sa souris et son rack, une
 * tablette a la place d'afficher la plaque entière.
 */
export const REQUETE_TELEPHONE =
  '(pointer: coarse) and (max-width: 760px), (pointer: coarse) and (max-height: 500px)'

export function estTelephone(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.(REQUETE_TELEPHONE).matches === true
}

function abonner(prevenir: () => void): () => void {
  const mq = window.matchMedia?.(REQUETE_TELEPHONE)
  mq?.addEventListener('change', prevenir)
  return () => mq?.removeEventListener('change', prevenir)
}

export function useTelephone(): boolean {
  return useSyncExternalStore(abonner, estTelephone, () => false)
}
