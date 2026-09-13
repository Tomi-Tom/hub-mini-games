import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { GAMES } from '../data/games'
import { InfoPanel } from './InfoPanel'

describe('la fiche', () => {
  it('affiche le pitch du jeu sélectionné, et un seul', () => {
    const jeu = GAMES[4]
    render(<InfoPanel game={jeu} onLaunch={() => {}} />)
    const pitch = screen.getByTestId('panel-blurb')
    expect(pitch).toHaveTextContent(jeu.blurb)
  })

  it('ne garde en réserve aucun autre pitch dans le document', () => {
    // Les onze pitchs étaient empilés dans la même case pour en mesurer la
    // hauteur : c'est ce qui donnait 230 px de vide sur les fiches courtes.
    const jeu = GAMES[0]
    render(<InfoPanel game={jeu} onLaunch={() => {}} />)
    expect(screen.getAllByTestId('panel-blurb')).toHaveLength(1)
    expect(screen.queryByText(GAMES[3].blurb)).toBeNull()
  })

  it('montre les trois faits avant les quatre barres', () => {
    render(<InfoPanel game={GAMES[0]} onLaunch={() => {}} />)
    const faits = screen.getByTestId('panel-faits')
    const stats = screen.getByTestId('panel-stats')
    expect(faits.compareDocumentPosition(stats) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
