import { fireEvent, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { deverrouiller } from './bruitages.js'
import { DosDeBoite } from './DosDeBoite.js'
import { fiche } from './fiches.js'

/* Le vrai `deverrouiller`, espionné : c'est son rang par rapport à `surArrivee`
   qu'il s'agit de tenir, et le contexte factice ne garde pas la trace de l'ordre. */
vi.mock('./bruitages.js', async (original) => {
  const vrai = await original<typeof import('./bruitages.js')>()
  return { ...vrai, deverrouiller: vi.fn(vrai.deverrouiller) }
})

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

describe('le dos de la boîte, sans aucune fente', () => {
  /* Écrit à la main depuis le rendu de la 0.1.2 : les jeux vivent sur ce
     gabarit, et les fentes n'ont le droit de rien leur changer. */
  it('rend exactement le même gabarit que la 0.1.2', () => {
    const f = fiche('TBP-006')
    const { container } = render(<DosDeBoite id="TBP-006" className="le-jeu" />)
    const corps = container.querySelector('.arcade-dos-corps')!
    expect(container.firstElementChild?.className).toBe('arcade-dos le-jeu')
    expect(Array.from(container.firstElementChild!.children).map((e) => e.className)).toEqual([
      'arcade-dos-barre',
      'arcade-dos-corps',
      'arcade-dos-pied',
    ])
    expect(corps.innerHTML).toBe(
      `<p class="arcade-dos-meta"><span class="arcade-dos-id">${f.id}</span>` +
        `<span class="arcade-dos-statut arcade-dos-statut--${f.status}">JOUABLE</span></p>` +
        `<h1 class="arcade-dos-titre">${f.title}</h1>` +
        `<p class="arcade-dos-sous">${f.subtitle}</p>` +
        `<p class="arcade-dos-pitch">${f.blurb}</p>` +
        `<dl class="arcade-dos-specs">` +
        `<div><dt>GENRE</dt><dd>${f.genre}</dd></div>` +
        `<div><dt>JOUEURS</dt><dd>${f.players}</dd></div>` +
        `<div><dt>ANNÉE</dt><dd>${f.year}</dd></div></dl>`,
    )
  })

  it("garde la même classe quand l'ancrage demandé est le centre", () => {
    const { container } = render(<DosDeBoite id="TBP-006" ancrage="centre" />)
    expect(container.firstElementChild?.className).toBe('arcade-dos')
  })
})

describe('les fentes du dos de la boîte', () => {
  it('pose le fond en premier enfant, caché aux lecteurs et marqué sur le gabarit', () => {
    const { container } = render(<DosDeBoite id="TBP-006" fond={<canvas data-testid="matiere" />} />)
    const dos = container.firstElementChild!
    const fond = dos.firstElementChild!
    expect(fond).toHaveClass('arcade-dos-fond')
    expect(fond).toHaveAttribute('aria-hidden', 'true')
    expect(fond).toContainElement(screen.getByTestId('matiere'))
    expect(dos).toHaveClass('arcade-dos--avec-fond')
  })

  it("pose l'affiche en tête du corps, avant le numéro", () => {
    const { container } = render(<DosDeBoite id="TBP-006" affiche={<div data-testid="objet" />} />)
    const corps = container.querySelector('.arcade-dos-corps')!
    expect(corps.firstElementChild).toHaveClass('arcade-dos-affiche')
    expect(corps.firstElementChild).toContainElement(screen.getByTestId('objet'))
    expect(corps.children[1]).toHaveClass('arcade-dos-meta')
  })

  it("laisse lisible une affiche qui dit autre chose que le titre", () => {
    const { container } = render(<DosDeBoite id="TBP-006" affiche={<p>Le score de la veille</p>} />)
    expect(container.querySelector('.arcade-dos-affiche')).not.toHaveAttribute('aria-hidden')
  })

  it("cache d'office une affiche qui ne fait que répéter le titre du catalogue", () => {
    const titre = fiche('TBP-006').title
    const { container } = render(
      <DosDeBoite
        id="TBP-006"
        affiche={
          <p>
            <span>{titre.slice(0, 3).toLowerCase()}</span>
            {titre.slice(3)}
          </p>
        }
      />,
    )
    expect(container.querySelector('.arcade-dos-affiche')).toHaveAttribute('aria-hidden', 'true')
  })

  it('remplace le contenu du h1, jamais le h1 : le catalogue reste son nom', () => {
    const f = fiche('TBP-001')
    render(<DosDeBoite id="TBP-001" titre={<svg data-testid="craie" />} />)
    const h1 = screen.getByRole('heading', { level: 1 })
    expect(h1).toHaveClass('arcade-dos-titre')
    expect(h1).toHaveAccessibleName(f.title)
    expect(h1).toContainElement(screen.getByTestId('craie'))
    expect(h1).not.toHaveTextContent(f.title)
  })

  it.each(['bas', 'plein'] as const)("traduit l'ancrage %s en une classe du gabarit", (ancrage) => {
    const { container } = render(<DosDeBoite id="TBP-006" ancrage={ancrage} />)
    expect(container.firstElementChild).toHaveClass(`arcade-dos--${ancrage}`)
  })
})

describe("le son d'arrivée", () => {
  const espion = vi.mocked(deverrouiller)

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("n'est pas appelé tant que personne n'a touché l'écran", () => {
    const surArrivee = vi.fn()
    render(<DosDeBoite id="TBP-006" surArrivee={surArrivee} />)
    expect(surArrivee).not.toHaveBeenCalled()
  })

  it('est appelé au premier geste, après le déverrouillage', () => {
    const surArrivee = vi.fn()
    render(<DosDeBoite id="TBP-006" surArrivee={surArrivee} />)
    espion.mockClear()
    fireEvent.keyDown(window, { key: 'a' })
    expect(surArrivee).toHaveBeenCalledOnce()
    expect(espion).toHaveBeenCalled()
    expect(espion.mock.invocationCallOrder.at(-1)!).toBeLessThan(surArrivee.mock.invocationCallOrder[0])
  })

  /* Un doigt posé n'ouvre pas le son : au sens de la norme HTML, seuls
     `touchend` et `pointerup` donnent le droit sur tactile. Appeler plus tôt,
     c'est jouer dans un contexte qui dort, et griller l'unique appel. */
  it('attend que le doigt se lève', () => {
    const surArrivee = vi.fn()
    render(<DosDeBoite id="TBP-006" surArrivee={surArrivee} />)
    fireEvent.touchStart(window)
    fireEvent.pointerDown(window)
    expect(surArrivee).not.toHaveBeenCalled()
    fireEvent.touchEnd(window)
    expect(surArrivee).toHaveBeenCalledOnce()
  })

  it('répond à la souris dès le bouton enfoncé', () => {
    const surArrivee = vi.fn()
    render(<DosDeBoite id="TBP-006" surArrivee={surArrivee} />)
    fireEvent.mouseDown(window)
    expect(surArrivee).toHaveBeenCalledOnce()
  })

  /* Le doigt qui fait défiler la page lève aussi un `touchend`, sans donner le
     droit au son. */
  it("attend un geste qui ouvre vraiment le son quand le navigateur sait le dire", () => {
    const surArrivee = vi.fn()
    const activation = { isActive: false }
    vi.stubGlobal('navigator', { ...navigator, userActivation: activation })
    render(<DosDeBoite id="TBP-006" surArrivee={surArrivee} />)
    fireEvent.touchEnd(window)
    expect(surArrivee).not.toHaveBeenCalled()
    activation.isActive = true
    fireEvent.pointerUp(window)
    expect(surArrivee).toHaveBeenCalledOnce()
  })

  it('ne rejoue jamais, quels que soient les gestes et les rendus suivants', () => {
    const surArrivee = vi.fn()
    const { rerender } = render(
      <StrictMode>
        <DosDeBoite id="TBP-006" surArrivee={surArrivee} />
      </StrictMode>,
    )
    fireEvent.mouseDown(window)
    fireEvent.pointerUp(window)
    fireEvent.touchEnd(window)
    fireEvent.keyDown(window, { key: 'a' })
    rerender(
      <StrictMode>
        <DosDeBoite id="TBP-006" surArrivee={surArrivee} />
      </StrictMode>,
    )
    fireEvent.mouseDown(window)
    expect(surArrivee).toHaveBeenCalledOnce()
  })

  it('appelle la dernière version reçue, sans réécouter à chaque rendu', () => {
    const ancienne = vi.fn()
    const nouvelle = vi.fn()
    const { rerender } = render(<DosDeBoite id="TBP-006" surArrivee={ancienne} />)
    rerender(<DosDeBoite id="TBP-006" surArrivee={nouvelle} />)
    fireEvent.mouseDown(window)
    expect(ancienne).not.toHaveBeenCalled()
    expect(nouvelle).toHaveBeenCalledOnce()
  })

  it('se tait une fois le dos de la boîte démonté', () => {
    const surArrivee = vi.fn()
    const { unmount } = render(<DosDeBoite id="TBP-006" surArrivee={surArrivee} />)
    unmount()
    fireEvent.mouseDown(window)
    expect(surArrivee).not.toHaveBeenCalled()
  })

  it("n'ouvre rien quand le jeu n'a pas demandé de son d'arrivée", () => {
    // Le bouton de son pose sa propre amorce : on la consomme d'abord.
    const { unmount } = render(<DosDeBoite id="TBP-006" />)
    fireEvent.pointerDown(window)
    unmount()
    render(<DosDeBoite id="TBP-006" />)
    espion.mockClear()
    fireEvent.mouseDown(window)
    fireEvent.pointerUp(window)
    expect(espion).not.toHaveBeenCalled()
  })
})
