import { describe, expect, it } from 'vitest'

import type { Game } from '../data/games'
import { appliquerConfig } from './rack'

const jeu = (id: string): Game => ({
  id, title: id, subtitle: '', genre: '', players: '', year: '',
  url: null, repo: null, status: 'live', blurb: '', stats: [],
  faits: { duree: '', ensemble: '', commande: 'les deux' },
  palette: { ink: '#000', base: '#000', glow: '#000', accent: '#000' },
  art: 'none',
})

const RACK = [jeu('A'), jeu('B'), jeu('C')]
const ids = (jeux: readonly Game[]) => jeux.map((j) => j.id)

describe('la configuration du rack', () => {
  it('laisse tout en place sans configuration', () => {
    expect(ids(appliquerConfig(RACK, null))).toEqual(['A', 'B', 'C'])
    expect(ids(appliquerConfig(RACK, {}))).toEqual(['A', 'B', 'C'])
  })

  it('retire un jeu marqué inactif', () => {
    expect(ids(appliquerConfig(RACK, { jeux: { B: { actif: false } } }))).toEqual(['A', 'C'])
  })

  it('affiche un jeu absent du fichier', () => {
    // La règle qui évite de chercher longtemps : ajouter une cartouche dans
    // games.ts ne doit pas la faire disparaître parce qu'on a oublié de la
    // déclarer ici.
    expect(ids(appliquerConfig(RACK, { jeux: { A: { actif: true } } }))).toEqual(['A', 'B', 'C'])
  })

  it('réordonne selon `ordre`', () => {
    const config = { jeux: { A: { ordre: 3 }, B: { ordre: 1 }, C: { ordre: 2 } } }
    expect(ids(appliquerConfig(RACK, config))).toEqual(['B', 'C', 'A'])
  })

  it('range les jeux sans ordre après les autres, dans l’ordre d’origine', () => {
    expect(ids(appliquerConfig(RACK, { jeux: { C: { ordre: 1 } } }))).toEqual(['C', 'A', 'B'])
  })

  it('rend le rack complet quand la configuration masquerait tout', () => {
    // Un rack vide se lit comme une panne, jamais comme un réglage — et c'est
    // presque toujours une faute de frappe.
    const rien = { jeux: { A: { actif: false }, B: { actif: false }, C: { actif: false } } }
    expect(ids(appliquerConfig(RACK, rien))).toEqual(['A', 'B', 'C'])
  })

  it('ignore une configuration de la mauvaise forme sans jeter', () => {
    for (const casse of [{ jeux: null }, { jeux: 'oui' }, { autre: 1 }] as unknown[]) {
      expect(ids(appliquerConfig(RACK, casse as never))).toEqual(['A', 'B', 'C'])
    }
  })

  it('ignore un ordre qui n’est pas un nombre utilisable', () => {
    const config = { jeux: { A: { ordre: Number.NaN }, B: { ordre: 1 } } }
    expect(ids(appliquerConfig(RACK, config as never))).toEqual(['B', 'A', 'C'])
  })

  it('ne modifie pas la liste qu’on lui donne', () => {
    const copie = [...RACK]
    appliquerConfig(RACK, { jeux: { A: { ordre: 9 } } })
    expect(RACK).toEqual(copie)
  })
})
