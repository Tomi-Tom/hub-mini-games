#!/usr/bin/env node
/**
 * Le panneau recouvre-t-il le rack ? La question se pose à douze tailles, et
 * elle se répond au rectangle — pas à l'œil, qui pardonne dix-sept pixels et
 * pas cent vingt.
 *
 *     npm run dev &
 *     node scripts/mesure-recouvrement.mjs [url]
 */
import { chromium } from 'playwright'

const TAILLES = [
  [1920, 1080], [1440, 900], [1366, 768], [1280, 800], [1280, 720],
  [1180, 820], [1100, 700], [1024, 768], [960, 640], [900, 620],
  [390, 844], [320, 640],
]

const url = process.argv[2] ?? 'http://localhost:5180'
const nav = await chromium.launch()
let fautes = 0

for (const [l, h] of TAILLES) {
  // Sous 500 px de large, on mesure un téléphone, pas une fenêtre étroite :
  // l'audit l'a fait ainsi (`isMobile` + `hasTouch`), et la feuille a des
  // branches `pointer: coarse` qui n'existent que pour lui.
  const telephone = l < 500
  const page = await nav.newPage({
    viewport: { width: l, height: h },
    isMobile: telephone,
    hasTouch: telephone,
  })
  await page.goto(url)
  await page.click('.attract-hit')
  await page.waitForTimeout(2600)

  const { rack, panel, pager, active } = await page.evaluate(() => {
    const boite = (s) => document.querySelector(s)?.getBoundingClientRect().toJSON() ?? null
    return {
      rack: boite('.rack'),
      panel: boite('.panel'),
      pager: boite('.pager'),
      active: boite('.case.is-active'),
    }
  })

  const chevauche = Math.max(0, Math.round(rack.bottom - panel.top))
  if (chevauche > 0) {
    fautes += 1
    console.error(`✗ ${l}×${h} — le panneau recouvre le rack de ${chevauche} px`)
  } else {
    console.log(`✓ ${l}×${h} — ${Math.round(panel.top - rack.bottom)} px entre les deux`)
  }

  // Second contrôle : la pagination ne croise pas la cartouche active. Elle
  // était posée pile sur le bandeau qui porte le numéro de série. Le téléphone
  // couché n'a pas de pagination du tout, et c'est voulu.
  if (pager && active) {
    const croise =
      pager.left < active.right && pager.right > active.left &&
      pager.top < active.bottom && pager.bottom > active.top
    if (croise) {
      fautes += 1
      console.error(`✗ ${l}×${h} — la pagination croise la cartouche active`)
    } else {
      console.log(`✓ ${l}×${h} — pagination hors cartouche`)
    }
  }
  await page.close()
}

await nav.close()
process.exit(fautes === 0 ? 0 : 1)
