import { describe, expect, it } from 'vitest'
import { GAMES } from '../data/games'
import { accueille, places, pourTablee } from './tablee'

const jeu = (id: string) => GAMES.find((g) => g.id === id)!

describe('vous êtes combien ?', () => {
  it('lit les places dans la fiche, sans prendre les équipes pour des joueurs', () => {
    expect(places(jeu('TBP-001'))).toEqual({ min: 4, max: 4 })
    expect(places(jeu('TBP-005'))).toEqual({ min: 2, max: 8 })
    expect(places(jeu('TBP-002'))).toEqual({ min: 1, max: 1 })
  })

  it('sait lire toutes les fiches du catalogue', () => {
    for (const g of GAMES) expect(Number.isFinite(places(g).max), g.title).toBe(true)
  })

  it('complète une table trop petite avec des robots, quand le jeu en a', () => {
    expect(accueille(jeu('TBP-001'), 1)).toBe('robots')
    expect(accueille(jeu('TBP-012'), 1)).toBe('non')
    expect(accueille(jeu('TBP-001'), 5)).toBe('non')
  })

  it('« 6 et plus » garde les jeux qui montent au moins à six', () => {
    const ids = pourTablee(GAMES, 6).map((j) => j.game.id)
    expect(ids).toEqual(expect.arrayContaining(['TBP-005', 'TBP-006', 'TBP-008', 'TBP-012', 'TBP-013']))
    expect(ids).not.toContain('TBP-003')
  })

  it('range les jeux à robots après ceux qui se jouent tels quels, et ne laisse jamais le rayon vide', () => {
    for (let n = 1; n <= 6; n++) {
      const accueils = pourTablee(GAMES, n).map((j) => j.accueil)
      expect(accueils.length).toBeGreaterThan(0)
      expect(accueils.lastIndexOf('oui')).toBeLessThan(accueils.includes('robots') ? accueils.indexOf('robots') : Infinity)
    }
  })
})
