import { useMemo } from 'react'

/**
 * Le décor : ciel aqua, soleil bas, sol quadrillé qui défile vers l'horizon,
 * bulles de savon. Tout est en CSS — pas une seule image à télécharger.
 */
export function Background() {
  // Positions figées au montage : des bulles qui se replacent à chaque rendu,
  // c'est le meilleur moyen de donner le mal de mer.
  const bubbles = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        left: (i * 37 + ((i * i * 13) % 47)) % 100,
        size: 14 + ((i * 29) % 62),
        delay: -((i * 3.7) % 26),
        duration: 20 + ((i * 11) % 18),
        drift: ((i % 5) - 2) * 26,
      })),
    [],
  )

  return (
    <div className="bg" aria-hidden="true">
      <div className="bg-sky" />
      <div className="bg-sun" />
      <div className="bg-clouds" />
      <div className="bg-hills" />
      <div className="bg-horizon" />
      <div className="bg-floor">
        <div className="bg-floor-grid" />
      </div>
      <div className="bg-bubbles">
        {bubbles.map((b, i) => (
          <span
            key={i}
            className="bubble"
            style={{
              left: `${b.left}%`,
              width: `${b.size}px`,
              height: `${b.size}px`,
              animationDelay: `${b.delay}s`,
              animationDuration: `${b.duration}s`,
              ['--drift' as string]: `${b.drift}px`,
            }}
          />
        ))}
      </div>
      <div className="bg-flare" />
      <div className="bg-scanlines" />
      <div className="bg-vignette" />
      <div className="bg-grain" />
    </div>
  )
}
