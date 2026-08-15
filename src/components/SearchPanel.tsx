import { useEffect, useMemo, useRef, useState } from 'react'
import type { Game } from '../data/games'
import { searchGames } from '../lib/search'

/**
 * Le panneau de recherche, ouvert à la touche « / ».
 *
 * Il se comporte comme un menu de console, pas comme un champ de site web : on
 * l'ouvre au clavier, on descend aux flèches, on valide à Entrée, on sort à
 * Échap. La souris marche aussi, mais elle n'est pas le sujet — sur ce hub,
 * les deux mains sont déjà sur le clavier à faire défiler le rack.
 *
 * Un détail qui compte : la sélection ne saute pas la cartouche, elle **y va**.
 * Choisir un résultat fait tourner le rack jusqu'à lui plutôt que de lancer le
 * jeu directement. Chercher, c'est trouver où c'est rangé ; lancer reste un
 * second geste, comme partout ailleurs dans le hub.
 */
export function SearchPanel({
  games,
  onPick,
  onClose,
}: {
  games: readonly Game[]
  onPick: (id: string) => void
  onClose: () => void
}) {
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const results = useMemo(() => searchGames(games, query), [games, query])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  // Une frappe qui réduit la liste peut laisser le curseur au-delà du dernier
  // résultat : sans ce recalage, Entrée ne validerait rien.
  useEffect(() => {
    setCursor((current) => Math.min(current, Math.max(0, results.length - 1)))
  }, [results.length])

  const onKey = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setCursor((current) => (results.length === 0 ? 0 : (current + 1) % results.length))
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setCursor((current) =>
        results.length === 0 ? 0 : (current - 1 + results.length) % results.length,
      )
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      const picked = results[cursor]
      if (picked) onPick(picked.id)
    }
  }

  return (
    <div className="search-veil" role="dialog" aria-modal="true" aria-label="Rechercher un jeu">
      {/* Le voile ferme au clic, comme n'importe quel menu qu'on quitte en
          touchant à côté. */}
      <button type="button" className="search-veil-close" aria-label="Fermer" onClick={onClose} />

      <div className="search-panel" onKeyDown={onKey}>
        <div className="search-head">
          <span className="search-label">RECHERCHE</span>
          <input
            ref={inputRef}
            className="search-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="titre, genre, nombre de joueurs…"
            aria-label="Rechercher un jeu"
            autoComplete="off"
            spellCheck={false}
          />
          <span className="search-count">
            {String(results.length).padStart(2, '0')} / {String(games.length).padStart(2, '0')}
          </span>
        </div>

        {results.length === 0 ? (
          <p className="search-empty">
            Rien à ce nom dans le rack. Les prochains titres sont notés dans IDEES.md.
          </p>
        ) : (
          <ul className="search-list">
            {results.map((game, index) => (
              <li key={game.id}>
                <button
                  type="button"
                  className={`search-item ${index === cursor ? 'on' : ''}`}
                  onMouseEnter={() => setCursor(index)}
                  onClick={() => onPick(game.id)}
                  style={{ ['--tint' as string]: game.palette.accent }}
                >
                  <span className="search-item-id">{game.id}</span>
                  <span className="search-item-main">
                    <span className="search-item-title">{game.title}</span>
                    <span className="search-item-sub">{game.subtitle}</span>
                  </span>
                  <span className="search-item-meta">
                    <span>{game.genre}</span>
                    <span>{game.players}</span>
                  </span>
                  {game.status !== 'live' && <span className="search-item-tag">bientôt</span>}
                </button>
              </li>
            ))}
          </ul>
        )}

        <p className="search-hints">
          <kbd>↑</kbd>
          <kbd>↓</kbd> parcourir · <kbd>ENTRÉE</kbd> aller à la cartouche · <kbd>ÉCHAP</kbd> fermer
        </p>
      </div>
    </div>
  )
}
