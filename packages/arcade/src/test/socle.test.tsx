import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'

/**
 * Le socle se teste lui-même : si ces quatre assertions passent, un jeu qui
 * reprend `configVitestRendu()` peut monter un écran et l'interroger.
 */
describe('le socle de test de rendu', () => {
  it('monte un composant et le retrouve par son rôle', () => {
    render(<button type="button">JOUER</button>)
    expect(screen.getByRole('button', { name: 'JOUER' })).toBeTruthy()
  })

  it('donne un matchMedia, que tout composant respectant le mouvement réduit appelle', () => {
    expect(window.matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(false)
  })

  it('donne un AudioContext en doublure, qui compte au lieu de sonner', () => {
    const ac = new AudioContext()
    expect(ac.createOscillator()).toBeTruthy()
    expect(ac.state).toBe('running')
  })

  it('donne un localStorage qui repart vide à chaque fichier', () => {
    expect(window.localStorage.getItem('tombp.volume')).toBe(null)
  })
})
