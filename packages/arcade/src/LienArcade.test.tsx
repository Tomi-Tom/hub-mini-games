import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { LienArcade } from './LienArcade.js'

describe('le lien retour', () => {
  it('pointe sur la cartouche du jeu, pas sur la racine du hub', () => {
    render(<LienArcade id="TBP-006" />)
    expect(screen.getByRole('link', { name: /arcade/i })).toHaveAttribute(
      'href',
      'https://arcade.tombp.fr/#TBP-006',
    )
  })

  it('porte le mot ARCADE', () => {
    render(<LienArcade id="TBP-001" />)
    expect(screen.getByRole('link', { name: /arcade/i })).toHaveTextContent('ARCADE')
  })

  it('accepte une classe du jeu sans perdre la sienne', () => {
    render(<LienArcade id="TBP-001" className="coin-carnet" />)
    const lien = screen.getByRole('link', { name: /arcade/i })
    expect(lien.className).toContain('arcade-lien')
    expect(lien.className).toContain('coin-carnet')
  })

  it("prévient le jeu au clic, pour qu'il joue le rideau", async () => {
    const surDepart = vi.fn()
    render(<LienArcade id="TBP-011" surDepart={surDepart} />)
    await userEvent.click(screen.getByRole('link', { name: /arcade/i }))
    expect(surDepart).toHaveBeenCalledOnce()
  })

  it("refuse un identifiant qui n'est pas au catalogue", () => {
    expect(() => render(<LienArcade id="TBP-999" />)).toThrow(/TBP-999/)
  })
})
