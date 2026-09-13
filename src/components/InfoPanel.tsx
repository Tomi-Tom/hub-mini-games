import type { Game } from '../data/games'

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

        {/* Un seul pitch, celui du jeu courant.
            Les onze étaient empilés dans la même case pour que sa hauteur se
            règle sur le plus long — bonne intention, mauvais prix : 230 px de
            vide sous le pitch de Belotom, et dix textes de plus dans le
            document que personne ne lit. La case ne réserve plus rien : c'est
            la plaque qui prend la hauteur qu'il faut, et le rack ce qui reste. */}
        <p className="panel-blurb" data-testid="panel-blurb">
          {game.blurb}
        </p>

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
        {/* Trois faits d'abord : durée d'une partie, seul ou à plusieurs, au
            doigt ou au clavier. Les quatre barres viennent après, et
            redeviennent ce qu'elles sont — une plaisanterie de fiche de
            bagnole, à leur place et pas au centre. */}
        <ul className="panel-faits" data-testid="panel-faits">
          <li>
            <span className="fait-cle">DURÉE</span>
            <span className="fait-val">{game.faits.duree}</span>
          </li>
          <li>
            <span className="fait-cle">AVEC</span>
            <span className="fait-val">{game.faits.ensemble}</span>
          </li>
          <li>
            <span className="fait-cle">AU</span>
            <span className="fait-val">{game.faits.commande}</span>
          </li>
        </ul>

        <p className="stats-caption">FICHE TECHNIQUE</p>
        <ul className="stats" data-testid="panel-stats">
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
