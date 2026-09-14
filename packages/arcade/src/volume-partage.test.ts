/**
 * @vitest-environment jsdom
 * @vitest-environment-options { "url": "https://arcade.tombp.fr/" }
 */
import { describe, expect, it } from 'vitest'
import { CLE_VOLUME, ecrireVolume, lireVolume } from './volume.js'

/**
 * Le réglage traverse-t-il les onze origines ?
 *
 * Rythmotom l'a prouvé en production : `localStorage` est cloisonné par
 * origine, et la collection en compte douze — `arcade.tombp.fr` et onze
 * sous-domaines. Couper le son au hub ne coupait rien dans les jeux, et
 * réciproquement. La promesse de la tâche 3.2 — « une seule clé, partagée par
 * le hub et les jeux » — était vraie dans le code et fausse dans le navigateur.
 *
 * Ce fichier s'exécute sous `https://arcade.tombp.fr/` pour que le cookie de
 * `.tombp.fr` soit seulement acceptable : sous `localhost`, le navigateur le
 * refuse, et le test ne prouverait rien.
 */

function cookieBrut(): string {
  return document.cookie
}

/** Ce que voit une *autre* origine de la collection : plus de stockage local. */
function changerDOrigine(): void {
  window.localStorage.clear()
}

describe('le réglage de son, à travers les onze origines', () => {
  it('le pose dans un cookie et non dans le seul stockage de son origine', () => {
    ecrireVolume(0.123)
    expect(cookieBrut()).toContain(`${CLE_VOLUME}=0.123`)
  })

  it("le retrouve depuis un jeu, là où le stockage de l'origine est vide", () => {
    ecrireVolume(0.123)
    changerDOrigine()
    expect(window.localStorage.getItem(CLE_VOLUME)).toBeNull()
    expect(lireVolume()).toBeCloseTo(0.123, 3)
  })

  it("laisse la coupure franchir le sous-domaine, ce qui est toute la question", () => {
    ecrireVolume(0)
    changerDOrigine()
    expect(lireVolume()).toBe(0)
  })

  it("fait primer le cookie sur un stockage d'origine resté en arrière", () => {
    ecrireVolume(0)
    window.localStorage.setItem(CLE_VOLUME, '0.900')
    expect(lireVolume()).toBe(0)
  })
})
