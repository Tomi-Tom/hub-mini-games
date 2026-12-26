import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Ce que la feuille promet au jeu. jsdom ne calcule ni `var()`, ni `clamp()` :
 * on lit donc le texte de la règle, et le rendu réel se vérifie au navigateur.
 */
const CSS = readFileSync(join(process.cwd(), 'src/arcade.css'), 'utf8')
  // Sous Windows, git rend le fichier en CRLF et la recherche par lignes échouait.
  .replace(/\r\n/g, '\n')
  .replace(/\/\*[\s\S]*?\*\//g, '')

/** Le corps de la seule règle qui porte exactement ce sélecteur. */
function regle(selecteur: string): string {
  const debut = CSS.indexOf(`\n${selecteur} {`)
  expect(debut, `règle introuvable : ${selecteur}`).toBeGreaterThanOrEqual(0)
  const ouvre = CSS.indexOf('{', debut)
  return CSS.slice(ouvre + 1, CSS.indexOf('}', ouvre))
}

describe('les jetons que le paquet lit', () => {
  it.each(['--arcade-titre-police', '--arcade-titre-taille', '--arcade-largeur', '--arcade-fin-fond'])(
    "n'écrit jamais %s : il appartient au jeu",
    (jeton) => {
      expect(CSS).not.toMatch(new RegExp(`${jeton}\\s*:`))
    },
  )

  it('lit la taille du titre, avec la valeur de la 0.1.2 en repli', () => {
    expect(regle('.arcade-dos-titre')).toContain(
      'font-size: var(--arcade-titre-taille, clamp(1.9rem, 7vw, 3.4rem));',
    )
  })

  it('lit la largeur de la colonne, avec la valeur de la 0.1.2 en repli', () => {
    expect(regle('.arcade-dos-corps')).toContain('max-width: var(--arcade-largeur, 62ch);')
  })

  /* À spécificité nulle : Tartotom pose `h1, h2, h3 { font-family }`, et le repli
     `inherit` en `.arcade-dos-titre` aurait passé devant sa règle sans qu'il ait
     rien demandé. */
  it('lit la police du titre sans peser contre les règles déjà posées par un jeu', () => {
    expect(regle(':where(.arcade-dos-titre)')).toContain(
      'font-family: var(--arcade-titre-police, inherit);',
    )
    expect(regle('.arcade-dos-titre')).not.toContain('font-family')
  })
})

describe('le fond de la fin', () => {
  it("se lit dans un jeton, sans aucune couleur écrite ici", () => {
    expect(regle('.arcade-fin')).toContain('background: var(--arcade-fin-fond);')
  })

  /* Sans repli, un jeton absent laisse le fond transparent : le jeu passé en 0.2
     sans rien déclarer garde la fin qu'il avait en 0.1. */
  it("reste transparent chez le jeu qui n'a rien déclaré", () => {
    expect(regle('.arcade-fin')).not.toMatch(/background:\s*var\(--arcade-fin-fond,/)
  })
})

describe('les fentes', () => {
  it('ne laissent jamais le fond et le décor capter le pointeur', () => {
    for (const r of [regle('.arcade-dos-fond,\n.arcade-fin-decor')]) {
      expect(r).toContain('pointer-events: none;')
      expect(r).toContain('position: absolute;')
      expect(r).toContain('inset: 0;')
    }
  })

  it("n'imposent pas de contexte de position au gabarit sans fente", () => {
    expect(regle('.arcade-dos')).not.toContain('position:')
    expect(regle('.arcade-fin')).not.toContain('position:')
  })

  it("posent l'ancrage bas et l'ancrage plein", () => {
    expect(regle('.arcade-dos--bas .arcade-dos-corps')).toContain('align-self: end;')
    expect(regle('.arcade-dos--plein .arcade-dos-corps')).toContain('align-self: stretch;')
  })
})
