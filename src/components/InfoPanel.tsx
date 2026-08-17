import { GAMES, type Game } from '../data/games'

/* Libellés sans accent : ils s'affichent en police à pixels, dont la grille de
   8 ne laisse pas la place aux capitales accentuées. */
const STATUS_LABEL: Record<Game['status'], string> = {
  live: 'JOUABLE',
  wip: 'EN CHANTIER',
  locked: 'AUCUN DISQUE',
}

export function InfoPanel({ game, onLaunch }: { game: Game; onLaunch: () => void }) {
  // Une adresse suffit. Un chantier reste un chantier — l'étiquette le dit —
  // mais on doit pouvoir y aller voir, sinon publier un prototype ne sert à rien.
  const playable = !!game.url

  return (
    <div className="panel" key={game.id}>
      <div className="panel-left glass">
        <div className="panel-meta">
          <span className="tag">{game.id}</span>
          <span className={`tag tag-status ${game.status}`}>{STATUS_LABEL[game.status]}</span>
        </div>

        <h2 className="panel-title">{game.title}</h2>
        <p className="panel-sub">{game.subtitle}</p>

        {/* Les neuf pitchs sont empilés dans la même case de grille et seul
            celui du jeu courant est visible : la case prend d'elle-même la
            hauteur du plus long, mesurée à la largeur réelle du panneau. Une
            hauteur en dur, elle, se ferait démentir au premier pitch rallongé
            ou à la première fenêtre étroite. */}
        <div className="panel-blurb">
          {GAMES.map((g) => (
            <p key={g.id} className={`panel-blurb-line ${g.id === game.id ? 'is-on' : ''}`}>
              {g.blurb}
            </p>
          ))}
        </div>

        <dl className="spec">
          <div>
            <dt>GENRE</dt>
            <dd>{game.genre}</dd>
          </div>
          <div>
            <dt>JOUEURS</dt>
            <dd>{game.players}</dd>
          </div>
          <div>
            <dt>ANNÉE</dt>
            <dd>{game.year}</dd>
          </div>
        </dl>
      </div>

      <div className="panel-right glass">
        <p className="stats-caption">FICHE TECHNIQUE</p>
        <ul className="stats">
          {game.stats.map((s) => (
            <li key={s.label}>
              <span className="stat-label">{s.label}</span>
              <span className="stat-track">
                <span className="stat-fill" style={{ ['--v' as string]: `${s.value}%` }} />
              </span>
              <span className="stat-value">{String(s.value).padStart(3, '0')}</span>
            </li>
          ))}
        </ul>

        <button type="button" className="launch" disabled={!playable} onClick={onLaunch}>
          <span className="launch-glyph">▶</span>
          <span className="launch-text">{playable ? 'LANCER LE DISQUE' : 'INDISPONIBLE'}</span>
          <span className="launch-key">ENTRÉE</span>
        </button>

        {game.repo && (
          <a className="repo" href={`https://github.com/${game.repo}`} target="_blank" rel="noreferrer">
            ↗ github.com/{game.repo}
          </a>
        )}
      </div>
    </div>
  )
}
