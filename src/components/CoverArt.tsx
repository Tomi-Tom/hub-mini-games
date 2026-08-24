import type { Game } from '../data/games'

/**
 * L'illustration de l'étiquette collée sur la cartouche. Dessinée en SVG plutôt
 * qu'en bitmap : ça reste net à toutes les tailles, ça ne coûte pas une requête,
 * et la palette de chaque jeu se pilote depuis games.ts.
 */
export function CoverArt({ game }: { game: Game }) {
  const { palette: p, art } = game
  const uid = game.id.replace(/[^A-Za-z0-9]/g, '')

  return (
    <svg className="cover-art" viewBox="0 0 214 216" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`sky-${uid}`} x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0%" stopColor={p.glow} />
          <stop offset="46%" stopColor={p.base} />
          <stop offset="100%" stopColor={p.ink} />
        </linearGradient>
        <radialGradient id={`sun-${uid}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="52%" stopColor={p.accent} stopOpacity="0.5" />
          <stop offset="100%" stopColor={p.accent} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`fade-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.ink} stopOpacity="0" />
          <stop offset="100%" stopColor={p.ink} stopOpacity="0.7" />
        </linearGradient>
      </defs>

      <rect width="214" height="216" fill={`url(#sky-${uid})`} />
      <circle cx="152" cy="66" r="66" fill={`url(#sun-${uid})`} />

      {/* Horizon et grille en fuite : la signature des jeux de course 32 bits. */}
      <g opacity="0.55" stroke={p.glow} strokeWidth="1" fill="none">
        {Array.from({ length: 11 }, (_, i) => {
          const x = -214 + i * 64
          return <line key={`v${i}`} x1={107} y1={126} x2={x} y2={216} />
        })}
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const y = 126 + Math.pow(i / 6, 2.1) * 90
          return <line key={`h${i}`} x1={-30} y1={y} x2={244} y2={y} opacity={0.3 + i * 0.1} />
        })}
      </g>
      <line x1="0" y1="126" x2="214" y2="126" stroke={p.accent} strokeWidth="1.5" opacity="0.9" />

      {art === 'belote' && (
        <g transform="translate(107 92)">
          {/* Une main de cartes en éventail, façon logo sur la boîte. */}
          {[-26, -13, 0, 13, 26].map((deg, i) => (
            <g key={i} transform={`rotate(${deg}) translate(0 -6)`}>
              <rect
                x={-22}
                y={-64}
                width={44}
                height={64}
                rx="4"
                fill="#f7fbff"
                stroke={p.ink}
                strokeWidth="2.5"
                opacity={0.97}
              />
              <text
                x="0"
                y="-28"
                textAnchor="middle"
                fontFamily="Georgia, serif"
                fontSize="27"
                fontWeight="700"
                fill={i === 2 ? '#c62828' : p.ink}
              >
                {['♠', '♦', '♥', '♣', '♠'][i]}
              </text>
            </g>
          ))}
        </g>
      )}

      {art === 'gear' && (
        <g transform="translate(107 82)">
          {/* Un engrenage vu de face, avec un réticule dans le moyeu. */}
          {Array.from({ length: 12 }, (_, i) => (
            <rect
              key={i}
              x={-7}
              y={-57}
              width={14}
              height={17}
              rx="2"
              fill={p.accent}
              stroke={p.ink}
              strokeWidth="1.5"
              transform={`rotate(${i * 30})`}
            />
          ))}
          <circle r="42" fill="none" stroke={p.accent} strokeWidth="11" />
          <circle r="42" fill="none" stroke={p.ink} strokeWidth="1.5" opacity="0.5" />
          <circle r="29" fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.5" />
          <circle r="13" fill={p.ink} stroke={p.accent} strokeWidth="4" />
          <path
            d="M0 -24 V-10 M0 10 V24 M-24 0 H-10 M10 0 H24"
            stroke="#ffffff"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.85"
          />
        </g>
      )}

      {art === 'dice' && (
        <g transform="translate(107 84)">
          {/* Un dé en trois-quarts, entouré des quatre camps du plateau. */}
          {[
            [-62, -34, '#e23b3b'],
            [62, -34, '#3b7fe2'],
            [-62, 40, '#2fbf62'],
            [62, 40, '#f0c132'],
          ].map(([cx, cy, fill], i) => (
            <g key={i} transform={`translate(${cx} ${cy})`}>
              <ellipse cx="0" cy="15" rx="12" ry="4" fill={p.ink} opacity="0.45" />
              <circle r="13" fill={fill as string} stroke={p.ink} strokeWidth="2" />
              <circle cx="-4" cy="-5" r="4" fill="#ffffff" opacity="0.55" />
            </g>
          ))}

          {/* Face du dessus, en losange, puis les deux faces vues de côté. */}
          <path d="M0 -46 L42 -22 L0 2 L-42 -22 Z" fill="#fbf6ea" stroke={p.ink} strokeWidth="2.5" />
          <path d="M-42 -22 L0 2 L0 46 L-42 22 Z" fill="#ddd0b6" stroke={p.ink} strokeWidth="2.5" />
          <path d="M42 -22 L0 2 L0 46 L42 22 Z" fill="#c2b393" stroke={p.ink} strokeWidth="2.5" />

          {/* Cinq points sur la face du dessus, projetés dans le losange. */}
          {[
            [0, -22],
            [-20, -22],
            [20, -22],
            [-10, -33],
            [10, -11],
          ].map(([cx, cy], i) => (
            <ellipse key={i} cx={cx} cy={cy} rx="4.6" ry="2.7" fill={p.ink} />
          ))}
          {[
            [-21, 6],
            [-21, 24],
          ].map(([cx, cy], i) => (
            <ellipse key={`l${i}`} cx={cx} cy={cy} rx="3.4" ry="4.4" fill={p.ink} opacity="0.6" />
          ))}
        </g>
      )}

      {art === 'code' && (
        <g transform="translate(107 78)">
          {/* Une ligne de code masquée, et sous elle deux tentatives marquées :
              plein pour bien placé, creux pour la bonne couleur mal placée. */}
          {[0, 1, 2, 3].map((i) => (
            <g key={`s${i}`} transform={`translate(${(i - 1.5) * 34} -34)`}>
              <circle r="14" fill={p.ink} stroke={p.accent} strokeWidth="2.5" />
              <text
                y="6"
                textAnchor="middle"
                fontFamily="'Share Tech Mono', monospace"
                fontSize="18"
                fill={p.accent}
              >
                ?
              </text>
            </g>
          ))}

          {[
            { y: 8, cols: ['#ff4d8d', '#8fa6ff', '#4de0c0', '#ffd54a'], marks: [2, 1] },
            { y: 46, cols: ['#8fa6ff', '#ff4d8d', '#ffd54a', '#4de0c0'], marks: [1, 3] },
          ].map((row, r) => (
            <g key={`r${r}`} transform={`translate(0 ${row.y})`}>
              {row.cols.map((c, i) => (
                <circle key={i} cx={(i - 1.5) * 30 - 22} r="11" fill={c} stroke={p.ink} strokeWidth="2" />
              ))}
              {/* Les marques de droite : pleines puis creuses. */}
              {[0, 1, 2, 3].map((i) => (
                <circle
                  key={`m${i}`}
                  cx={72 + (i % 2) * 13}
                  cy={(i < 2 ? -6 : 7)}
                  r="4.6"
                  fill={i < (row.marks[0] ?? 0) ? '#ffffff' : 'none'}
                  stroke="#ffffff"
                  strokeWidth="1.6"
                  opacity={i < (row.marks[0] ?? 0) + (row.marks[1] ?? 0) ? 0.95 : 0.25}
                />
              ))}
            </g>
          ))}
        </g>
      )}

      {art === 'yams' && (
        <g transform="translate(107 80)">
          {/* Un coin de feuille de score, et cinq dés posés dessus. */}
          <g opacity="0.95">
            <rect x="-72" y="-52" width="80" height="104" rx="3" fill="#fdf6e6" stroke={p.ink} strokeWidth="2" />
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <line
                key={`l${i}`}
                x1={-64}
                y1={-34 + i * 14}
                x2={0}
                y2={-34 + i * 14}
                stroke={p.ink}
                strokeWidth="1"
                opacity="0.28"
              />
            ))}
            {/* La colonne de droite, celle des points déjà inscrits. */}
            <line x1={-22} y1={-48} x2={-22} y2={48} stroke={p.accent} strokeWidth="1.5" opacity="0.6" />
            {[18, 25, 30].map((value, i) => (
              <text
                key={`v${i}`}
                x={-11}
                y={-30 + i * 14}
                textAnchor="middle"
                fontFamily="'Share Tech Mono', monospace"
                fontSize="10"
                fill={p.accent}
              >
                {value}
              </text>
            ))}
          </g>

          {/* Les dés, en quinconce, un cinq bien lisible au premier plan. */}
          {[
            [24, -30, 12, [[0, 0]]],
            [56, -14, 12, [[-4, -4], [4, 4]]],
            [30, 4, 13, [[-4, -4], [0, 0], [4, 4]]],
            [62, 22, 12, [[-4, -4], [4, -4], [-4, 4], [4, 4]]],
            [26, 40, 14, [[-5, -5], [5, -5], [0, 0], [-5, 5], [5, 5]]],
          ].map(([cx, cy, size, pips], i) => (
            <g key={`d${i}`} transform={`translate(${cx} ${cy}) rotate(${(i - 2) * 9})`}>
              <rect
                x={-(size as number)}
                y={-(size as number)}
                width={(size as number) * 2}
                height={(size as number) * 2}
                rx="4"
                fill="#fffaf0"
                stroke={p.ink}
                strokeWidth="2"
              />
              {(pips as number[][]).map(([px, py], j) => (
                <circle key={j} cx={px * ((size as number) / 12)} cy={py * ((size as number) / 12)} r="2.6" fill={p.ink} />
              ))}
            </g>
          ))}
        </g>
      )}

      {art === 'motus' && (
        <g transform="translate(107 78)">
          {/* Une grille en cours de résolution, avec les deux marques du jeu :
              la case pleine pour la lettre bien placée, le cercle pour celle
              qui est ailleurs. On lit le jeu sans savoir y jouer. */}
          {[
            { y: -46, marks: ['none', 'moved', 'none', 'none', 'right'] },
            { y: -14, marks: ['right', 'none', 'moved', 'none', 'right'] },
            { y: 18, marks: ['right', 'right', 'none', 'moved', 'right'] },
            { y: 50, marks: ['wait', 'wait', 'wait', 'wait', 'wait'] },
          ].map((row, r) => (
            <g key={`mr${r}`}>
              {row.marks.map((mark, c) => {
                const x = -62 + c * 26;
                return (
                  <g key={`mc${c}`}>
                    <rect
                      x={x}
                      y={row.y}
                      width="22"
                      height="26"
                      rx="3"
                      // Les deux marques du jeu portent leurs vraies couleurs :
                      // la case pleine est rouge, le cercle est jaune. Les
                      // confondre sur la jaquette serait mentir sur la règle.
                      fill={mark === 'right' ? (p.shell ?? '#c22b2b') : '#ffffff'}
                      opacity={mark === 'right' ? 1 : mark === 'wait' ? 0.14 : 0.24}
                      stroke={p.ink}
                      strokeWidth="1.5"
                    />
                    {mark === 'moved' && (
                      <circle
                        cx={x + 11}
                        cy={row.y + 13}
                        r="8"
                        fill="none"
                        stroke={p.accent}
                        strokeWidth="3"
                      />
                    )}
                  </g>
                );
              })}
            </g>
          ))}
        </g>
      )}

      {art === 'puzzle' && (
        <g transform="translate(107 80)">
          {/* Quatre pièces, dont trois assemblées et une qui arrive : c'est le
              geste du jeu, pas son objet. */}
          {[
            { x: -46, y: -34, tab: { r: 1, b: 1 }, fill: p.accent },
            { x: 0, y: -34, tab: { l: -1, b: -1 }, fill: p.glow },
            { x: -46, y: 12, tab: { t: -1, r: -1 }, fill: p.glow },
          ].map((cell, i) => (
            <g key={`pz${i}`} transform={`translate(${cell.x} ${cell.y})`}>
              <rect width="44" height="44" rx="3" fill={cell.fill} stroke={p.ink} strokeWidth="2" opacity="0.95" />
              {cell.tab.r !== undefined && (
                <circle cx="44" cy="22" r="8" fill={cell.tab.r > 0 ? cell.fill : p.base} stroke={p.ink} strokeWidth="2" />
              )}
              {cell.tab.b !== undefined && (
                <circle cx="22" cy="44" r="8" fill={cell.tab.b > 0 ? cell.fill : p.base} stroke={p.ink} strokeWidth="2" />
              )}
            </g>
          ))}
          {/* La pièce qui n'est pas encore posée, de travers, avec son ombre. */}
          <g transform="translate(16 20) rotate(14)">
            <rect y="4" width="44" height="44" rx="3" fill={p.ink} opacity="0.35" />
            <rect width="44" height="44" rx="3" fill={p.accent} stroke={p.ink} strokeWidth="2" />
            <circle cx="0" cy="22" r="8" fill={p.base} stroke={p.ink} strokeWidth="2" />
            <circle cx="22" cy="0" r="8" fill={p.accent} stroke={p.ink} strokeWidth="2" />
          </g>
        </g>
      )}

      {art === 'grid' && (
        <g transform="translate(107 78)" opacity="0.9">
          <rect x="-40" y="-40" width="80" height="80" fill="none" stroke={p.accent} strokeWidth="3" />
          <rect x="-19" y="-19" width="38" height="38" fill={p.accent} opacity="0.6" />
        </g>
      )}

      {art === 'orb' && (
        <g transform="translate(107 78)">
          <circle r="44" fill={p.accent} opacity="0.5" />
          <circle r="44" fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.7" />
          <ellipse cx="-12" cy="-17" rx="17" ry="10" fill="#ffffff" opacity="0.55" transform="rotate(-24)" />
        </g>
      )}

      {art === 'bolt' && (
        <path
          d="M124 26 L74 116 L104 116 L84 190 L146 92 L114 92 Z"
          fill={p.accent}
          stroke="#ffffff"
          strokeWidth="2.5"
          opacity="0.92"
        />
      )}

      {art === 'bataille' && (
        <g transform="translate(107 88)">
          {/* Le jeu n'est pas « des cartes », c'est l'instant où deux mains
              plongent sur la même pile. On dessine donc ce moment-là : deux
              bras qui entrent par les coins hauts et se rejoignent en V sur un
              petit tas blanc, avec l'éclat de la frappe au point de contact.
              Le V inversé est une silhouette qu'on lit avant de comprendre —
              c'est ce qui tient en vignette, là où une main de cartes en
              éventail se réduit à une bouillie de rectangles. */}

          {/* L'impact, derrière tout le reste : des dards dorés qui débordent
              autour des mains. Il donne la seconde de lecture (« ça claque »)
              une fois la silhouette perçue. */}
          <g transform="translate(0 10)">
            {Array.from({ length: 12 }, (_, i) => {
              const long = i % 2 === 0
              return (
                <path
                  key={`sp${i}`}
                  d={`M0 ${long ? -84 : -54} L8 -16 L-8 -16 Z`}
                  fill={p.accent}
                  opacity={long ? 0.7 : 0.34}
                  transform={`rotate(${i * 30})`}
                />
              )
            })}
            <circle r="26" fill={p.accent} opacity="0.35" />
            <circle r="52" fill="none" stroke={p.accent} strokeWidth="2.5" opacity="0.4" />
            <circle r="74" fill="none" stroke={p.accent} strokeWidth="1.5" opacity="0.18" />
          </g>

          {/* La pile : trois cartes en désordre, la dernière posée face en l'air.
              Elle est la cible, pas le sujet — d'où un seul pique, gros, en bas
              de la carte du dessus : c'est le minimum qui empêche de lire le
              tas comme un bout de papier, et ça survit à la réduction. */}
          <g transform="translate(0 28)">
            <ellipse cy="38" rx="38" ry="7" fill={p.ink} opacity="0.5" />
            {[
              { rot: -22, dx: -13, dy: 4, fill: '#aab9de' },
              { rot: 15, dx: 12, dy: 2, fill: '#d3ddf3' },
            ].map((card, i) => (
              <rect
                key={`cd${i}`}
                x="-22"
                y="-28"
                width="44"
                height="58"
                rx="5"
                fill={card.fill}
                stroke={p.ink}
                strokeWidth="2.5"
                transform={`translate(${card.dx} ${card.dy}) rotate(${card.rot})`}
              />
            ))}
            <g transform="rotate(-4)">
              <rect
                x="-22"
                y="-28"
                width="44"
                height="58"
                rx="5"
                fill="#f8fbff"
                stroke={p.ink}
                strokeWidth="2.5"
              />
              <text
                y="26"
                textAnchor="middle"
                fontFamily="Georgia, serif"
                fontSize="30"
                fontWeight="700"
                fill={p.ink}
              >
                ♠
              </text>
            </g>
          </g>

          {/* Les deux mains. Deux couleurs franches plutôt qu'une paire de
              silhouettes noires : sur ce bleu nuit, deux masses sombres se
              confondraient entre elles et avec le fond. La rouge reprend la
              coque de la cartouche, la bleue claire son halo — on lit « deux
              joueurs » sans avoir à compter les doigts.
              Ordre de dessin = ordre d'arrivée : la rouge est encore en l'air
              à quelques pixels du tas, la claire touche déjà. Le premier qui
              tape remporte la pile ; ici il est en train de gagner. */}
          {[
            { x: 54, y: -48, rot: -44, sx: -0.94, sy: 0.94, fill: p.shell ?? '#c0202b' },
            { x: -45, y: -31, rot: -42, sx: 1, sy: 1, fill: p.glow },
          ].map((h, i) => (
            <g
              key={`hd${i}`}
              transform={`translate(${h.x} ${h.y}) scale(${h.sx} ${h.sy}) rotate(${h.rot})`}
              fill={h.fill}
              stroke={p.ink}
              strokeWidth="2.5"
              strokeLinejoin="round"
            >
              {/* L'avant-bras sort du cadre : le geste vient de l'extérieur. */}
              <rect x="-21" y="-130" width="42" height="134" rx="9" />
              {/* Le pouce, bien écarté : c'est lui qui fait lire « main » plutôt
                  que « moufle » quand les doigts fusionnent en vignette. */}
              <g transform="translate(-25 -2) rotate(45)">
                <rect x="-8" y="-6" width="16" height="36" rx="8" />
              </g>
              {/* Doigts écartés, dessinés avant la paume : le bord de la paume
                  les recoupe et fait la ligne des phalanges, ce qui évite un
                  contour découpé illisible en petit. */}
              {[
                [-21, 50, -14],
                [-7, 58, -5],
                [7, 56, 5],
                [21, 46, 14],
              ].map(([cx, tip, deg], j) => (
                <rect
                  key={`fg${j}`}
                  x={cx - 7}
                  y="6"
                  width="14"
                  height={tip - 6}
                  rx="7"
                  transform={`rotate(${deg} ${cx} 12)`}
                />
              ))}
              <rect x="-27" y="-16" width="54" height="38" rx="11" />
            </g>
          ))}
        </g>
      )}

      {art === 'runner' && (
        <g>
          {/* Une nuit, trois plans de décor qui s'assombrissent vers l'avant, une
              silhouette générique en pleine course et sa rafale qui part vers la
              droite. Rien d'emprunté à personne : la figure est un pantin de
              traits épais, dessiné ici, sans visage ni costume reconnaissable.
              Tout est taillé pour la vignette — de grosses masses sombres, une
              seule tache claire, et trois traits qui donnent la direction. */}

          {/* Quelques étoiles : elles disent « nuit » avant même qu'on lise le
              reste, et elles survivent à la réduction parce qu'elles sont peu
              nombreuses et bien espacées. */}
          {[
            [22, 24],
            [58, 46],
            [36, 74],
            [88, 18],
            [180, 100],
            [200, 40],
          ].map(([cx, cy], i) => (
            <circle key={`st${i}`} cx={cx} cy={cy} r={i % 2 ? 1.6 : 2.4} fill={p.glow} opacity="0.8" />
          ))}

          {/* Plan lointain : une crête basse, à peine détachée du ciel. Le
              liseré clair sur l'arête est ce qui sépare les plans une fois la
              jaquette réduite — sans lui, tout le bas fond en un seul aplat. */}
          <path
            d="M0 126 L26 112 L52 122 L84 104 L112 120 L142 108 L172 120 L200 110 L214 118 L214 216 L0 216 Z"
            fill={p.ink}
            opacity="0.42"
            stroke={p.glow}
            strokeWidth="1"
            strokeOpacity="0.22"
          />
          {/* Plan intermédiaire : des blocs plus francs, plus contrastés. */}
          <path
            d="M0 148 L34 138 L34 152 L70 130 L104 150 L132 136 L166 152 L196 134 L214 146 L214 216 L0 216 Z"
            fill={p.ink}
            opacity="0.82"
            stroke={p.glow}
            strokeWidth="1.2"
            strokeOpacity="0.35"
          />
          {/* Plan de course : le sol sur lequel court la silhouette, opaque, et
              qui sert de ligne de lecture au premier coup d'œil. */}
          <path d="M0 186 L214 186 L214 216 L0 216 Z" fill={p.ink} />
          <line x1="0" y1="186" x2="214" y2="186" stroke={p.accent} strokeWidth="2" opacity="0.75" />

          {/* La silhouette : pelvis à l'origine, pieds au sol, penchée en avant.
              Des traits à bouts ronds plutôt qu'un contour détaillé — c'est ce
              qui tient encore debout à 40 pixels de large. */}
          <g transform="translate(74 160)" stroke={p.accent} strokeLinecap="round" fill="none">
            {/* Jambe arrière décollée du sol, talon remonté, jambe avant posée :
                c'est cet écart-là qui fait lire une foulée plutôt qu'une fente. */}
            <path d="M-3 0 L-18 7 L-30 -3" strokeWidth="8" opacity="0.85" />
            <path d="M5 0 L20 12 L16 25" strokeWidth="9" />
            {/* Tronc incliné et bras arrière lancé en contre. */}
            <path d="M-4 2 L9 -21" strokeWidth="13" />
            <path d="M6 -19 L-11 -11" strokeWidth="7" opacity="0.85" />
            {/* Bras avant tendu, tenant une barre claire : l'arme est réduite à
                un segment, aucune forme identifiable. */}
            <path d="M9 -20 L28 -16" strokeWidth="7" />
            <circle cx="11" cy="-32" r="9" fill={p.accent} stroke="none" />
            <path d="M24 -17 L46 -13" stroke={p.glow} strokeWidth="5" />
          </g>

          {/* Le départ du coup, puis la rafale : trois traits qui s'effacent vers
              la droite. C'est le mouvement du jeu, résumé en trois traits. */}
          <circle cx="122" cy="146" r="7" fill="#ffffff" opacity="0.9" />
          <circle cx="122" cy="146" r="14" fill={p.accent} opacity="0.28" />
          {[
            [134, 22, 0.95],
            [164, 16, 0.6],
            [188, 11, 0.32],
          ].map(([x, len, o], i) => (
            <line
              key={`tr${i}`}
              x1={x as number}
              y1={146}
              x2={(x as number) + (len as number)}
              y2={146}
              stroke={p.accent}
              strokeWidth="4"
              strokeLinecap="round"
              opacity={o as number}
            />
          ))}
        </g>
      )}

      {art === 'none' && (
        <g transform="translate(107 88)" opacity="0.55">
          <circle r="44" fill="none" stroke={p.glow} strokeWidth="2" strokeDasharray="7 9" />
          <circle r="13" fill="none" stroke={p.glow} strokeWidth="2" />
          <text
            x="0"
            y="76"
            textAnchor="middle"
            fontFamily="'Share Tech Mono', monospace"
            fontSize="14"
            letterSpacing="3"
            fill={p.glow}
          >
            NO DATA
          </text>
        </g>
      )}

      {art === 'onde' && (
        <g>
          {/* Quatre voies qui descendent vers une ligne de frappe, et l'onde du
              synthétiseur qui les traverse : le jeu tient en ces deux choses, et
              c'est exactement ce qu'on voit à l'écran.

              Le dessin est taillé pour la vignette : quatre bandes larges, une
              seule ligne franche, trois pastilles. À trente pixels de haut il
              reste lisible parce qu'il n'y a rien de fin à perdre. */}

          {/* Les voies, en perspective légère : elles s'écartent vers le bas,
              comme la piste vue par le joueur. */}
          {[0, 1, 2, 3].map((v) => {
            const hautX = 62 + v * 30
            const basX = 18 + v * 60
            return (
              <path
                key={`voie${v}`}
                d={`M${hautX} 44 L${hautX + 26} 44 L${basX + 52} 216 L${basX} 216 Z`}
                fill={p.glow}
                opacity={0.07 + v * 0.035}
              />
            )
          })}

          {/* Les pastilles en descente. Elles grossissent en approchant, ce qui
              donne la profondeur sans une seule ligne de fuite de plus. */}
          {[
            [92, 66, 9],
            [140, 108, 12],
            [58, 150, 16],
          ].map(([cx, cy, r], i) => (
            <g key={`note${i}`}>
              <rect
                x={cx - r * 1.5} y={cy - r * 0.62}
                width={r * 3} height={r * 1.24} rx={r * 0.6}
                fill={p.glow} opacity={0.55 + i * 0.15}
              />
              <rect
                x={cx - r * 1.5} y={cy - r * 0.62}
                width={r * 3} height={r * 1.24} rx={r * 0.6}
                fill="none" stroke="#ffffff" strokeWidth="1.5" opacity="0.6"
              />
            </g>
          ))}

          {/* L'onde, à mi-hauteur : c'est elle qui dit « musique » avant qu'on
              ait lu le titre. */}
          <path
            d="M0 118 q11 -22 22 0 t22 0 t22 0 t22 0 t22 0 t22 0 t22 0 t22 0 t22 0"
            fill="none"
            stroke={p.accent}
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.85"
          />

          {/* La ligne de frappe, dans le tiers bas — là où va le pouce. */}
          <rect x="0" y="186" width="214" height="4" fill="#ffffff" opacity="0.9" />
          <rect x="0" y="176" width="214" height="10" fill={p.glow} opacity="0.22" />
        </g>
      )}

      {art === 'gateau' && (
        <g>
          {/* Un gâteau à trois étages sur un tapis, et un moule vide qui arrive
              derrière : le jeu tient dans cette image, et elle se lit avant le
              titre.

              Deux contraintes ont dicté la composition. La première : le
              dégradé qui assombrit le bas de l'étiquette à partir de 120
              mangeait la pile entière — tout est donc remonté, et le tapis sert
              de sol à hauteur d'horizon. La seconde : à trente pixels de haut,
              trois étages de la même couleur ne font qu'un seul bloc, d'où
              l'alternance sombre-clair-sombre, qui les sépare même en vignette. */}

          {/* Le tapis, posé sur la ligne d'horizon du fond. */}
          <rect x="0" y="150" width="214" height="13" rx="6.5" fill={p.ink} opacity="0.6" />
          <rect x="0" y="150" width="214" height="7" rx="3.5" fill="#ffffff" opacity="0.3" />
          {Array.from({ length: 12 }, (_, i) => (
            <rect key={`cran${i}`} x={i * 19 + 4} y={157} width="7" height="6" fill={p.ink} opacity="0.5" />
          ))}

          {/* Le moule vide qui arrive : il dit qu'il y en a d'autres derrière. */}
          <ellipse cx="24" cy="146" rx="21" ry="7.5" fill={p.ink} opacity="0.55" />
          <ellipse cx="24" cy="142" rx="21" ry="7.5" fill="#ffffff" opacity="0.42" />
          <ellipse cx="24" cy="142" rx="13" ry="4.5" fill={p.ink} opacity="0.4" />

          {/* La pile, du bas vers le haut. Sombre, clair, sombre. */}
          {[
            { bas: 148, rx: 45, couleur: p.ink, opacite: 0.55 },
            { bas: 128, rx: 40, couleur: '#ffffff', opacite: 0.82 },
            { bas: 108, rx: 35, couleur: p.ink, opacite: 0.55 },
          ].map((etage, i) => (
            <g key={`etage${i}`}>
              <ellipse cx="107" cy={etage.bas} rx={etage.rx} ry={etage.rx * 0.28} fill={etage.couleur} opacity={etage.opacite} />
              <rect
                x={107 - etage.rx} y={etage.bas - 20} width={etage.rx * 2} height="20"
                fill={etage.couleur} opacity={etage.opacite}
              />
              <ellipse
                cx="107" cy={etage.bas - 20} rx={etage.rx} ry={etage.rx * 0.28}
                fill={etage.couleur} opacity={Math.min(0.92, etage.opacite + 0.18)}
              />
            </g>
          ))}

          {/* Le glaçage, en accent, avec ses gouttes : la seule couleur franche
              de l'étiquette, et celle qu'on voit en premier. */}
          <path
            d="M72 88 h70 v9 q-7 13 -14 0 q-7 15 -14 0 q-7 14 -14 0 q-7 15 -14 0 q-7 -4 -7 -11 z"
            fill={p.accent}
            opacity="0.95"
          />
          <ellipse cx="107" cy="88" rx="35" ry="9.8" fill={p.accent} />
          <ellipse cx="97" cy="84" rx="13" ry="3.8" fill="#ffffff" opacity="0.6" />

          {/* La cerise et sa queue. Deux formes, et le gâteau devient un gâteau. */}
          <path d="M107 74 q9 -14 18 -16" stroke="#ffffff" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.85" />
          <circle cx="107" cy="78" r="10" fill="#ffffff" opacity="0.95" />
          <circle cx="103.5" cy="74.5" r="3.2" fill={p.accent} opacity="0.55" />
        </g>
      )}

      <rect y="120" width="214" height="96" fill={`url(#fade-${uid})`} />
    </svg>
  )
}
