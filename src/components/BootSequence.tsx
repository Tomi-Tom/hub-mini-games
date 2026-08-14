import { useEffect, useState } from 'react'

/**
 * L'écran de démarrage. Trois temps : le logo qui se forme, la mention légale
 * qui s'écrit, le flash de sortie. Skippable à la moindre touche — parce que
 * personne n'a jamais regardé un boot de console deux fois.
 */
export function BootSequence({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState(0)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    // Court exprès : un logo de démarrage, ça se regarde une fois. Le tout
    // tient en moins de deux secondes, et reste skippable.
    const timers = [
      window.setTimeout(() => setPhase(1), 120),
      window.setTimeout(() => setPhase(2), 640),
      window.setTimeout(() => setPhase(3), 1080),
      window.setTimeout(() => setLeaving(true), 1320),
      window.setTimeout(onDone, 1640),
    ]
    return () => timers.forEach(window.clearTimeout)
  }, [onDone])

  return (
    <div className={`boot ${leaving ? 'is-leaving' : ''}`} data-phase={phase}>
      <div className="boot-inner">
        <div className="boot-mark">
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <defs>
              <linearGradient id="bootgrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#bff4ff" />
                <stop offset="50%" stopColor="#3fb8ff" />
                <stop offset="100%" stopColor="#0a5b9c" />
              </linearGradient>
            </defs>
            {/* Un losange en fil de fer qui se referme : le clin d'œil au diamant. */}
            <g fill="none" stroke="url(#bootgrad)" strokeWidth="2.5" strokeLinejoin="round">
              <path className="bp bp1" d="M100 18 L182 100 L100 182 L18 100 Z" />
              <path className="bp bp2" d="M100 52 L148 100 L100 148 L52 100 Z" />
              <path className="bp bp3" d="M18 100 L182 100 M100 18 L100 182" />
            </g>
          </svg>
        </div>

        <h1 className="boot-title">
          <span>T O M B P</span>
          <em>I N T E R A C T I V E</em>
        </h1>

        <p className="boot-legal">Licencié par Tom Bariteau-Peter · Région PAL · 50 Hz</p>
      </div>

      <button
        type="button"
        className="boot-skip"
        onClick={() => {
          setLeaving(true)
          window.setTimeout(onDone, 260)
        }}
      >
        PASSER ▸
      </button>

      <div className="boot-flash" />
      <div className="bg-scanlines" aria-hidden="true" />
    </div>
  )
}
