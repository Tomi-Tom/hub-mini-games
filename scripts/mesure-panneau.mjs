#!/usr/bin/env node
/**
 * La plaque ne bouge pas, quel que soit le texte.
 *
 * Le gabarit de la plaque d'information doit être le même au pixel près pour
 * les neuf cartouches du rack, et pour des textes fictifs qui en sortent : une
 * notice de 20 mots, une de 120, un titre et un sous-titre trop longs. On
 * mesure chaque bloc — plaque, titre, sous-titre, notice, faits, fiche
 * technique, bouton, lien du dépôt, et le rack lui-même — et on compare tout à
 * la première cartouche. Un seul pixel d'écart fait échouer.
 *
 * On vérifie aussi que le texte long se replie proprement : la fenêtre de la
 * notice tombe sur un nombre entier de lignes, le fondu et la flèche de suite
 * s'allument, et aucun bloc ne sort de la plaque.
 *
 *     npm run build && node scripts/mesure-panneau.mjs
 *
 * Il démarre lui-même `vite preview` sur `dist/`. Avec une adresse en
 * argument, il mesure ce serveur-là à la place.
 */
import { chromium } from 'playwright'
import { preview } from 'vite'

const TAILLES = [
  { l: 1920, h: 1080 },
  { l: 1440, h: 810 },
  { l: 1280, h: 720 },
  { l: 1024, h: 768 },
  { l: 960, h: 640 },
  { l: 390, h: 844, tel: true },
]

const BLOCS = {
  plaque: '.panel',
  titre: '.panel-title',
  'sous-titre': '.panel-sub',
  faits: '.panel-faits',
  notice: '.notice-boite',
  fenêtre: '.notice-fenetre',
  pied: '.spec',
  fiche: '.stats',
  lancer: '.launch',
  dépôt: '.repo',
  rack: '.rack',
}

const MOTS =
  'cartes plateau dés manche joueur tour pion partie règle équipe atout score grille duel coup main table village nuit loup'.split(
    ' ',
  )
const texte = (n) =>
  Array.from({ length: n }, (_, i) => MOTS[(i * 7) % MOTS.length]).join(' ').replace(/^./, (c) => c.toUpperCase()) + '.'

const VARIANTES = [
  { nom: 'notice de 20 mots', blurb: texte(20) },
  { nom: 'notice de 120 mots', blurb: texte(120), longue: true },
  { nom: 'notice d’un seul mot', blurb: 'Bientôt.' },
  {
    nom: 'titre et sous-titre trop longs',
    titre: 'LE JEU AU TITRE BEAUCOUP TROP LONG POUR SA COLONNE',
    sous: 'Un sous-titre qui ne tient pas sur une ligne · édition spéciale de collection',
  },
]

const vert = (s) => `\x1b[32m${s}\x1b[0m`
const rouge = (s) => `\x1b[31m${s}\x1b[0m`
const gris = (s) => `\x1b[90m${s}\x1b[0m`

let serveur = null
let adresse = process.argv[2]
if (!adresse) {
  serveur = await preview({ preview: { port: 4317, strictPort: false }, logLevel: 'silent' })
  adresse = serveur.resolvedUrls.local[0].replace(/\/$/, '')
}

const nav = await chromium.launch()
const echecs = []
let verifs = 0

const mesurer = (page) =>
  page.evaluate((blocs) => {
    const r = {}
    for (const [nom, sel] of Object.entries(blocs)) {
      const el = document.querySelector(sel)
      if (!el || el.getClientRects().length === 0) {
        r[nom] = null
        continue
      }
      const b = el.getBoundingClientRect()
      r[nom] = [b.left, b.top, b.width, b.height].map((v) => Math.round(v * 10) / 10)
    }
    return r
  }, BLOCS)

/** Ce qui doit tenir quel que soit le texte : la fenêtre, le fondu, la plaque. */
const verifierRepli = (page, longue) =>
  page.evaluate((longue) => {
    const pb = []
    const fen = document.querySelector('.notice-fenetre')
    const p = document.querySelector('.panel-blurb')
    const boite = document.querySelector('.notice-boite')
    const plaque = document.querySelector('.panel').getBoundingClientRect()
    const lh = parseFloat(getComputedStyle(p).lineHeight)
    const h = fen.getBoundingClientRect().height
    const reste = h % lh
    if (Math.min(reste, lh - reste) > 1.5) pb.push(`la fenêtre fait ${h.toFixed(1)} px, soit ${(h / lh).toFixed(2)} lignes`)
    const fb = fen.getBoundingClientRect()
    const bb = boite.getBoundingClientRect()
    if (fb.bottom > bb.bottom + 0.5) pb.push('la fenêtre de la notice dépasse de sa boîte')
    const deborde = p.scrollHeight > fen.clientHeight + 1
    if (deborde && fen.dataset.bas !== 'true') pb.push('le texte déborde sans fondu')
    const suite = document.querySelector('.notice-suite')
    if (deborde && suite?.dataset.visible !== 'true') pb.push('le texte déborde sans flèche de suite')
    if (longue && !deborde) pb.push('la notice de 120 mots aurait dû se replier')
    for (const sel of ['.panel-title', '.panel-sub', '.panel-faits', '.notice-boite', '.stats', '.launch', '.repo']) {
      const el = document.querySelector(sel)
      if (!el || el.getClientRects().length === 0) continue
      const b = el.getBoundingClientRect()
      if (b.bottom > plaque.bottom + 0.5 || b.right > plaque.right + 0.5) pb.push(`${sel} sort de la plaque`)
    }
    for (const sel of ['.panel-title', '.panel-sub']) {
      const el = document.querySelector(sel)
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).textOverflow !== 'ellipsis')
        pb.push(`${sel} déborde sans points de suspension`)
    }
    return pb
  }, longue === true)

