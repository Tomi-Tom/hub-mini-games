/**
 * Petite fonderie de sons synthétisés à la volée — zéro fichier, zéro requête.
 * L'idée est de retrouver les bips secs des menus de l'époque : ondes carrées
 * ou triangulaires, enveloppe courte, un poil de réverb via un delay.
 */

let ctx: AudioContext | null = null
let master: GainNode | null = null

/**
 * La coupure survit à la visite.
 *
 * Couper le son est une décision, pas un réglage de passage : quelqu'un qui l'a
 * coupé une fois — parce qu'il est au bureau, ou que ça le dérange — n'a pas à
 * recommencer à chaque retour. Le volume de la musique se retient déjà de son
 * côté ; il n'y avait aucune raison que les bips fassent exception.
 *
 * Le stockage est entouré parce qu'il jette en navigation privée sur certains
 * navigateurs. Un hub qui refuse de s'afficher parce qu'il n'a pas pu lire une
 * préférence de son serait un mauvais échange.
 */
const CLE_COUPURE = 'tombp.arcade.coupure'

function lireCoupure(): boolean {
  try {
    return globalThis.localStorage?.getItem(CLE_COUPURE) === '1'
  } catch {
    return false
  }
}

let muted = lireCoupure()

function ensure(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ctx = new Ctor()
    master = ctx.createGain()
    master.gain.value = 0.32
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

export function setMuted(next: boolean) {
  muted = next
  if (master && ctx) master.gain.setTargetAtTime(next ? 0 : 0.32, ctx.currentTime, 0.02)
  try {
    globalThis.localStorage?.setItem(CLE_COUPURE, next ? '1' : '0')
  } catch {
    // Tant pis : le son reste coupé pour cette visite, et c'est tout ce que
    // l'utilisateur a demandé à l'instant.
  }
}

export function isMuted() {
  return muted
}

interface ToneOptions {
  freq: number
  /** Fréquence d'arrivée du glissando, si on en veut un */
  to?: number
  duration?: number
  type?: OscillatorType
  gain?: number
  delay?: number
}

function tone({ freq, to, duration = 0.09, type = 'square', gain = 0.5, delay = 0 }: ToneOptions) {
  const ac = ensure()
  if (!ac || !master || muted) return
  const t0 = ac.currentTime + delay

  const osc = ac.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + duration)

  const env = ac.createGain()
  env.gain.setValueAtTime(0.0001, t0)
  env.gain.exponentialRampToValueAtTime(gain, t0 + 0.008)
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)

  // Un filtre passe-bas doux pour éviter que le carré ne pique les oreilles.
  const lp = ac.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 4200

  osc.connect(env).connect(lp).connect(master)
  osc.start(t0)
  osc.stop(t0 + duration + 0.05)
}

/** Navigation gauche/droite dans le rack. */
export const sfxMove = () => tone({ freq: 660, to: 880, duration: 0.06, type: 'square', gain: 0.25 })

/** Butée / action impossible. */
export const sfxDeny = () => tone({ freq: 180, to: 110, duration: 0.16, type: 'sawtooth', gain: 0.22 })

/** Validation — petit arpège montant. */
export function sfxConfirm() {
  tone({ freq: 523, duration: 0.07, type: 'square', gain: 0.28 })
  tone({ freq: 784, duration: 0.07, type: 'square', gain: 0.26, delay: 0.06 })
  tone({ freq: 1046, duration: 0.18, type: 'triangle', gain: 0.3, delay: 0.12 })
}

/** Le "whoosh" de fin de boot, quand le logo se déchire. */
export function sfxBoot() {
  tone({ freq: 90, to: 1200, duration: 0.9, type: 'sine', gain: 0.3 })
  tone({ freq: 1400, to: 300, duration: 1.1, type: 'triangle', gain: 0.12, delay: 0.1 })
}

/** Le lancement du jeu : on quitte le hub. */
export function sfxLaunch() {
  tone({ freq: 300, to: 1800, duration: 0.5, type: 'sawtooth', gain: 0.2 })
  tone({ freq: 1046, duration: 0.4, type: 'triangle', gain: 0.28, delay: 0.18 })
}

/** L'extinction du tube : le souffle qui descend, puis le clac du relais. */
export function sfxPowerDown() {
  tone({ freq: 1600, to: 60, duration: 0.5, type: 'sawtooth', gain: 0.16 })
  tone({ freq: 620, to: 40, duration: 0.42, type: 'sine', gain: 0.2, delay: 0.04 })
  tone({ freq: 90, to: 45, duration: 0.12, type: 'square', gain: 0.26, delay: 0.42 })
}

/** La pièce qui tombe dans la fente, sur l'écran d'accueil. */
export function sfxCoin() {
  tone({ freq: 988, duration: 0.05, type: 'square', gain: 0.3 })
  tone({ freq: 1319, duration: 0.16, type: 'square', gain: 0.28, delay: 0.05 })
  tone({ freq: 1976, duration: 0.22, type: 'triangle', gain: 0.2, delay: 0.14 })
}

/** La cartouche qui s'enfonce dans son logement. */
export function sfxCartridge() {
  // Le frottement du plastique dans le rail.
  tone({ freq: 220, to: 90, duration: 0.42, type: 'sawtooth', gain: 0.12 })
  // Puis le claquement sec du connecteur qui touche le fond.
  tone({ freq: 140, to: 55, duration: 0.2, type: 'square', gain: 0.34, delay: 0.44 })
  tone({ freq: 70, to: 40, duration: 0.3, type: 'sine', gain: 0.4, delay: 0.46 })
}
