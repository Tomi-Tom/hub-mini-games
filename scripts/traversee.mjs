#!/usr/bin/env node
/**
 * La traversée du hub, jouée par un automate.
 *
 * Le parcours le plus fréquent de la collection n'est pas la première visite :
 * c'est le **retour d'un jeu**, onze fois par soirée, par le lien que chaque
 * jeu porte en haut à gauche. L'audit l'a mesuré à 2 182 ms de cérémonie — et
 * le rack rouvrait sur la première cartouche, jamais sur celle qu'on venait de
 * quitter. Les deux chiffres sont maintenant dans ce script, donc ils ne
 * peuvent plus dériver sans qu'on le sache.
 *
 *     npm run dev &
 *     node scripts/traversee.mjs [url]
 *
 * Sort en 1 si le retour dépasse la cible, ou si le rack rouvre ailleurs que
 * sur la cartouche de l'adresse.
 */
import { chromium } from 'playwright'

const ADRESSE = process.argv[2] ?? 'http://localhost:5180'
const CARTOUCHE = 'TBP-005'
const ATTENDU = 'BATAILLOTOM'
const CIBLE_RETOUR = 600
const REFERENCE_PREMIERE = 2182

const vert = (s) => `\x1b[32m${s}\x1b[0m`
const rouge = (s) => `\x1b[31m${s}\x1b[0m`
const gris = (s) => `\x1b[90m${s}\x1b[0m`

/** Le rack est utilisable quand la cartouche active est là et qu'elle a le focus. */
const RACK_PRET = () => {
  const active = document.querySelector('.case.is-active')
  if (!active) return false
  if (document.querySelector('.attract') || document.querySelector('.boot')) return false
  return document.activeElement === active
}

const titreActif = (page) =>
  page.locator('.case.is-active .cart-title').first().textContent()

const navigateur = await chromium.launch()
let fautes = 0

/* ── 1. La première visite, cérémonie comprise ───────────────────────────── */

const premiere = await navigateur.newContext({ viewport: { width: 1280, height: 800 } })
const p1 = await premiere.newPage()
await p1.goto(ADRESSE, { waitUntil: 'networkidle' })
await p1.waitForSelector('.attract-hit')

const departPremiere = Date.now()
await p1.click('.attract-hit')
await p1.waitForFunction(RACK_PRET, null, { timeout: 30_000 })
const msPremiere = Date.now() - departPremiere

/* ── 2. Le rack se conduit : les flèches, la recherche, le lancement ─────── */

const avant = await titreActif(p1)
await p1.keyboard.press('ArrowRight')
await p1.waitForTimeout(300)
const apres = await titreActif(p1)
if (avant === apres) {
  console.log(rouge(`ÉCHEC la flèche droite n'a pas tourné le rack (${avant})`))
  fautes += 1
}

// La recherche s'ouvre à « / », et choisir un résultat va à la cartouche sans
// lancer le jeu : c'est le contrat du panneau, et il se vérifie ici.
await p1.keyboard.press('/')
await p1.waitForSelector('.search-veil')
await p1.fill('.search-input', 'bataille')
await p1.waitForTimeout(250)
await p1.locator('.search-item').first().click()
await p1.waitForTimeout(400)
const parLaRecherche = (await titreActif(p1))?.trim()
if (parLaRecherche !== ATTENDU) {
  console.log(rouge(`ÉCHEC la recherche mène à ${parLaRecherche} au lieu de ${ATTENDU}`))
  fautes += 1
}

// Le lancement part vers un autre domaine : on le coupe au seuil, ce qui suffit
// à vérifier que l'animation d'insertion démarre.
await p1.route('**/*', (route) =>
  /localhost/.test(route.request().url()) ? route.continue() : route.abort(),
)
await p1.locator('.launch').first().click()
await p1.waitForSelector('.app.is-launching', { timeout: 5_000 })
const hash = new URL(p1.url()).hash
if (hash !== `#${CARTOUCHE}`) {
  console.log(rouge(`ÉCHEC l'adresse au lancement est ${hash} au lieu de #${CARTOUCHE}`))
  fautes += 1
}
await premiere.close()

/* ── 3. Le retour d'un jeu : une adresse, et rien d'autre ────────────────── */
//
// Contexte neuf : un joueur qui revient d'un jeu n'a pas forcément le hub en
// cache, et surtout il ne doit pas devoir la marque de première visite pour
// éviter l'attract. C'est l'adresse qui doit suffire.

const retour = await navigateur.newContext({ viewport: { width: 1280, height: 800 } })
const p2 = await retour.newPage()
const departRetour = Date.now()
await p2.goto(`${ADRESSE}/#${CARTOUCHE}`, { waitUntil: 'commit' })
await p2.waitForFunction(RACK_PRET, null, { timeout: 30_000 })
const msRetour = Date.now() - departRetour

const rouverte = (await titreActif(p2))?.trim()
const ceremonie = await p2.evaluate(
  () => !!document.querySelector('.attract') || !!document.querySelector('.boot'),
)
await retour.close()
await navigateur.close()

/* ── Le rapport ─────────────────────────────────────────────────────────── */

console.log('')
console.log(`première visite  : START → rack utilisable = ${String(msPremiere).padStart(4)} ms   `
  + gris(`(référence : ${REFERENCE_PREMIERE} ms)`))
console.log(`retour d'un jeu  : goto → rack utilisable  = ${String(msRetour).padStart(4)} ms   `
  + gris(`(cible : < ${CIBLE_RETOUR} ms)`))
console.log(`cartouche rouverte : ${rouverte}                            `
  + gris(`(attendu : celle du hash, ${ATTENDU})`))
console.log('')

if (msRetour >= CIBLE_RETOUR) {
  console.log(rouge(`ÉCHEC le retour coûte ${msRetour} ms, la cible est ${CIBLE_RETOUR} ms`))
  fautes += 1
}
if (rouverte !== ATTENDU) {
  console.log(rouge(`ÉCHEC le rack rouvre sur ${rouverte} au lieu de ${ATTENDU}`))
  fautes += 1
}
if (ceremonie) {
  console.log(rouge('ÉCHEC la cérémonie se rejoue alors que l\'adresse nomme une cartouche'))
  fautes += 1
}

console.log(fautes === 0
  ? vert('La traversée passe : le retour ne coûte plus de cérémonie, et rouvre où il faut.')
  : rouge(`${fautes} faute(s).`))
process.exit(fautes === 0 ? 0 : 1)
