import { useEffect, useState } from 'react'

/**
 * Le démarrage de console, à la première visite seulement (et jamais si
 * l'option est coupée). Moins de deux secondes, sautable à tout moment.
 *
 * 1. Quatre facettes arrivent de quatre côtés et forment le losange, comme un
 *    logo en polygones qui s'assemble — par `transform` seulement.
 * 2. Le nom s'écrit lettre par lettre, la mention légale suit.
 * 3. La ligne de la carte mémoire, puis l'éclair blanc et le rack.
 */
const NOM = 'TOMBP'

export function BootSequence({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState(0)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    const timers = [
      window.setTimeout(() => setPhase(1), 80),
      window.setTimeout(() => setPhase(2), 620),
      window.setTimeout(() => setPhase(3), 1120),
      window.setTimeout(() => setPhase(4), 1500),
      window.setTimeout(() => setLeaving(true), 1700),
      window.setTimeout(onDone, 1960),
    ]
    return () => timers.forEach(window.clearTimeout)
  }, [onDone])

  return (
    <div className={`boot ${leaving ? 'is-leaving' : ''}`} data-phase={phase}>
      <div className="boot-inner">
        <div className="boot-mark" aria-hidden="true">
          <svg viewBox="0 0 200 200">
            {/* Quatre facettes à plat, deux teintes chacune : la lumière vient
                d'en haut à gauche, comme sur les jaquettes. */}
            <polygon className="facette f1" points="100,14 100,100 14,100" fill="#bff4ff" />
            <polygon className="facette f2" points="100,14 186,100 100,100" fill="#3fb8ff" />
            <polygon className="facette f3" points="14,100 100,100 100,186" fill="#2b8fd6" />
            <polygon className="facette f4" points="100,100 186,100 100,186" fill="#0a5b9c" />
            <polygon className="facette-coeur" points="100,58 142,100 100,142 58,100" fill="#061826" />
            <polygon className="facette-coeur" points="100,76 124,100 100,124 76,100" fill="#7fe9c8" />
          </svg>
        </div>

        <h1 className="boot-title">
          <span className="boot-nom">
            {NOM.split('').map((l, i) => (
              <span key={i} style={{ ['--i' as string]: i }}>
                {l}
              </span>
            ))}
          </span>
          <em>I N T E R A C T I V E</em>
        </h1>

        <p className="boot-legal">Licencié par Tom Bariteau-Peter · Région PAL · 50 Hz</p>
        <p className="boot-carte">
          CARTE MÉMOIRE · <b>EMPLACEMENT 1</b> · LECTURE OK
        </p>
      </div>

      <button
        type="button"
        className="boot-skip"
        onClick={() => {
          setLeaving(true)
          window.setTimeout(onDone, 220)
        }}
      >
        PASSER ▸
      </button>

      <div className="boot-flash" />
      <div className="bg-scanlines" aria-hidden="true" />
    </div>
  )
}
