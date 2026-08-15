/**
 * La recherche du rack.
 *
 * Ce qui se teste ici n'est pas « est-ce que ça filtre » — n'importe quel
 * `includes` filtre. C'est le **classement** : la première ligne de résultats
 * est la seule que les gens lisent, et si elle est mauvaise, chercher est plus
 * lent que faire défiler.
 */

import { describe, expect, it } from 'vitest'

import { GAMES } from '../data/games'
import { fold, scoreGame, searchGames } from './search'

const titles = (query: string) => searchGames(GAMES, query).map((game) => game.title)

describe('fold', () => {
  it('dépouille les accents et la casse', () => {
    expect(fold('DÉS')).toBe('des')
    expect(fold('  Déduction   Duel ')).toBe('deduction duel')
  })
})

describe('searchGames', () => {
  it('rend tout le rack quand la requête est vide', () => {
    expect(searchGames(GAMES, '')).toHaveLength(GAMES.length)
    expect(searchGames(GAMES, '   ')).toHaveLength(GAMES.length)
  })

  it('trouve un jeu par son titre, même partiel', () => {
    expect(titles('yams')[0]).toBe('YAMSTOM')
    expect(titles('motus')[0]).toBe('MOTUSTOM')
  })

  it('trouve sans accent ce qui en porte', () => {
    // « dés » est dans le genre de Yamstom et de Lutom : taper sans accent
    // doit donner la même chose, sinon la recherche punit qui tape vite.
    expect(titles('des')).toContain('YAMSTOM')
    expect(titles('dés')).toEqual(titles('des'))
  })

  it('classe le titre avant le pitch', () => {
    // Plusieurs jeux mentionnent les cartes dans leur texte ; celui qui les a
    // dans son genre doit passer devant.
    const found = titles('cartes')
    expect(found[0]).toBe('BELOTOM')
  })

  it('cherche aussi dans le genre et le nombre de joueurs', () => {
    expect(titles('lettres')).toContain('MOTUSTOM')
    expect(titles('4 joueurs')).toContain('BELOTOM')
  })

  it('exige que chaque mot de la requête soit trouvé', () => {
    // « yams » seul remonte Yamstom ; « yams belote » ne remonte rien, aucun
    // jeu ne portant les deux.
    expect(titles('yams')).not.toHaveLength(0)
    expect(titles('yams belote')).toHaveLength(0)
  })

  it('rend une liste vide plutôt que tout le rack quand rien ne colle', () => {
    expect(titles('xyzzy')).toEqual([])
  })

  it('trouve un jeu par son identifiant de disque', () => {
    expect(titles('TBP-007')[0]).toBe('MOTUSTOM')
  })
})

describe('scoreGame', () => {
  it('note zéro quand un mot manque', () => {
    const yams = GAMES.find((game) => game.title === 'YAMSTOM')
    expect(yams).toBeDefined()
    if (yams === undefined) return
    expect(scoreGame(yams, 'yams')).toBeGreaterThan(0)
    expect(scoreGame(yams, 'yams introuvable')).toBe(0)
  })

  it('note plus haut un mot en début de champ', () => {
    const belotom = GAMES.find((game) => game.title === 'BELOTOM')
    const bataillotom = GAMES.find((game) => game.title === 'BATAILLOTOM')
    expect(belotom).toBeDefined()
    expect(bataillotom).toBeDefined()
    if (belotom === undefined || bataillotom === undefined) return
    // « belot » ouvre le titre de Belotom : il doit primer sur toute mention
    // du mot ailleurs.
    expect(scoreGame(belotom, 'belot')).toBeGreaterThan(scoreGame(bataillotom, 'belot'))
  })
})