const comparer = (ref, m, ou) => {
  for (const nom of Object.keys(BLOCS)) {
    verifs += 1
    const a = ref[nom]
    const b = m[nom]
    if (a === null && b === null) continue
    if (a === null || b === null) {
      echecs.push(`${ou} : « ${nom} » ${a === null ? 'apparaît' : 'disparaît'}`)
      continue
    }
    const ecart = Math.max(...a.map((v, i) => Math.abs(v - b[i])))
    if (ecart > 1) echecs.push(`${ou} : « ${nom} » bouge de ${ecart.toFixed(1)} px (${a.join(',')} → ${b.join(',')})`)
  }
}

const attendreRendu = (page) =>
  page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 30)))))

for (const t of TAILLES) {
  const ctx = await nav.newContext({
    viewport: { width: t.l, height: t.h },
    isMobile: t.tel === true,
    hasTouch: t.tel === true,
    reducedMotion: 'reduce',
  })
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('tombp.deja-venu', '1')
    } catch {
      /* rien */
    }
  })
  const page = await ctx.newPage()
  await page.goto(`${adresse}/#TBP-001`, { waitUntil: 'networkidle' })
  await page.addStyleTag({
    content:
      '*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition-duration:0s!important;transition-delay:0s!important}',
  })
  await page.waitForSelector('.case.is-active')
  await attendreRendu(page)
  const format = `${t.l}×${t.h}`
  const ref = await mesurer(page)
  const vus = new Set()

  // Les neuf (ou plus) cartouches réelles.
  for (let i = 0; i < 16; i++) {
    const id = await page.locator('.panel .tag').first().textContent()
    if (vus.has(id)) break
    vus.add(id)
    await attendreRendu(page)
    comparer(ref, await mesurer(page), `${format}, ${id}`)
    for (const pb of await verifierRepli(page, false)) echecs.push(`${format}, ${id} : ${pb}`)
    // Les vrais textes, eux, ne sont jamais tronqués : les points de suspension
    // sont un filet pour un texte qui n'existe pas encore, pas une mise en page.
    const tronques = await page.evaluate(() =>
      ['.panel-title', '.panel-sub', '.fait-val', '.spec dd', '.launch-text']
        .flatMap((sel) => [...document.querySelectorAll(sel)])
        .filter((el) => el.getClientRects().length > 0 && el.scrollWidth > el.clientWidth + 1)
        .map((el) => `« ${el.textContent.trim()} »`),
    )
    for (const t of tronques) echecs.push(`${format}, ${id} : ${t} est tronqué`)
    await page.keyboard.press('ArrowRight')
  }

  // Les textes fictifs, posés dans la plaque de la première cartouche.
  for (const v of VARIANTES) {
    await page.goto(`${adresse}/#TBP-001`, { waitUntil: 'networkidle' })
    await page.addStyleTag({
      content:
        '*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition-duration:0s!important;transition-delay:0s!important}',
    })
    await page.waitForSelector('.case.is-active')
    await page.evaluate((v) => {
      if (v.blurb) document.querySelector('.panel-blurb').textContent = v.blurb
      if (v.titre) document.querySelector('.panel-title').textContent = v.titre
      if (v.sous) document.querySelector('.panel-sub').textContent = v.sous
    }, v)
    await attendreRendu(page)
    comparer(ref, await mesurer(page), `${format}, ${v.nom}`)
    for (const pb of await verifierRepli(page, v.longue)) echecs.push(`${format}, ${v.nom} : ${pb}`)
  }

  console.log(gris(`  ${format} — ${vus.size} cartouches et ${VARIANTES.length} textes fictifs`))
  await ctx.close()
}

await nav.close()
if (serveur) await new Promise((ok) => serveur.httpServer.close(ok))

if (echecs.length) {
  console.log(rouge(`\n✗ La plaque bouge selon le texte (${echecs.length}) :`))
  for (const e of echecs) console.log(rouge(`  · ${e}`))
  process.exit(1)
}
console.log(vert(`✓ La plaque ne bouge pas : ${verifs} mesures identiques au pixel près.`))
