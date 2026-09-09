import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { BoutonSon } from './BoutonSon'
import { CLE_VOLUME, ecrireVolume } from './volume'

describe('le bouton de son', () => {
  it("annonce son état au lecteur d'écran, et le change au clic", async () => {
    render(<BoutonSon />)
    const b = screen.getByRole('button', { name: /couper le son/i })
    expect(b).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(b)
    expect(screen.getByRole('button', { name: /réactiver le son/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('écrit sous la clé partagée', async () => {
    render(<BoutonSon />)
    await userEvent.click(screen.getByRole('button', { name: /couper le son/i }))
    expect(window.localStorage.getItem(CLE_VOLUME)).toBe('0.000')
  })

  it('part de ce que la visite précédente avait réglé', () => {
    ecrireVolume(0)
    render(<BoutonSon />)
    expect(screen.getByRole('button', { name: /réactiver le son/i })).toBeTruthy()
  })

  it('donne un curseur quand on le demande, et pas sinon', () => {
    const { rerender } = render(<BoutonSon />)
    expect(screen.queryByRole('slider')).toBeNull()
    rerender(<BoutonSon curseur />)
    expect(screen.getByRole('slider', { name: /volume/i })).toBeTruthy()
  })

  it('fait 44 px de haut au moins — la classe le porte', () => {
    render(<BoutonSon />)
    expect(screen.getByRole('button').className).toContain('arcade-son-bouton')
  })
})
