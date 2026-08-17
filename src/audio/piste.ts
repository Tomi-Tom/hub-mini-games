/**
 * La musique de fond du hub : une vraie piste, chargée paresseusement et bouclée
 * sans couture.
 *
 * ── La piste ────────────────────────────────────────────────────────────────
 * « Midnight Drive », de congusbongus (OpenGameArt), **CC0 1.0 — domaine
 * public**, donc aucun crédit obligatoire et aucun risque.
 *   Page   : https://opengameart.org/content/midnight-drive
 *   Licence: http://creativecommons.org/publicdomain/zero/1.0/
 *
 * Le morceau original dure 3 min 24 et pèse 3,4 Mo. On n'en garde qu'une
 * **boucle** de 71,836 s découpée au sample près : l'analyse du fichier montre
 * que la musique se répète *exactement* toutes les 3 168 000 trames à 44,1 kHz
 * (c'est un module tracker, donc rendu au sample près). Le point de découpe a
 * été choisi là où l'écart spectral entre la fin et le début de la boucle est le
 * plus faible du morceau — plus doux que 90 % des transitions internes.
 *
 * ── Le format ───────────────────────────────────────────────────────────────
 * Opus 56 kbit/s en premier (487 Ko, bande passante 15,6 kHz), AAC 80 kbit/s en
 * repli (715 Ko). Ce n'est pas un caprice : à débit égal, l'AAC coupe ce morceau
 * à 11 kHz — sur du chiptune, fait de carrés et de dents de scie riches en
 * harmoniques, c'est exactement la brillance « années 80 » qui disparaît. Le
 * repli AAC n'existe que pour les Safari antérieurs à 17.5, qui ne savent pas
 * lire l'Opus dans un conteneur Ogg.
 */

import { busMusique, contexte, deverrouiller } from './moteur'

/**
 * La longueur exacte de la boucle, en secondes.
 *
 * On ne se fie **pas** à `buffer.duration` : Opus comme AAC ajoutent un bourrage
 * de quelques millisecondes en fin de fichier, et boucler dessus ferait un trou
 * audible à chaque tour. On impose donc `loopEnd` à la valeur mesurée sur le
 * PCM d'origine.
 */
export const LONGUEUR_BOUCLE = 3_168_000 / 44_100

export interface Source {
  url: string
  mime: string
}

/** Par ordre de préférence : le meilleur format d'abord, le plus compatible ensuite. */
export const SOURCES: readonly Source[] = [
  { url: '/midnight-drive.opus', mime: 'audio/ogg; codecs="opus"' },
  { url: '/midnight-drive.m4a', mime: 'audio/mp4; codecs="mp4a.40.2"' },
]

/**
 * Choisit la source à télécharger.
 *
 * Fonction pure — elle reçoit son `canPlayType` — pour rester vérifiable hors
 * navigateur. Le dernier format sert de filet : mieux vaut tenter un
 * téléchargement qui échouera au décodage que ne rien tenter du tout, parce que
 * `canPlayType` est notoirement pessimiste sur certains navigateurs.
 */
export function choisirSource(peutLire: (mime: string) => string): Source {
  for (const s of SOURCES) {
    const verdict = peutLire(s.mime)
    if (verdict === 'probably' || verdict === 'maybe') return s
  }
  return SOURCES[SOURCES.length - 1]
}

/** L'ordre d'essai réel : la source choisie, puis toutes les autres en repli. */
export function ordreDEssai(peutLire: (mime: string) => string): Source[] {
  const premiere = choisirSource(peutLire)
  return [premiere, ...SOURCES.filter((s) => s !== premiere)]
}

// ─── Le chargement, paresseux ───────────────────────────────────────────────

/**
 * Les octets bruts, gardés à part du tampon décodé.
 *
 * On sépare volontairement les deux étapes : le **téléchargement** peut avoir
 * lieu à l'inactivité, sans contexte audio et donc sans geste de l'utilisateur ;
 * le **décodage** attend le premier geste, puisqu'il lui faut un `AudioContext`.
 * Ouvrir un contexte avant le geste marcherait, mais laisserait un contexte
 * suspendu et un avertissement dans la console pour rien.
 */
let octets: ArrayBuffer | null = null
let telechargement: Promise<ArrayBuffer | null> | null = null
let tampon: AudioBuffer | null = null

function peutLireParDefaut(mime: string): string {
  if (typeof document === 'undefined') return ''
  try {
    return document.createElement('audio').canPlayType(mime)
  } catch {
    return ''
  }
}

