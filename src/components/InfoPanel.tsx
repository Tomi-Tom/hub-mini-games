import type { Game } from '../data/games'
import { universDe } from '../data/univers'
import { useNotice } from '../lib/notice'

/* Libellés sans accent : ils s'affichent en police à pixels, dont la grille de
   8 ne laisse pas la place aux capitales accentuées. */
const STATUS_LABEL: Record<Game['status'], string> = {
  live: 'JOUABLE',
  wip: 'EN CHANTIER',
  locked: 'AUCUN DISQUE',
}

/**
 * La plaque d'information, en trois colonnes de hauteur fixe.
 *
 * Le gabarit ne dépend jamais du texte. Chaque bloc a sa place réservée : le
 * titre et le sous-titre tiennent sur une ligne, les faits aussi, et la notice
 * a une fenêtre dont la hauteur vient de la plaque, pas du pitch. Un pitch de
 * vingt mots et un pitch de cent vingt donnent la même plaque au pixel près —
 * `scripts/mesure-panneau.mjs` le vérifie à chaque `npm run check`.
 *
 * Avant, la plaque prenait la hauteur de son pitch, et le rack ce qui restait :
 * passer de Belotom à Garoutom la grandissait de 31 px et rapetissait toutes
 * les cartouches d'autant.
 */
export function InfoPanel({ game, onLaunch }: { game: Game; onLaunch: () => void }) {
  // Une adresse suffit. Un chantier reste un chantier — l'étiquette le dit —
  // mais on doit pouvoir y aller voir, sinon publier un prototype ne sert à rien.
  const playable = !!game.url
  const univers = universDe(game.id)
  const notice = useNotice(game.blurb)
  const suite = notice.pages > 1

  return (
    <section
      className="panel"
      aria-label={`Fiche de ${game.title}`}
      data-univers={univers ? univers.matiere : 'aucun'}
      style={{
        ['--u-accent' as string]: univers?.accent ?? game.palette.glow,
        ['--u-fond' as string]: univers?.fond ?? game.palette.base,
        ['--u-trame' as string]: univers?.trame ?? game.palette.accent,
      }}
    >
      {/* Le contenu change, la plaque reste : seules les colonnes rejouent leur
          entrée, la plaque elle-même ne bouge pas d'un pixel. */}
      <div className="panel-id" key={`id-${game.id}`}>
        <div className="panel-meta">
          <span className="tag">{game.id}</span>
          <span className={`tag tag-status ${game.status}`}>{STATUS_LABEL[game.status]}</span>
          {univers && (
            <span className="tag tag-univers" title={`Univers du jeu : ${univers.nom}`}>
              <span className="univers-matiere" aria-hidden="true" />
              {univers.nom}
            </span>
          )}
        </div>

        <h2 className="panel-title" title={game.title}>
          {game.title}
        </h2>
        <p className="panel-sub" title={game.subtitle}>
          {game.subtitle}
        </p>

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
      </div>

      <div
        className="panel-notice"
        onPointerEnter={() => notice.setTenue(true)}
        onPointerLeave={() => notice.setTenue(false)}
        onFocus={() => notice.setTenue(true)}
        onBlur={() => notice.setTenue(false)}
      >
        <p className="panel-cap" aria-hidden="true">
          <span>NOTICE</span>
          <span className="notice-page" data-visible={suite}>
            {String(notice.page + 1).padStart(2, '0')}/{String(notice.pages).padStart(2, '0')}
          </span>
        </p>
        <div className="notice-boite">
          <div className="notice-zone">
            <div
              className="notice-fenetre"
              ref={notice.fenetreRef}
              data-haut={notice.decalage > 0}
              data-bas={suite && notice.page < notice.pages - 1}
              style={notice.hauteur ? { height: notice.hauteur } : undefined}
            >
              <p
                className="panel-blurb"
                data-testid="panel-blurb"
                key={game.id}
                ref={notice.texteRef}
                style={{ transform: `translateY(${-notice.decalage}px)` }}
              >
                {game.blurb}
              </p>
            </div>
            <button
              type="button"
              className="notice-suite"
              data-visible={suite}
              tabIndex={suite ? 0 : -1}
              aria-hidden={!suite}
              onClick={notice.suivante}
              aria-label="Lire la suite de la notice"
            >
              ▼
            </button>
          </div>
          {/* Le pied de la notice : genre, joueurs, année, sur une ligne. */}
          <dl className="spec">
            <div>
              <dt className="sr-only">Genre</dt>
              <dd>{game.genre}</dd>
            </div>
            <div>
              <dt className="sr-only">Joueurs</dt>
              <dd>{game.players}</dd>
            </div>
            <div>
              <dt className="sr-only">Année</dt>
              <dd>{game.year}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="panel-console" key={`console-${game.id}`}>
        {/* Les quatre barres : une plaisanterie de fiche de bagnole, à leur
            place, à côté du bouton et pas au centre. Les trois faits qui
            décident — durée, avec qui, au doigt ou au clavier — sont sous le
            titre. */}
        <p className="panel-cap stats-caption">FICHE TECHNIQUE</p>

        <ul className="stats" data-testid="panel-stats" aria-label="Fiche technique">
          {game.stats.map((s) => (
            <li key={s.label}>
              <span className="stat-label">{s.label}</span>
              <span className="stat-track">
                <span className="stat-fill" style={{ ['--v' as string]: s.value / 100 }} />
              </span>
              <span className="stat-value">{String(s.value).padStart(3, '0')}</span>
            </li>
          ))}
        </ul>

        <button type="button" className="launch" disabled={!playable} onClick={onLaunch}>
          <span className="launch-glyph" aria-hidden="true">
            ▶
          </span>
          <span className="launch-text">{playable ? 'LANCER LE DISQUE' : 'INDISPONIBLE'}</span>
          <span className="launch-key">ENTRÉE</span>
        </button>

        {/* La ligne du dépôt existe toujours, même vide : sans elle, un jeu sans
            dépôt remonterait le bouton de lancement d'une ligne. */}
        {game.repo ? (
          <a className="repo" href={`https://github.com/${game.repo}`} target="_blank" rel="noreferrer">
            ↗ github.com/{game.repo}
          </a>
        ) : (
          <span className="repo repo-vide" aria-hidden="true">
            &nbsp;
          </span>
        )}
      </div>
    </section>
  )
}
