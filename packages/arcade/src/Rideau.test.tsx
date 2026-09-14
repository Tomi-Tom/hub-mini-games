import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DUREE_RIDEAU, Rideau } from './Rideau.js'

describe('le rideau', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it("dure 320 ms — la même valeur que l'écrasement du hub", () => {
    expect(DUREE_RIDEAU).toBe(320)
  })

  it("s'ouvre puis se retire du document tout seul", () => {
    render(<Rideau sens="ouverture" />)
    expect(screen.getByTestId('arcade-rideau')).toBeTruthy()
    act(() => void vi.advanceTimersByTime(DUREE_RIDEAU + 20))
    expect(screen.queryByTestId('arcade-rideau')).toBeNull()
  })

  it('prévient quand il a fini, pour que le jeu navigue après et pas avant', () => {
    const fini = vi.fn()
    render(<Rideau sens="fermeture" surFin={fini} />)
    expect(fini).not.toHaveBeenCalled()
    act(() => void vi.advanceTimersByTime(DUREE_RIDEAU + 20))
    expect(fini).toHaveBeenCalledOnce()
  })

  it("est invisible pour le lecteur d'écran : ce n'est que du mouvement", () => {
    render(<Rideau sens="ouverture" />)
    expect(screen.getByTestId('arcade-rideau')).toHaveAttribute('aria-hidden', 'true')
  })

  it("reste en fermeture jusqu'à la navigation, sans se démonter", () => {
    render(<Rideau sens="fermeture" />)
    act(() => void vi.advanceTimersByTime(DUREE_RIDEAU + 20))
    // La fermeture laisse l'écran noir : le démonter rallumerait le jeu
    // pendant que le navigateur charge le hub.
    expect(screen.getByTestId('arcade-rideau')).toBeTruthy()
  })
})
