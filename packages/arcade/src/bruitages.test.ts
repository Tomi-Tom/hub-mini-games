import { describe, expect, it } from 'vitest'
import { ContexteAudioFactice } from './test/setup.js'
import { bruitages, deverrouiller } from './bruitages.js'
import { ecrireVolume } from './volume.js'

/**
 * Ce qu'un test de bruitage peut honnêtement affirmer : qu'un son a été
 * *demandé*, et qu'il ne l'est pas quand le son est coupé.
 */
describe('les quatre bruitages du cadre', () => {
  it("ne crée aucun nœud tant que rien n'a débloqué le contexte", () => {
    bruitages.clic()
    expect(ContexteAudioFactice.noeudsCrees).toBe(0)
  })

  it('crée des nœuds une fois le contexte débloqué', () => {
    deverrouiller()
    ContexteAudioFactice.noeudsCrees = 0
    bruitages.clic()
    expect(ContexteAudioFactice.noeudsCrees).toBeGreaterThan(0)
  })

  it('reste muet à volume nul, sans jeter', () => {
    ecrireVolume(0)
    deverrouiller()
    ContexteAudioFactice.noeudsCrees = 0
    bruitages.clic()
    bruitages.claque()
    bruitages.cloche()
    bruitages.verdict('gagne')
    expect(ContexteAudioFactice.noeudsCrees).toBe(0)
  })

  it('donne au verdict une couleur pour gagné et une pour perdu', () => {
    ecrireVolume(0.5)
    deverrouiller()
    ContexteAudioFactice.noeudsCrees = 0
    bruitages.verdict('gagne')
    const gagne = ContexteAudioFactice.noeudsCrees
    ContexteAudioFactice.noeudsCrees = 0
    bruitages.verdict('perdu')
    expect(gagne).toBeGreaterThan(0)
    expect(ContexteAudioFactice.noeudsCrees).toBeGreaterThan(0)
  })

  it("ne jette pas quand il n'y a pas d'AudioContext du tout", () => {
    const vrai = globalThis.AudioContext
    // @ts-expect-error on retire volontairement le constructeur
    delete globalThis.AudioContext
    expect(() => bruitages.clic()).not.toThrow()
    globalThis.AudioContext = vrai
  })
})
