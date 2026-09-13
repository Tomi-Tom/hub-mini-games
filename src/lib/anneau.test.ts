import { describe, expect, it } from 'vitest'
import { ecartAnneau, VISIBLES } from './anneau'

describe("l'anneau", () => {
  it('rend zéro pour la cartouche choisie', () => {
    expect(ecartAnneau(3, 3, 11)).toBe(0)
  })

  it('prend toujours le plus court des deux chemins', () => {
    expect(ecartAnneau(10, 0, 11)).toBe(-1)
    expect(ecartAnneau(1, 0, 11)).toBe(1)
    expect(ecartAnneau(6, 0, 11)).toBe(-5)
    expect(ecartAnneau(5, 0, 11)).toBe(5)
  })

  it('tient sur un rack de un, de deux et de trois', () => {
    expect(ecartAnneau(0, 0, 1)).toBe(0)
    expect(ecartAnneau(1, 0, 2)).toBe(-1)
    expect(ecartAnneau(2, 0, 3)).toBe(-1)
  })

  it('montre sept cartouches et pas cinq', () => {
    expect(VISIBLES).toBe(3.4)
  })
})