async function telecharger(): Promise<ArrayBuffer | null> {
  const essais = ordreDEssai(peutLireParDefaut)
  for (const s of essais) {
    try {
      const rep = await fetch(s.url, { cache: 'force-cache' })
      if (!rep.ok) continue
      const buf = await rep.arrayBuffer()
      if (buf.byteLength > 0) return buf
    } catch {
      /* réseau coupé, 404 : on tente le format suivant */
    }
  }
  return null
}

/**
 * Amorce le téléchargement sans rien jouer.
 *
 * À appeler à l'inactivité, une fois le rack affiché : le fichier est alors déjà
 * dans le cache quand l'utilisateur fait son premier geste, et la musique part
 * sans le demi-seconde de silence gênant qu'on aurait sinon.
 */
export function precharger(): Promise<ArrayBuffer | null> {
  if (octets) return Promise.resolve(octets)
  if (!telechargement) {
    telechargement = telecharger().then((b) => {
      octets = b
      return b
    })
  }
  return telechargement
}

/**
 * `decodeAudioData` **neutralise** le tableau qu'on lui donne : sans la copie,
 * un second essai (repli de format, contexte recréé) trouverait un tampon vide.
 */
async function decoder(c: AudioContext): Promise<AudioBuffer | null> {
  if (tampon) return tampon
  const brut = await precharger()
  if (!brut) return null
  try {
    tampon = await c.decodeAudioData(brut.slice(0))
    return tampon
  } catch {
    return null
  }
}

// ─── La lecture ─────────────────────────────────────────────────────────────

let source: AudioBufferSourceNode | null = null
let gainFondu: GainNode | null = null
let voulu = false
/** Un seul démarrage en vol : sans ce verrou, deux clics rapides empilent deux boucles. */
let enRoute = false

/** Le fondu d'entrée : assez long pour ne pas surprendre, assez court pour ne pas traîner. */
const FONDU_ENTREE = 1.2
const FONDU_SORTIE = 0.35

/** Vrai si la musique est en train de jouer (ou sur le point de l'être). */
export function musiqueEnMarche(): boolean {
  return voulu
}

/**
 * Démarre la musique. **Appelable depuis un gestionnaire d'évènement** : le
 * déverrouillage du contexte est fait avant tout `await`, ce qui est la seule
 * façon de ne pas perdre le jeton du geste sur iOS Safari.
 */
export function demarrer(): void {
  voulu = true
  const c = deverrouiller()
  if (!c || source || enRoute) return
  enRoute = true
  void lancer(c).finally(() => {
    enRoute = false
  })
}

async function lancer(c: AudioContext): Promise<void> {
  const buf = await decoder(c)
  // Entre le clic et la fin du décodage, l'utilisateur a pu couper le son ou
  // quitter : on ne démarre alors rien du tout.
  if (!buf || !voulu || source) return

  const bus = busMusique()
  if (!bus) return

  gainFondu = c.createGain()
  gainFondu.gain.value = 0
  gainFondu.connect(bus)

  const src = c.createBufferSource()
  src.buffer = buf
  src.loop = true
  src.loopStart = 0
  // Garde-fou : si un décodeur rendait un tampon plus court que la boucle
  // mesurée, un `loopEnd` au-delà de la fin ferait boucler sur du silence.
  src.loopEnd = Math.min(LONGUEUR_BOUCLE, buf.duration)
  src.connect(gainFondu)
  src.start()
  source = src

  const t = c.currentTime
  gainFondu.gain.setValueAtTime(0, t)
  gainFondu.gain.linearRampToValueAtTime(1, t + FONDU_ENTREE)
}

/**
 * Arrête la musique, en fondu.
 *
 * Le tampon décodé est **conservé** : reprendre est alors instantané, et c'est
 * ce qu'on veut d'un bouton de coupure. Ce qu'on jette, c'est la source, parce
 * qu'un `AudioBufferSourceNode` ne se rejoue pas.
 */
export function arreter(): void {
  voulu = false
  const c = contexte()
  const src = source
  const g = gainFondu
  source = null
  gainFondu = null
  if (!c || !src) return

  const t = c.currentTime
  if (g) {
    g.gain.cancelScheduledValues(t)
    g.gain.setValueAtTime(g.gain.value, t)
    g.gain.linearRampToValueAtTime(0, t + FONDU_SORTIE)
  }
  try {
    src.stop(t + FONDU_SORTIE + 0.02)
  } catch {
    /* déjà arrêtée */
  }
  src.onended = () => {
    src.disconnect()
    g?.disconnect()
  }
}
