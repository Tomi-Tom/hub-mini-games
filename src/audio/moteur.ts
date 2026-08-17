/**
 * Le moteur audio de la musique : contexte, chaîne maître, persistance du volume.
 *
 * Ce fichier ne connaît **ni la piste ni sa provenance**. Il sait ouvrir un
 * contexte au bon moment, tenir un volume qui survit à la visite, et se taire
 * quand l'onglet passe derrière. La piste elle-même est dans `piste.ts`.
 *
 * Deux choix qui méritent un mot :
 * — `latencyHint: 'playback'`, parce qu'une musique de fond n'a aucun besoin de
 *   latence basse et qu'un tampon plus large coûte moins de processeur ;
 * — la chaîne est **volontairement nue** — pas de compresseur, pas d'écrêteur.
 *   La piste est un fichier déjà masterisé (crête vraie à −1 dBFS) : lui coller
 *   un compresseur ne « produirait » rien, ça ne ferait que la faire pomper.
 *   Les bruitages du hub vivent de leur côté, dans `src/lib/audio.ts`, et ne
 *   passent donc pas par ici.
 */

// ─── Le contexte et la chaîne maître ────────────────────────────────────────

let ctx: AudioContext | null = null
let busMusiqueNoeud: GainNode | null = null
let gainMaitre: GainNode | null = null
let gainVeille: GainNode | null = null
let analyseurNoeud: AnalyserNode | null = null

/** Volume de départ, **bas** : on vient jouer, pas écouter. */
export const VOLUME_DEFAUT = 0.35

const CLE_STOCKAGE = 'tombp.arcade.volume'

let volumeCourant = lireVolumeStocke()

/**
 * Le stockage peut lever (Safari en navigation privée, iframe cloisonnée). Une
 * musique qui refuse de démarrer parce que `localStorage` a toussé serait un
 * très mauvais échange.
 */
function lireVolumeStocke(): number {
  try {
    const brut = globalThis.localStorage?.getItem(CLE_STOCKAGE)
    if (brut === null || brut === undefined) return VOLUME_DEFAUT
    const v = Number.parseFloat(brut)
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : VOLUME_DEFAUT
  } catch {
    return VOLUME_DEFAUT
  }
}

function ecrireVolumeStocke(v: number): void {
  try {
    globalThis.localStorage?.setItem(CLE_STOCKAGE, v.toFixed(3))
  } catch {
    /* tant pis : le réglage vaudra pour la session */
  }
}

/**
 * La courbe du curseur. L'oreille entend le volume en puissance, pas en
 * amplitude : un curseur linéaire donne l'impression que tout se joue entre 0 et
 * 20 %. L'exposant 1,5 étale le réglage utile sur toute la course sans écraser
 * le bas comme le ferait un carré — à 35 %, la position de départ, on veut du
 * fond sonore audible, pas un murmure.
 */
export function gainDepuisVolume(v: number): number {
  return Math.pow(borner(v), 1.5)
}

/** Un `NaN` qui traverse jusqu'à un `AudioParam` rend la chaîne muette pour de bon. */
function borner(v: number): number {
  return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0
}

function construireChaine(c: AudioContext): void {
  busMusiqueNoeud = c.createGain()

  gainMaitre = c.createGain()
  gainMaitre.gain.value = gainDepuisVolume(volumeCourant)
  gainVeille = c.createGain()
  gainVeille.gain.value = document.visibilityState === 'hidden' ? 0 : 1

  // L'analyseur est en bout de chaîne : il sert à *vérifier* que quelque chose
  // sort et que le spectre évolue, faute de pouvoir écouter.
  analyseurNoeud = c.createAnalyser()
  analyseurNoeud.fftSize = 2048
  analyseurNoeud.smoothingTimeConstant = 0.6

  busMusiqueNoeud.connect(gainMaitre)
  gainMaitre.connect(gainVeille)
  gainVeille.connect(analyseurNoeud)
  analyseurNoeud.connect(c.destination)
}

/**
 * À appeler **de manière synchrone dans le gestionnaire d'évènement**.
 *
 * Pas d'`await` avant le `resume()` : sur iOS Safari une continuation asynchrone
 * perd le jeton du geste et le déblocage échoue *silencieusement* — un site muet
 * sans message, c'est-à-dire un bug que personne ne signale.
 */
export function deverrouiller(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ctx = new Ctor({ latencyHint: 'playback' })
    construireChaine(ctx)
    installerVeille()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

export function contexte(): AudioContext | null {
  return ctx
}

export function busMusique(): GainNode | null {
  return busMusiqueNoeud
}

/** L'analyseur de bout de chaîne, pour les vérifications et un éventuel visualiseur. */
export function analyseur(): AnalyserNode | null {
  return analyseurNoeud
}

export function maintenant(): number {
  return ctx ? ctx.currentTime : 0
}

// ─── Le volume, et sa mémoire ───────────────────────────────────────────────

export function volume(): number {
  return volumeCourant
}

export function estCoupe(): boolean {
  return volumeCourant <= 0
}

/**
 * Règle le volume (0 à 1), le retient d'une visite à l'autre.
 *
 * La rampe de 30 ms n'est pas de la coquetterie : un saut de gain sur un signal
 * en cours produit un clic parfaitement audible.
 */
export function reglerVolume(v: number): void {
  volumeCourant = borner(v)
  ecrireVolumeStocke(volumeCourant)
  if (ctx && gainMaitre) {
    gainMaitre.gain.setTargetAtTime(gainDepuisVolume(volumeCourant), ctx.currentTime, 0.03)
  }
}

// ─── L'onglet en arrière-plan ───────────────────────────────────────────────

let veilleInstallee = false
let minuteurVeille = 0

/**
 * Politesse : on se tait quand l'onglet passe derrière.
 *
 * On coupe d'abord le gain (250 ms, sinon clic), *puis* on suspend le contexte.
 * Suspendre est ce qui compte vraiment : un contexte suspendu ne décode plus
 * rien, et `currentTime` s'arrête avec lui — la boucle reprend exactement où
 * elle en était, au lieu d'avoir tourné dans le vide pendant qu'on lisait ses
 * courriels.
 */
function installerVeille(): void {
  if (veilleInstallee || typeof document === 'undefined') return
  veilleInstallee = true
  document.addEventListener('visibilitychange', () => {
    const c = ctx
    if (!c || !gainVeille) return
    window.clearTimeout(minuteurVeille)
    if (document.visibilityState === 'hidden') {
      gainVeille.gain.setTargetAtTime(0, c.currentTime, 0.08)
      minuteurVeille = window.setTimeout(() => {
        if (document.visibilityState === 'hidden' && c.state === 'running') void c.suspend()
      }, 250)
    } else {
      if (c.state === 'suspended') void c.resume()
      gainVeille.gain.setTargetAtTime(1, c.currentTime, 0.15)
    }
  })
}
