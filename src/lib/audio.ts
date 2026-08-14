/**
 * Petite fonderie de sons synthétisés à la volée — zéro fichier, zéro requête.
 * L'idée est de retrouver les bips secs des menus de l'époque : ondes carrées
 * ou triangulaires, enveloppe courte, un poil de réverb via un delay.
 */

let ctx: AudioContext | null = null
let master: GainNode | null = null
let muted = false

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
