#!/usr/bin/env node
/**
 * Une capture par écran, aux trois formats — les regarder, pas les compter.
 *
 * Cinq écrans (attract, boot, rack, recherche, lancement) × trois formats,
 * plus le rack à 320×640 et en paysage : dix-sept fichiers. Ce qu'on y cherche
 * est écrit dans la tâche D3 du plan — le pitch présent partout, la plaque qui
 * ne touche aucune cartouche, la pagination sur la plaque, « CHERCHER » jamais
 * coupé, aucun montant de navigation posé sur une cartouche.
 *
 *     npm run dev &
 *     node scripts/captures.mjs [url] [dossier]
 */
import { mkdir, rm } from 'node:fs/promises'
import { chromium } from 'playwright'

const ADRESSE = process.argv[2] ?? 'http://localhost:5180'
const DOSSIER = process.argv[3] ?? 'docs/refonte/captures'
const CARTOUCHE = 'TBP-005'
/*
 * En JPEG, et non en PNG.
 *
 * Le fond du hub est un dégradé grainé plein écran : le PNG y perd tout, et
 * les dix-sept captures pesaient 9,3 Mo — trop pour un dépôt dont elles ne sont
 * que la preuve. À 82, le même jeu tient en un dixième et rien de ce qu'on
 * vient vérifier — une plaque qui touche une cartouche, un mot coupé, un
 * montant posé de travers — ne se joue à ce niveau de détail.
 */
const QUALITE = 82

/** Les trois formats du document, plus les deux cas limites du rack. */
const FORMATS = [
  { nom: '1280x800', l: 1280, h: 800 },
  { nom: '390x844', l: 390, h: 844, tel: true },
  { nom: '820x1180', l: 820, h: 1180, tel: true },
]
const LIMITES = [
  { nom: '320x640', l: 320, h: 640, tel: true },
  { nom: '844x390', l: 844, h: 390, tel: true },
]

const gris = (s) => `\x1b[90m${s}\x1b[0m`

const ouvrir = async (nav, format) =>
  nav.newContext({
    viewport: { width: format.l, height: format.h },
    isMobile: format.tel === true,
    hasTouch: format.tel === true,
  })

/**
 * Chaque écran sait comment on y arrive. `attract` et `boot` demandent une
 * première visite — donc un contexte sans la marque `tombp.deja-venu` — et les
 * trois autres se rejoignent par l'adresse, qui saute la cérémonie : c'est
 * l'écran qu'on voit en revenant d'un jeu, et c'est celui qui compte.
 */
const ECRANS = {
  async attract(page) {
    await page.goto(ADRESSE, { waitUntil: 'networkidle' })
    await page.waitForSelector('.attract-hit')
    await page.waitForTimeout(600)
  },
  async boot(page) {
    await page.goto(ADRESSE, { waitUntil: 'networkidle' })
    await page.click('.attract-hit')
    await page.waitForSelector('.boot')
    await page.waitForTimeout(900)
  },
  async rack(page) {
    await page.goto(`${ADRESSE}/#${CARTOUCHE}`, { waitUntil: 'networkidle' })
    await page.waitForSelector('.case.is-active')
    await page.waitForTimeout(900)
  },
  async recherche(page) {
    await ECRANS.rack(page)
    await page.click('.search-open')
    await page.waitForSelector('.search-veil')
    await page.waitForTimeout(600)
  },
  async lancement(page) {
    await ECRANS.rack(page)
    // Le lancement finit par quitter le domaine : on coupe la sortie, ce qui
    // laisse l'animation d'insertion se jouer entière sans perdre la page.
    await page.route('**/*', (route) =>
      /localhost/.test(route.request().url()) ? route.continue() : route.abort(),
    )
    await page.locator('.launch').first().click()
    await page.waitForSelector('.app.is-launching')
    await page.waitForTimeout(900)
  },
}

await rm(DOSSIER, { recursive: true, force: true })
await mkdir(DOSSIER, { recursive: true })

const nav = await chromium.launch()
let n = 0

for (const [ecran, aller] of Object.entries(ECRANS)) {
  for (const format of FORMATS) {
    const ctx = await ouvrir(nav, format)
    const page = await ctx.newPage()
    await aller(page)
    const fichier = `${DOSSIER}/${ecran}-${format.nom}.jpg`
    await page.screenshot({ path: fichier, type: 'jpeg', quality: QUALITE })
    await ctx.close()
    n += 1
    console.log(gris(`  ${fichier}`))
  }
}

// Les deux cas limites ne valent que pour le rack : 320 px est la largeur où
// la mise en page cassait, et le paysage d'un téléphone est l'écran le plus
// bas qu'on ait à tenir.
for (const format of LIMITES) {
  const ctx = await ouvrir(nav, format)
  const page = await ctx.newPage()
  await ECRANS.rack(page)
  const fichier = `${DOSSIER}/rack-${format.nom}.jpg`
  await page.screenshot({ path: fichier, type: 'jpeg', quality: QUALITE })
  await ctx.close()
  n += 1
  console.log(gris(`  ${fichier}`))
}

await nav.close()
console.log(`\n${n} captures dans ${DOSSIER}/ — les regarder, pas les compter.`)
