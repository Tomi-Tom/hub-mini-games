import { describe, expect, it } from 'vitest'
import { FICHES, fiche, type Fiche } from './fiches'

/**
 * L'intégrité du catalogue, que rien ne gardait — le P2 « rien ne garde
 * l'intégrité de games.ts » du rapport du hub, alors que `GAMES.md` prévient
 * en toutes lettres : « quand un jeu bouge, il faut mettre à jour les deux ».
 */
describe('le catalogue', () => {
  it('compte onze fiches, toutes numérotées TBP-0xx et sans doublon', () => {
    expect(FICHES).toHaveLength(11)
    const ids = FICHES.map((f) => f.id)
    expect(new Set(ids).size).toBe(11)
    for (const id of ids) expect(id).toMatch(/^TBP-0\d{2}$/)
  })

  it('donne à chaque fiche une palette complète', () => {
    for (const f of FICHES) {
      for (const role of ['ink', 'base', 'glow', 'accent'] as const) {
        expect(f.palette[role], `${f.id}.palette.${role}`).toMatch(/^#[0-9a-f]{3,8}$/i)
      }
      if (f.palette.shell !== undefined) {
        expect(f.palette.shell, `${f.id}.palette.shell`).toMatch(/^#[0-9a-f]{3,8}$/i)
      }
    }
  })

  it("n'annonce jouable qu'un jeu qui a une adresse", () => {
    for (const f of FICHES) {
      if (f.status === 'live') expect(f.url, f.id).toBeTruthy()
      if (f.status === 'locked') expect(f.url, f.id).toBeNull()
    }
  })

  it('donne à chaque fiche un pitch, un genre, des joueurs et une année', () => {
    for (const f of FICHES) {
      expect(f.blurb.length, f.id).toBeGreaterThan(40)
      expect(f.genre, f.id).toBeTruthy()
      expect(f.players, f.id).toBeTruthy()
      expect(f.year, f.id).toMatch(/^\d{4}$/)
    }
  })

  it('se retrouve par identifiant, et jette sur un identifiant inconnu', () => {
    const t: Fiche = fiche('TBP-011')
    expect(t.title).toBe('TARTOPOM')
    expect(() => fiche('TBP-999')).toThrow(/TBP-999/)
  })
})
