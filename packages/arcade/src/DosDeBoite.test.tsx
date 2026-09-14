import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DosDeBoite } from './DosDeBoite.js'
import { fiche } from './fiches.js'

describe('le dos de la boîte', () => {
  it('affiche le numéro de série, le titre, le sous-titre et le pitch du catalogue', () => {
    render(<DosDeBoite id="TBP-006" />)
    const f = fiche('TBP-006')
    // Le numéro est écrit deux fois : sur le bandeau et dans la signature.
    expect(screen.getAllByText('TBP-006').length).toBeGreaterThan(0)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(f.title)
    expect(screen.getByText(f.subtitle)).toBeTruthy()
    expect(screen.getByText(f.blurb)).toBeTruthy()
  })

  it('porte le lien retour et le bouton de son, en haut', () => {
    render(<DosDeBoite id="TBP-006" />)
    expect(screen.getByRole('link', { name: /arcade/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /son/i })).toBeTruthy()
  })

  it('affiche genre, joueurs et année', () => {
    render(<DosDeBoite id="TBP-005" />)
    const f = fiche('TBP-005')
    expect(screen.getByText(f.genre)).toBeTruthy()
    expect(screen.getByText(f.players)).toBeTruthy()
    expect(screen.getByText(f.year)).toBeTruthy()
  })

  it('laisse le jeu poser ses propres commandes en dessous', () => {
    render(
      <DosDeBoite id="TBP-006">
        <button type="button">CRÉER UNE TABLE</button>
      </DosDeBoite>,
    )
    expect(screen.getByRole('button', { name: 'CRÉER UNE TABLE' })).toBeTruthy()
  })

  it('signe, une fois, à côté du numéro', () => {
    render(<DosDeBoite id="TBP-006" />)
    expect(screen.getByText(/fait par/i)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Tomi-Tom' })).toHaveAttribute('href', 'https://www.tombp.fr')
  })

  it("met le numéro dans le titre de l'onglet", () => {
    render(<DosDeBoite id="TBP-011" />)
    expect(document.title).toContain('TBP-011')
    expect(document.title).toContain('TARTOTOM')
  })
})
