/**
 * Petite fonderie de sons synthétisés à la volée — zéro fichier, zéro requête.
 * L'idée est de retrouver les bips secs des menus de l'époque : ondes carrées
 * ou triangulaires, enveloppe courte, un poil de réverb via un delay.
 */

import { bus, deverrouiller, lireVolume } from '@tombp/arcade'

let ctx: AudioContext | null = null
let master: GainNode | null = null

/**
 * La coupure survit à la visite — et elle est **la même** qu'au jeu.
 *
 * Le hub portait sa propre clé pour les bruitages, à côté de celle de la
 * musique ; le paquet n'en a qu'une, `tombp.volume`, et zéro veut dire coupé.
 * On la lit à chaque son plutôt que de la mettre en cache : c'est le seul
 * moyen pour que le bouton « M », la barre du haut et l'écran d'un jeu ne se
 * contredisent jamais.
 */
function coupe(): boolean {
  return lireVolume() <= 0
}

/**
 * Le hub joue sur **le bus du paquet** : un seul contexte audio pour la page,
 * et le niveau réglé dans la barre du haut s'applique aux bips comme à la
 * musique. Avant, le hub ouvrait son propre contexte, qui ne connaissait que
 * « coupé » ou « pas coupé ». Le contexte n'existe qu'après le premier geste :
 * `deverrouiller()` est appelé depuis le son lui-même, donc depuis le geste.
 */
function ensure(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const ac = deverrouiller()
  if (!ac) return null
  if (ctx !== ac) {
    ctx = ac
    master = ac.createGain()
    // Le bus porte déjà le plafond et le volume ; on rehausse un peu les bips,
    // qui sont plus courts que les bruitages des jeux.
    master.gain.value = 1.6
    master.connect(bus() ?? ac.destination)
  }
  return ctx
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
  if (!ac || !master || coupe()) return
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

/**
 * Le démarrage : une nappe grave qui gonfle, puis un accord cristallin qui
 * s'ouvre au moment où le logo se forme — le souvenir d'une console qu'on
 * allume, sans en copier une.
 */
export function sfxBoot() {
  tone({ freq: 55, to: 110, duration: 1.1, type: 'sine', gain: 0.32 })
  tone({ freq: 110, to: 220, duration: 1.0, type: 'triangle', gain: 0.1, delay: 0.05 })
  for (const [i, f] of [523.25, 783.99, 987.77, 1318.5].entries()) {
    tone({ freq: f, duration: 1.3 - i * 0.12, type: 'triangle', gain: 0.13, delay: 0.62 + i * 0.045 })
  }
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

/** Le disque qui prend sa vitesse dans le lecteur : un ronronnement qui monte, deux tics de tête. */
export function sfxDisque() {
  tone({ freq: 70, to: 210, duration: 0.7, type: 'triangle', gain: 0.18 })
  tone({ freq: 2400, duration: 0.02, type: 'square', gain: 0.08, delay: 0.18 })
  tone({ freq: 2100, duration: 0.02, type: 'square', gain: 0.08, delay: 0.32 })
}

/** Le curseur qui passe d'une ligne de menu à l'autre : un tic sec et bas. */
export const sfxCurseur = () => tone({ freq: 1320, duration: 0.025, type: 'square', gain: 0.12 })

/** Un voile qui s'ouvre (recherche, options) : deux notes qui montent. */
export function sfxOuvre() {
  tone({ freq: 440, to: 660, duration: 0.07, type: 'triangle', gain: 0.22 })
  tone({ freq: 880, duration: 0.08, type: 'square', gain: 0.12, delay: 0.05 })
}

/** Et qui se referme : les mêmes, qui descendent. */
export function sfxFerme() {
  tone({ freq: 660, to: 440, duration: 0.07, type: 'triangle', gain: 0.2 })
  tone({ freq: 330, duration: 0.06, type: 'square', gain: 0.1, delay: 0.05 })
}

/** Une option basculée : aiguë pour « oui », grave pour « non ». */
export const sfxOption = (oui: boolean) =>
  tone({ freq: oui ? 988 : 494, duration: 0.07, type: 'square', gain: 0.2 })
