import { describe, expect, it } from 'vitest'
import { FICHES, fiche, type Fiche } from './fiches.js'

/**
 * L'intégrité du catalogue, que rien ne gardait — le P2 « rien ne garde
 * l'intégrité de games.ts » du rapport du hub, alors que `GAMES.md` prévient
 * en toutes lettres : « quand un jeu bouge, il faut mettre à jour les deux ».
 */
describe('le catalogue', () => {
  it('numérote toutes ses fiches TBP-0xx, sans doublon', () => {
    expect(FICHES.length).toBeGreaterThanOrEqual(14)
    const ids = FICHES.map((f) => f.id)
    expect(new Set(ids).size).toBe(FICHES.length)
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

  it('ne donne pas deux fois la même coque à deux cartouches', () => {
    const coques = FICHES.map((f) => (f.palette.shell ?? f.palette.base).toLowerCase())
    expect(new Set(coques).size).toBe(coques.length)
  })

  it('porte la couleur signature des trois jeux que le rack travestissait', () => {
    // Relevé dans les variables CSS de chaque jeu, à l'audit du 8 septembre.
    expect(fiche('TBP-004').palette.glow.toLowerCase()).toBe('#22e2f5') // --neon
    expect(fiche('TBP-005').palette.base.toLowerCase()).toBe('#1d5734') // --color-felt-500
    expect(fiche('TBP-009').palette.accent.toLowerCase()).toBe('#41a6f6') // --accent
  })

  it('dit les trois faits qui aident à choisir', () => {
    for (const f of FICHES) {
      expect(f.faits.duree, f.id).toMatch(/min/)
      expect(f.faits.ensemble, f.id).toBeTruthy()
      expect(['doigt', 'clavier', 'les deux'], f.id).toContain(f.faits.commande)
    }
  })

  it('se retrouve par identifiant, et jette sur un identifiant inconnu', () => {
    const t: Fiche = fiche('TBP-011')
    expect(t.title).toBe('TARTOTOM')
    expect(() => fiche('TBP-999')).toThrow(/TBP-999/)
  })
})
