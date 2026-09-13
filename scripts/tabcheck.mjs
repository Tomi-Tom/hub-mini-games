#!/usr/bin/env node
/**
 * Combien de tabulations pour atteindre « LANCER LE DISQUE » depuis le rack ?
 *
 * Seize, mesurées : onze d'entre elles s'arrêtaient sur des pastilles de treize
 * pixels que les flèches rendent inutiles au clavier. Le chiffre est ici pour
 * ne plus dériver sans qu'on le sache.
 *
 *     npm run dev &
 *     node scripts/tabcheck.mjs [url]
 */
import { chromium } from 'playwright'

const url = process.argv[2] ?? 'http://localhost:5180'
const PLAFOND = 40
const CIBLE = /LANCER LE DISQUE/

const nav = await chromium.launch()
const page = await nav.newPage({ viewport: { width: 1280, height: 800 } })
await page.goto(url)
if (await page.locator('.attract-hit').count()) {
  await page.click('.attract-hit')
  await page.waitForSelector('.case.is-active')
  await page.waitForTimeout(2600)
}

// D'où part le clavier : après START, la cartouche active doit avoir le focus.
const depart = await page.evaluate(() => document.activeElement?.className ?? '(document)')
console.log(`focus au départ : ${depart}`)

let trouve = -1
for (let n = 1; n <= PLAFOND; n++) {
  await page.keyboard.press('Tab')
  const texte = await page.evaluate(() => document.activeElement?.textContent ?? '')
  if (CIBLE.test(texte)) {
    trouve = n
    break
  }
}

await nav.close()
if (trouve < 0) {
  console.error(`✗ « LANCER LE DISQUE » hors de portée en ${PLAFOND} tabulations`)
  process.exit(1)
}
console.log(`${trouve} tabulation${trouve > 1 ? 's' : ''} jusqu'à « LANCER LE DISQUE »`)
process.exit(trouve <= 5 ? 0 : 1)
