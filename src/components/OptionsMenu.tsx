import { useEffect, useRef } from 'react'
import type { Options } from '../lib/options'
import { sfxCurseur, sfxFerme, sfxOption } from '../lib/audio'

/**
 * Le menu d'options, façon écran de réglages de console : deux lignes, une
 * valeur à droite qui bascule, le curseur ▶ sur la ligne choisie. Il s'ouvre
 * depuis le pied de page et se ferme à Échap ou en cliquant ailleurs.
 */
export function OptionsMenu({
  options,
  changer,
  onClose,
}: {
  options: Options
  changer: (cle: keyof Options) => void
  onClose: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('button')?.focus()
    const surTouche = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        sfxFerme()
        onClose()
        document.querySelector<HTMLElement>('.options-open')?.focus()
        return
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        e.stopPropagation()
        const boutons = [...(ref.current?.querySelectorAll<HTMLElement>('button') ?? [])]
        const i = boutons.indexOf(document.activeElement as HTMLElement)
        const j = (i + (e.key === 'ArrowDown' ? 1 : -1) + boutons.length) % boutons.length
        boutons[j]?.focus()
        sfxCurseur()
      }
    }
    const surClic = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node) && !(e.target as HTMLElement).closest('.options-open')) onClose()
    }
    window.addEventListener('keydown', surTouche, true)
    window.addEventListener('pointerdown', surClic)
    return () => {
      window.removeEventListener('keydown', surTouche, true)
      window.removeEventListener('pointerdown', surClic)
    }
  }, [onClose])

  const ligne = (cle: keyof Options, libelle: string, aide: string) => (
    <button
      type="button"
      role="menuitemcheckbox"
      aria-checked={options[cle]}
      className="options-ligne"
      onClick={() => {
        changer(cle)
        sfxOption(!options[cle])
      }}
    >
      <span className="options-curseur" aria-hidden="true">
        ▶
      </span>
      <span className="options-libelle">
        {libelle}
        <small>{aide}</small>
      </span>
      <span className={`options-valeur ${options[cle] ? 'on' : ''}`}>{options[cle] ? 'OUI' : 'NON'}</span>
    </button>
  )

  return (
    <div className="options-menu" role="menu" aria-label="Options d'affichage" ref={ref}>
      <p className="options-titre" aria-hidden="true">
        OPTIONS
      </p>
      {ligne('crt', 'ÉCRAN CATHODIQUE', 'lignes du décor, bombé du tube')}
      {ligne('balayage', 'LIGNES SUR LE RACK', 'plus rétro, plus gourmand')}
      {ligne('intro', 'DÉMARRAGE DE CONSOLE', 'à la première visite')}
    </div>
  )
}
