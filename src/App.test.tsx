import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { App } from './App'

describe('le rack, pour qui ne le voit pas', () => {
  it('est une vraie liste : chaque cartouche est une option, une seule est choisie', () => {
    window.location.hash = '#TBP-001'
    render(<App />)
    const options = screen.getAllByRole('option')
    expect(options).toHaveLength(11)
    expect(options.filter((o) => o.getAttribute('aria-selected') === 'true')).toHaveLength(1)
  })

  it("annonce la cartouche où l'on arrive, sans quoi on tourne à l'aveugle", async () => {
    window.location.hash = '#TBP-001'
    render(<App />)
    const annonce = screen.getByRole('status')
    expect(annonce).toHaveTextContent(/BELOTOM/i)
    await userEvent.keyboard('{ArrowRight}')
    expect(annonce).toHaveTextContent(/WOLFENSTOM/i)
    expect(annonce).toHaveTextContent(/2 sur 11/i)
  })
})
