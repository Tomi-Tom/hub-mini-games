import { describe, expect, it } from 'vitest'
import { poseCartouche } from './Cartridge'

/** Les nombres d'une pose, dans l'ordre : translateX, z (deux termes), rotateY, scale. */
const nombres = (pose: string) => (pose.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)

describe('la pose des cartouches', () => {
  it('garde au centre la pose de trois quarts du rack', () => {
    expect(poseCartouche(0)).toContain('rotateY(-12.000deg)')
    expect(poseCartouche(0)).toContain('scale(1.0000)')
  })

  it('ne saute pas quand on tire le rack entre deux crans', () => {
    // Juste avant et juste après la première voisine, la pose est la même à
    // un cheveu près : c'est ce qui permet de suivre le doigt sans à-coup.
    const a = nombres(poseCartouche(0.999))
    const b = nombres(poseCartouche(1.001))
    expect(Math.abs(a[0] - b[0])).toBeLessThan(0.5)
    expect(Math.abs(a[a.length - 2] - b[b.length - 2])).toBeLessThan(0.5)
    expect(Math.abs(a[a.length - 1] - b[b.length - 1])).toBeLessThan(0.01)
  })

  it('est symétrique de part et d’autre du centre', () => {
    const g = nombres(poseCartouche(-2))
    const d = nombres(poseCartouche(2))
    expect(g[0]).toBeCloseTo(-d[0])
  })
})
