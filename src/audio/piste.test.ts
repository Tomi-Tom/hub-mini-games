/**
 * Ce qu'on peut vérifier d'une musique sans l'écouter.
 *
 * Pas grand-chose côté musique — c'est un fichier, il sonne comme il sonne — mais
 * beaucoup côté plomberie, et c'est là que sont les vrais bugs : un mauvais
 * format servi à un navigateur qui ne sait pas le lire, ou une longueur de
 * boucle fausse, qui met un trou dans le morceau toutes les 72 secondes.
 *
 * Les tests tournent sous Node, sans DOM : `choisirSource` et `ordreDEssai`
 * reçoivent donc leur `canPlayType` en paramètre, ce pour quoi elles sont pures.
 */

import { describe, expect, it } from 'vitest'
import { LONGUEUR_BOUCLE, SOURCES, choisirSource, ordreDEssai } from './piste'
import { VOLUME_DEFAUT, gainDepuisVolume } from './moteur'

/** Les verdicts que rendent les vrais navigateurs, par format. */
const CHROME = (mime: string) => (mime.includes('opus') ? 'probably' : 'probably')
const SAFARI_ANCIEN = (mime: string) => (mime.includes('opus') ? '' : 'maybe')
const AVEUGLE = () => ''

describe('la boucle', () => {
  it('dure exactement la période mesurée sur le morceau', () => {
    // 3 168 000 trames à 44,1 kHz : la période exacte du module tracker.
    expect(LONGUEUR_BOUCLE).toBeCloseTo(71.836734, 5)
  })

  it('ne dépend pas de la durée annoncée par le décodeur', () => {
    // Le fichier Opus annonce 71,843 s (bourrage de fin) : si la constante
    // suivait le décodeur, on entendrait 6 ms de silence à chaque tour.
    expect(LONGUEUR_BOUCLE).toBeLessThan(71.8432)
  })
})

describe('le choix du format', () => {
  it('préfère l’Opus quand le navigateur sait le lire', () => {
    expect(choisirSource(CHROME).url).toMatch(/\.opus$/)
  })

  it('bascule sur l’AAC pour un Safari qui ignore l’Ogg', () => {
    expect(choisirSource(SAFARI_ANCIEN).url).toMatch(/\.m4a$/)
  })

  it('tente quand même quelque chose si canPlayType ne promet rien', () => {
    // canPlayType est pessimiste sur plusieurs navigateurs : ne rien télécharger
    // parce qu'il a répondu « » serait une panne auto-infligée.
    expect(SOURCES).toContain(choisirSource(AVEUGLE))
  })

  it('garde tous les formats en repli, sans doublon', () => {
    for (const peutLire of [CHROME, SAFARI_ANCIEN, AVEUGLE]) {
      const ordre = ordreDEssai(peutLire)
      expect(ordre).toHaveLength(SOURCES.length)
      expect(new Set(ordre).size).toBe(SOURCES.length)
    }
  })

  it('essaie le format retenu en premier', () => {
    expect(ordreDEssai(SAFARI_ANCIEN)[0].url).toMatch(/\.m4a$/)
  })
})

describe('la courbe de volume', () => {
  it('va bien de zéro à un', () => {
    expect(gainDepuisVolume(0)).toBe(0)
    expect(gainDepuisVolume(1)).toBe(1)
  })

  it('est monotone', () => {
    for (let v = 0; v < 1; v += 0.05) {
      expect(gainDepuisVolume(v + 0.05)).toBeGreaterThan(gainDepuisVolume(v))
    }
  })

  it('borne les valeurs aberrantes plutôt que de rendre NaN', () => {
    expect(gainDepuisVolume(-1)).toBe(0)
    expect(gainDepuisVolume(4)).toBe(1)
    expect(gainDepuisVolume(Number.NaN)).toBe(0)
  })

  it('démarre bas, mais pas inaudible', () => {
    // Le fond sonore de départ doit s'entendre sans couvrir les bruitages :
    // entre −18 et −9 dB sous le niveau du fichier, qui est déjà masterisé bas.
    const g = gainDepuisVolume(VOLUME_DEFAUT)
    expect(g).toBeGreaterThan(0.125)
    expect(g).toBeLessThan(0.36)
  })
})
