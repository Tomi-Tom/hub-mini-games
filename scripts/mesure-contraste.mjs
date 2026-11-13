#!/usr/bin/env node
/**
 * Le texte de la plaque se lit-il, sur chacune des onze cartouches ?
 *
 * On ne compare pas l'encre au fond « déclaré », on la compare à ce qui est
 * réellement peint dessous, pixel par pixel : c'est la seule façon de voir un
 * reflet qui passe, ou un dégradé qui descend trop bas.
 * Le seuil est celui de WCAG AA pour du texte courant, 4,5:1.
 *
 *     npm run dev &
 *     node scripts/mesure-contraste.mjs [url] [--tous]
 *
 * Sans option, seul le pitch est mesuré. Avec `--tous`, les quatre textes de la
 * plaque : la légende de la fiche technique, le sous-titre, le pitch et les
 * clés de la fiche.
 */
import { chromium } from 'playwright'

const SEUIL = 4.5
const CARTOUCHES = 11
const VIEWPORT = { width: 1280, height: 800 }

const args = process.argv.slice(2)
const tous = args.includes('--tous')
const url = args.find((a) => !a.startsWith('--')) ?? 'http://localhost:5180'

const CIBLES = tous
  ? [
      ['légende', '.stats-caption'],
      ['sous-titre', '.panel-sub'],
      ['pitch', '[data-testid=panel-blurb]'],
      ['pied de notice', '.spec dd'],
      ['clé', '.fait-cle'],
    ]
  : [['pitch', '[data-testid=panel-blurb]']]

/* --- la couleur, façon WCAG --------------------------------------------- */

const lin = (c) => {
  const v = c / 255
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}
const luminance = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
const contraste = (a, b) => {
  const la = luminance(a)
  const lb = luminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}
/* Une encre posée avec une opacité se mélange au fond : c'est ce mélange qu'on
   lit, pas la valeur écrite dans la feuille. */
const melange = (encre, alpha, fond) => encre.map((c, i) => c * alpha + fond[i] * (1 - alpha))

const rgb = (chaine) => {
  const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?/.exec(chaine)
  if (!m) return null
  return { couleur: [+m[1], +m[2], +m[3]], alpha: m[4] === undefined ? 1 : +m[4] }
}

/* --- la mesure ------------------------------------------------------------ */

/**
 * Le fond sous un élément : on le rend invisible le temps d'une capture (la
 * place reste prise, rien ne bouge), on capture son rectangle, et on lit les
 * pixels dans la page même, par un canvas — pas besoin de décodeur côté Node.
 */
async function fondSous(page, element) {
  // Seulement la partie visible : un texte replié sous un fondu dépasse de sa
  // fenêtre, et ce qui est en dessous n'est pas son fond.
  const boite = await element.evaluate((el) => {
    let { left, top, right, bottom } = el.getBoundingClientRect()
    for (let a = el.parentElement; a; a = a.parentElement) {
      if (getComputedStyle(a).overflow === 'visible') continue
      const r = a.getBoundingClientRect()
      left = Math.max(left, r.left)
      top = Math.max(top, r.top)
      right = Math.min(right, r.right)
      bottom = Math.min(bottom, r.bottom)
    }
    return { x: left, y: top, width: right - left, height: bottom - top }
  })
  if (!boite || boite.width < 1 || boite.height < 1) return null
  await element.evaluate((el) => (el.style.visibility = 'hidden'))
  const png = await page.screenshot({ clip: boite })
  await element.evaluate((el) => (el.style.visibility = ''))
  return page.evaluate(async (b64) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + b64
    await img.decode()
    const c = document.createElement('canvas')
    c.width = img.width
    c.height = img.height
    const ctx = c.getContext('2d')
    ctx.drawImage(img, 0, 0)
    const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height)
    // Chaque pixel, pas la moyenne de sa colonne : un reflet qui ne couvre que
    // le bas de la phrase disparaît dans une moyenne, et c'est lui qu'on cherche.
    const pixels = []
    for (let i = 0; i < data.length; i += 4) pixels.push([data[i], data[i + 1], data[i + 2]])
    return pixels
  }, png.toString('base64'))
}

async function mesurer(page, nom, selecteur) {
  const element = page.locator(selecteur).first()
  if ((await element.count()) === 0 || !(await element.isVisible())) return { nom, absent: true }

  const style = await element.evaluate((el) => {
    const s = getComputedStyle(el)
    return { color: s.color, opacity: parseFloat(s.opacity) }
  })
  const encre = rgb(style.color)
  const pixels = await fondSous(page, element)
  if (!encre || !pixels) return { nom, absent: true }

  const alpha = encre.alpha * (Number.isFinite(style.opacity) ? style.opacity : 1)
  // Le cœur de la mesure : le pire des contrastes, pixel par pixel.
  const pire = pixels.reduce(
    (min, c) => Math.min(min, contraste(melange(encre.couleur, alpha, c), c)),
    Infinity,
  )
  return { nom, pire }
}

/* --- la traversée des onze ------------------------------------------------ */

const nav = await chromium.launch()
const page = await nav.newPage({ viewport: VIEWPORT })
await page.goto(url)
if (await page.locator('.attract-hit').count()) {
  await page.click('.attract-hit')
  await page.waitForSelector('.case.is-active')
  await page.waitForTimeout(2600)
}

let fautes = 0
for (let i = 0; i < CARTOUCHES; i++) {
  if (i > 0) {
    await page.keyboard.press('ArrowRight')
    // Le temps que la cartouche se pose et que la plaque se réécrive.
    await page.waitForTimeout(900)
  }
  const id = (await page.locator('.panel-meta').textContent())?.match(/TBP-\d{3}/)?.[0] ?? `#${i + 1}`

  for (const [nom, selecteur] of CIBLES) {
    const r = await mesurer(page, nom, selecteur)
    if (r.absent) {
      fautes += 1
      console.error(`✗ ${id} — ${nom} introuvable ou invisible (${selecteur})`)
      continue
    }
    const ratio = r.pire.toFixed(2).replace('.', ',')
    if (r.pire < SEUIL) {
      fautes += 1
      console.error(`✗ ${id} — ${nom} ${ratio}:1`)
    } else {
      console.log(`✓ ${id} — ${nom} ${ratio}:1`)
    }
  }
}

await nav.close()
process.exit(fautes === 0 ? 0 : 1)
