import type { Game } from '../data/games'

/**
 * Jaquettes dessinées en SVG plutôt qu'en bitmap : ça reste net à toutes les
 * tailles, ça ne coûte pas une requête, et surtout on peut piloter la palette
 * de chaque jeu depuis `games.ts`.
 */
export function CoverArt({ game }: { game: Game }) {
  const { palette: p, art } = game
  const uid = game.id.replace(/[^A-Za-z0-9]/g, '')

  return (
    <svg className="cover-art" viewBox="0 0 260 292" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`sky-${uid}`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor={p.glow} />
          <stop offset="42%" stopColor={p.base} />
          <stop offset="100%" stopColor={p.ink} />
        </linearGradient>
        <radialGradient id={`sun-${uid}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="55%" stopColor={p.accent} stopOpacity="0.55" />
          <stop offset="100%" stopColor={p.accent} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`fade-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.ink} stopOpacity="0" />
          <stop offset="100%" stopColor={p.ink} stopOpacity="0.85" />
        </linearGradient>
      </defs>

      <rect width="260" height="292" fill={`url(#sky-${uid})`} />
      <circle cx="188" cy="86" r="78" fill={`url(#sun-${uid})`} />

      {/* Horizon + grille en fuite : la signature visuelle des jeux de course 32 bits. */}
      <g opacity="0.5" stroke={p.glow} strokeWidth="1" fill="none">
        {Array.from({ length: 11 }, (_, i) => {
          const x = -260 + i * 78
          return <line key={`v${i}`} x1={130} y1={168} x2={x} y2={292} />
        })}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const y = 168 + Math.pow(i / 7, 2.1) * 124
          return <line key={`h${i}`} x1={-40} y1={y} x2={300} y2={y} opacity={0.3 + i * 0.09} />
        })}
      </g>
      <line x1="0" y1="168" x2="260" y2="168" stroke={p.accent} strokeWidth="1.5" opacity="0.9" />

      {art === 'belote' && (
        <g transform="translate(130 116)">
          {/* Une main de cartes en éventail, façon logo de boîte. */}
          {[-26, -13, 0, 13, 26].map((deg, i) => (
            <g key={i} transform={`rotate(${deg}) translate(0 -10)`}>
              <rect
                x={-25}
                y={-74}
                width={50}
                height={72}
                rx="5"
                fill="#f7fbff"
                stroke={p.ink}
                strokeWidth="2.5"
                opacity={0.97}
              />
              <text
                x="0"
                y="-32"
                textAnchor="middle"
                fontFamily="Georgia, serif"
                fontSize="30"
                fontWeight="700"
                fill={i === 2 ? '#c62828' : p.ink}
              >
                {['♠', '♦', '♥', '♣', '♠'][i]}
              </text>
            </g>
          ))}
        </g>
      )}

      {art === 'grid' && (
        <g transform="translate(130 104)" opacity="0.9">
          <rect x="-46" y="-46" width="92" height="92" fill="none" stroke={p.accent} strokeWidth="3" />
          <rect x="-22" y="-22" width="44" height="44" fill={p.accent} opacity="0.6" />
        </g>
      )}

      {art === 'orb' && (
        <g transform="translate(130 104)">
          <circle r="52" fill={p.accent} opacity="0.5" />
          <circle r="52" fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.7" />
          <ellipse cx="-14" cy="-20" rx="20" ry="12" fill="#ffffff" opacity="0.55" transform="rotate(-24)" />
        </g>
      )}

      {art === 'bolt' && (
        <path
          d="M148 40 L92 152 L128 152 L104 244 L176 122 L138 122 Z"
          fill={p.accent}
          stroke="#ffffff"
          strokeWidth="2.5"
          opacity="0.92"
        />
      )}

      {art === 'none' && (
        <g transform="translate(130 116)" opacity="0.5">
          <circle r="54" fill="none" stroke={p.glow} strokeWidth="2" strokeDasharray="7 9" />
          <circle r="15" fill="none" stroke={p.glow} strokeWidth="2" />
          <text
            x="0"
            y="92"
            textAnchor="middle"
            fontFamily="'Share Tech Mono', monospace"
            fontSize="15"
            letterSpacing="3"
            fill={p.glow}
          >
            NO DISC
          </text>
        </g>
      )}

      <rect y="150" width="260" height="142" fill={`url(#fade-${uid})`} />
    </svg>
  )
}
