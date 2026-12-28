import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { App } from './App'
import { GAMES } from './data/games'

describe('le rack, pour qui ne le voit pas', () => {
  it('est une vraie liste : chaque cartouche est une option, une seule est choisie', () => {
    window.location.hash = '#TBP-001'
    render(<App />)
    const options = screen.getAllByRole('option')
    expect(options).toHaveLength(GAMES.length)
    expect(options.filter((o) => o.getAttribute('aria-selected') === 'true')).toHaveLength(1)
  })

  it("annonce la cartouche où l'on arrive, sans quoi on tourne à l'aveugle", async () => {
    window.location.hash = '#TBP-001'
    render(<App />)
    const annonce = screen.getByRole('status')
    expect(annonce).toHaveTextContent(/BELOTOM/i)
    await userEvent.keyboard('{ArrowRight}')
    expect(annonce).toHaveTextContent(/WOLFENSTOM/i)
    expect(annonce).toHaveTextContent(`2 sur ${GAMES.length}`)
  })
})

describe('le voile de recherche', () => {
  it("rend le rack inerte, pour que la tabulation ne sorte pas du dialogue", async () => {
    window.location.hash = '#TBP-001'
    const { container } = render(<App />)
    const cadre = container.querySelector('.frame')
    expect(cadre).not.toHaveAttribute('inert')
    await userEvent.keyboard('/')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(cadre).toHaveAttribute('inert')
  })
})
