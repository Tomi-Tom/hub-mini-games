import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { BoutonSon } from './BoutonSon.js'
import { bus } from './bruitages.js'
import { CLE_VOLUME, ecrireVolume } from './volume.js'

/** Le gain du bus commun, c'est-à-dire ce que l'utilisateur entend vraiment. */
function gainDuBus(): number {
  const b = bus()
  if (!b) throw new Error('le bus devrait exister après un clic sur le bouton')
  return b.gain.value
}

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

  /**
   * Le défaut signalé par Yamstom : on coupe le son et l'on entend encore le dé
   * qui tombe. Le bouton débloquait le contexte **avant** de changer le
   * réglage, donc le gain du bus restait à l'ancienne valeur jusqu'au son
   * suivant. Ce qui compte n'est pas l'ordre des deux appels mais son effet :
   * après le clic, le bus doit être au volume affiché.
   */
  it('coupe vraiment le bus commun, dans le clic qui coupe', async () => {
    ecrireVolume(0.5)
    render(<BoutonSon />)
    await userEvent.click(screen.getByRole('button', { name: /couper le son/i }))
    expect(gainDuBus()).toBe(0)
  })

  it('rend le son au bus commun, dans le clic qui le rétablit', async () => {
    ecrireVolume(0)
    render(<BoutonSon />)
    await userEvent.click(screen.getByRole('button', { name: /réactiver le son/i }))
    expect(gainDuBus()).toBeGreaterThan(0)
  })

  it('emmène le bus commun avec le curseur', async () => {
    ecrireVolume(0.8)
    render(<BoutonSon curseur />)
    const curseur = screen.getByRole('slider', { name: /volume/i })
    fireEvent.change(curseur, { target: { value: '60' } })
    const fort = gainDuBus()
    fireEvent.change(curseur, { target: { value: '0' } })
    expect(fort).toBeGreaterThan(0)
    expect(gainDuBus()).toBe(0)
  })

  it('fait 44 px de haut au moins — la classe le porte', () => {
    render(<BoutonSon />)
    expect(screen.getByRole('button').className).toContain('arcade-son-bouton')
  })
})
