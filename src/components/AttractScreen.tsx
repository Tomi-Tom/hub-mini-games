import { useEffect, useState } from 'react'
import { sfxCoin } from '../lib/audio'

/**
 * L'écran d'attente, façon borne d'arcade laissée allumée. Il sert surtout à
 * récupérer le tout premier clic : les navigateurs refusent de démarrer le son
 * tant que personne n'a touché la page.
 */
export function AttractScreen({ onStart }: { onStart: () => void }) {
  const [leaving, setLeaving] = useState(false)

  const start = () => {
    if (leaving) return
    sfxCoin()
    setLeaving(true)
    window.setTimeout(onStart, 260)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab') return
      e.preventDefault()
      start()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className={`attract ${leaving ? 'is-leaving' : ''}`}>
      <button type="button" className="attract-hit" onClick={start} aria-label="Entrer dans le hub">
        <div className="attract-inner">
          <p className="attract-over">TOMBP INTERACTIVE PRÉSENTE</p>

          <h1 className="attract-title" data-text="MINI JEUX">
            MINI JEUX
          </h1>

          <p className="attract-sub">SÉLECTEUR DE DISQUE · VERSION 1.0</p>

          <p className="attract-cta">APPUYEZ SUR START</p>

          <p className="attract-note">le son se met en route avec vous</p>
        </div>

        {/* « JETON » plutôt que « crédit » : la police à pixels est dessinée sur
            une grille de 8, où un É majuscule accentué ne tient pas. */}
        <div className="attract-credit">
          <span className="attract-coin" aria-hidden="true" />
          JETON 01
        </div>

        <div className="attract-copy">© 2026 TOM BARITEAU-PETER</div>
      </button>
    </div>
  )
}
