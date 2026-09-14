import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CLE_VOLUME, VOLUME_DEFAUT, lireVolume, useVolume } from './volume.js'

describe('le réglage de son partagé', () => {
  it("démarre bas, parce qu'on vient jouer et pas écouter", () => {
    expect(lireVolume()).toBe(VOLUME_DEFAUT)
    expect(VOLUME_DEFAUT).toBeLessThanOrEqual(0.5)
  })

  it('retient le réglage sous une seule clé, partagée par le hub et les jeux', () => {
    const { result } = renderHook(() => useVolume())
    act(() => result.current.regler(0.8))
    expect(window.localStorage.getItem(CLE_VOLUME)).toBe('0.800')
    expect(result.current.volume).toBe(0.8)
    expect(result.current.coupe).toBe(false)
  })

  it('coupe, puis rétablit le dernier volume non nul', () => {
    const { result } = renderHook(() => useVolume())
    act(() => result.current.regler(0.7))
    act(() => result.current.basculer())
    expect(result.current.volume).toBe(0)
    expect(result.current.coupe).toBe(true)
    act(() => result.current.basculer())
    expect(result.current.volume).toBe(0.7)
  })

  /*
   * Deux visiteurs, donc deux tests, depuis que la reprise écrit aussi le
   * cookie partagé : les enchaîner dans le même `it` ferait relire au second le
   * réglage que le premier vient de poser, et l'échec parlerait de la migration
   * alors qu'il parlerait du cookie.
   */
  it("reprend l'ancienne clé de volume du hub", () => {
    window.localStorage.setItem('tombp.arcade.volume', '0.620')
    expect(lireVolume()).toBeCloseTo(0.62, 3)
  })

  it("reprend l'ancienne coupure du hub, qui l'emporte sur le volume", () => {
    window.localStorage.setItem('tombp.arcade.volume', '0.620')
    window.localStorage.setItem('tombp.arcade.coupure', '1')
    expect(lireVolume()).toBe(0)
  })

  it('prévient les autres composants du même onglet', () => {
    const a = renderHook(() => useVolume())
    const b = renderHook(() => useVolume())
    act(() => a.result.current.regler(0.25))
    expect(b.result.current.volume).toBe(0.25)
  })

  it('ne casse pas quand le stockage jette', () => {
    const vrai = window.localStorage.getItem
    window.localStorage.getItem = () => {
      throw new Error('navigation privée')
    }
    expect(lireVolume()).toBe(VOLUME_DEFAUT)
    window.localStorage.getItem = vrai
  })
})
