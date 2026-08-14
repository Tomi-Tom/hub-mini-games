import { useMemo } from 'react'

/**
 * Le décor : ciel aqua, soleil bas, rayons, sol quadrillé qui file vers
 * l'horizon, bulles de savon, et par-dessus tout ça la couche cathodique
 * (scanlines, balayage, grain, coins bombés). Rien qu'du CSS, pas une image.
 */
export function Background() {
  // Positions figées au montage : des bulles qui se replacent à chaque rendu,
  // c'est le meilleur moyen de donner le mal de mer.
  const bubbles = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        left: (i * 37 + ((i * i * 13) % 47)) % 100,
        size: 10 + ((i * 29) % 46),
        delay: -((i * 3.1) % 28),
        duration: 20 + ((i * 11) % 22),
        drift: ((i % 5) - 2) * 30,
        tint: i % 3,
      })),
    [],
  )

  const rays = useMemo(() => [-26, -14, -6, 4, 13, 24], [])

  return (
    <div className="bg" aria-hidden="true">
      <div className="bg-sky" />
      <div className="bg-sun" />

      <div className="bg-rays">
        {rays.map((deg, i) => (
          <span
            key={i}
            className="ray"
            style={{ ['--deg' as string]: `${deg}deg`, animationDelay: `${i * -2.4}s` }}
          />
        ))}
      </div>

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
            className={`bubble tint-${b.tint}`}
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

      {/* La couche cathodique, dans l'ordre : d'abord le tramage et la trame de
          pixels qui appartiennent à l'image, puis le verre du tube par-dessus. */}
      <div className="bg-dither" />
      <div className="bg-pixels" />
      <div className="bg-scanlines" />
      <div className="bg-roll" />
      <div className="bg-vignette" />
      <div className="bg-grain" />
      <div className="bg-tube" />
    </div>
  )
}
