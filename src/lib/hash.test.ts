import { describe, expect, it } from 'vitest'
import { GAMES } from '../data/games'
import { idDepuisHash, hashDepuisId, indexDepuisHash } from './hash'

describe("l'état dans l'URL", () => {
  it('lit un identifiant de cartouche', () => {
    expect(idDepuisHash('#TBP-005')).toBe('TBP-005')
    expect(idDepuisHash('#tbp-005')).toBe('TBP-005')
    expect(idDepuisHash('#/TBP-005')).toBe('TBP-005')
  })

  it("rend null sur tout ce qui n'est pas une cartouche", () => {
    for (const h of ['', '#', '#recherche', '#TBP-', '#TBP-9999', '#<script>'])
      expect(idDepuisHash(h), h).toBeNull()
  })

  it("rend l'index de la cartouche dans le rack affiché", () => {
    expect(indexDepuisHash('#TBP-003', GAMES)).toBe(2)
    // Un jeu masqué par rack.json n'est plus dans la liste : on retombe sur
    // la première cartouche plutôt que sur un index négatif.
    expect(indexDepuisHash('#TBP-003', [GAMES[0]])).toBe(0)
    expect(indexDepuisHash('#TBP-999', GAMES)).toBe(0)
  })

  it("écrit un hash qu'un jeu peut fabriquer sans nous lire", () => {
    expect(hashDepuisId('TBP-011')).toBe('#TBP-011')
  })
})
