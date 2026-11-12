import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FICHES } from '../data/games'
import { CoverArt, JAQUETTES, jaquette } from './CoverArt'

const fiche = (id: string) => FICHES.find((f) => f.id === id)!

describe('la jaquette de la cartouche', () => {
  it("est une image décorative, de taille connue, qui ne bloque pas le rendu", () => {
    const { container } = render(<CoverArt game={fiche('TBP-001')} />)
    const img = container.querySelector('img')!
    expect(img.getAttribute('src')).toBe('/covers/tbp-001.webp')
    expect(img).toHaveAttribute('alt', '')
    expect(img).toHaveAttribute('width', '240')
    expect(img).toHaveAttribute('height', '256')
    expect(img).toHaveAttribute('loading', 'lazy')
    expect(img).toHaveAttribute('decoding', 'async')
  })

  it('passe devant quand elle est au centre', () => {
    const { container } = render(<CoverArt game={fiche('TBP-001')} prioritaire />)
    expect(container.querySelector('img')).toHaveAttribute('loading', 'eager')
  })

  it("se replie sur le nom du jeu quand il n'a pas de jaquette, plutôt qu'une image cassée", () => {
    const { container } = render(<CoverArt game={fiche('TBP-009')} />)
    expect(container.querySelector('img')).toBeNull()
    expect(container.textContent).toContain(fiche('TBP-009').title)
  })

  it('existe pour chaque jeu que le rack montre', async () => {
    const { readFileSync, existsSync } = await import('node:fs')
    const rack = JSON.parse(readFileSync('public/rack.json', 'utf8')).jeux as Record<string, { actif: boolean }>
    const montres = FICHES.filter((f) => rack[f.id]?.actif !== false).map((f) => f.id)
    for (const id of montres) {
      expect(JAQUETTES.has(id), id).toBe(true)
      expect(existsSync(`public${jaquette(fiche(id))}`), id).toBe(true)
    }
  })
})
