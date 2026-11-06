import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { EcranFin } from './EcranFin.js'

describe("l'écran de fin", () => {
  const base = {
    id: 'TBP-006',
    verdict: 'GAGNÉ' as const,
    chiffre: '312',
    lignes: ['14 tours', '3 yams', 'meilleure série : 5'],
  }

  it('donne le verdict en un mot, en tête', () => {
    render(<EcranFin {...base} />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('GAGNÉ')
  })

  it('donne le chiffre en gros, et les trois lignes de détail', () => {
    render(<EcranFin {...base} />)
    expect(screen.getByText('312')).toBeTruthy()
    for (const l of base.lignes) expect(screen.getByText(l)).toBeTruthy()
  })

  it('range les trois actions dans le même ordre, toujours', () => {
    render(<EcranFin {...base} surRejouer={() => {}} />)
    const noms = Array.from(screen.getByRole('navigation').querySelectorAll('a, button')).map((e) =>
      e.textContent?.replace(/\s+/g, ' ').trim(),
    )
    expect(noms.join(' | ')).toMatch(/REJOUER.*ARCADE.*PARTAGER/s)
  })

  it("annonce le résultat au lecteur d'écran, sans quoi il est silencieux", () => {
    render(<EcranFin {...base} />)
    expect(screen.getByRole('status')).toHaveTextContent('GAGNÉ')
  })

  it('cache REJOUER quand le jeu ne sait pas rejouer', () => {
    render(<EcranFin {...base} />)
    expect(screen.queryByRole('button', { name: /rejouer/i })).toBeNull()
  })

  it('laisse le jeu ajouter une action, après les trois', async () => {
    const revanche = vi.fn()
    render(
      <EcranFin
        {...base}
        surRejouer={() => {}}
        actions={[{ libelle: 'REVANCHE', surClic: revanche }]}
      />,
    )
    const noms = Array.from(screen.getByRole('navigation').querySelectorAll('a, button')).map((e) =>
      e.textContent?.trim(),
    )
    expect(noms.at(-1)).toBe('REVANCHE')
    await userEvent.click(screen.getByRole('button', { name: 'REVANCHE' }))
    expect(revanche).toHaveBeenCalledOnce()
  })

  it('laisse le jeu poser un contenu libre sous ses trois lignes, avant les actions', () => {
    render(
      <EcranFin {...base}>
        <ol data-testid="classement">
          <li>Tom — 312</li>
          <li>Léa — 280</li>
        </ol>
      </EcranFin>,
    )
    const libre = screen.getByTestId('classement')
    expect(libre).toBeTruthy()
    // Sous les lignes, au-dessus des actions : l'ordre du document le dit.
    const lignes = screen.getByText('14 tours')
    const nav = screen.getByRole('navigation')
    expect(lignes.compareDocumentPosition(libre) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(libre.compareDocumentPosition(nav) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('partage un texte qui nomme le jeu et le chiffre', async () => {
    const ecrire = vi.fn((_texte: string) => Promise.resolve())
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText: ecrire } })
    render(<EcranFin {...base} />)
    await userEvent.click(screen.getByRole('button', { name: /partager/i }))
    expect(ecrire.mock.calls[0][0]).toContain('312')
    expect(ecrire.mock.calls[0][0]).toContain('YAMSTOM')
    vi.unstubAllGlobals()
  })
  it("laisse le jeu poser un décor derrière, sans toucher à la structure", () => {
    const { container } = render(
      <EcranFin {...base} surRejouer={() => {}} className="fin-du-jeu" decor={<canvas data-testid="decor" />} />,
    )
    const fin = container.firstElementChild!
    const decor = fin.firstElementChild!
    expect(fin).toHaveClass('arcade-fin', 'fin-du-jeu', 'arcade-fin--avec-decor')
    expect(decor).toHaveClass('arcade-fin-decor')
    expect(decor).toHaveAttribute('aria-hidden', 'true')
    expect(decor).toContainElement(screen.getByTestId('decor'))
    // Passé le décor, la suite est celle d'un écran de fin sans décor.
    expect(Array.from(fin.children).slice(1).map((e) => e.className.split(' ').at(-1))).toEqual([
      'arcade-fin-annonce',
      'arcade-fin-verdict',
      'arcade-fin-chiffre',
      'arcade-fin-lignes',
      'arcade-fin-actions',
      'arcade-fin-pied',
    ])
    const noms = Array.from(screen.getByRole('navigation').querySelectorAll('a, button')).map((e) =>
      e.textContent?.replace(/\s+/g, ' ').trim(),
    )
    expect(noms.join(' | ')).toMatch(/REJOUER.*ARCADE.*PARTAGER/s)
  })

  it("n'ajoute rien quand le jeu ne pose pas de décor", () => {
    const { container } = render(<EcranFin {...base} />)
    const fin = container.firstElementChild!
    expect(fin.className).toBe('arcade-fin')
    expect(fin.querySelector('.arcade-fin-decor')).toBeNull()
  })
})
