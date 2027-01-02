#!/usr/bin/env node
/**
 * Rend les jaquettes PS1 du rack et le décor du hub.
 *
 *     node scripts/jaquettes-ps1/rendre.mjs                 # tout
 *     node scripts/jaquettes-ps1/rendre.mjs belotom,lutom   # quelques-unes
 *     node scripts/jaquettes-ps1/rendre.mjs belotom A       # l'ancienne piste A (boîtier)
 *
 * Il sert la racine du dépôt (pour `node_modules/three` et les polices),
 * ouvre `index.html` dans Chromium headless, récupère le PNG de chaque scène,
 * puis le range en WebP sans perte grâce à Pillow (`python3 -m pip install
 * pillow`). Les polices URW (paquet `fonts-urw-base35`) doivent être
 * installées sur la machine.
 */
import { createServer } from 'node:http'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { extname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { chromium } from 'playwright'

const RACINE = resolve(import.meta.dirname, '../..')
const SORTIE = join(RACINE, 'public')
const JEUX = {
  belotom: 'TBP-001', wolfenstom: 'TBP-002', lutom: 'TBP-003', mastommind: 'TBP-004', bataillotom: 'TBP-005',
  yamstom: 'TBP-006', motustom: 'TBP-007', puzzlotom: 'TBP-008', garoutom: 'TBP-012',
  undertom: 'TBP-013', teamtom: 'TBP-014', traitom: 'TBP-015',
  questom: 'TBP-016', centom: 'TBP-017', cadrantom: 'TBP-018', pyralinks: 'TBP-019',
}
const choix = process.argv[2] ? process.argv[2].split(',') : [...Object.keys(JEUX), 'decor']
/** La piste en service : B, plein cadre, choisie par Tom le 12 novembre. */
const EN_SERVICE = 'B'
const piste = process.argv[3] ?? EN_SERVICE
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' }

const serveur = createServer(async (req, res) => {
  const chemin = join(RACINE, decodeURIComponent(new URL(req.url, 'http://x').pathname))
  if (!chemin.startsWith(RACINE)) return res.writeHead(403).end()
  try { res.writeHead(200, { 'content-type': TYPES[extname(chemin)] ?? 'application/octet-stream' }).end(await readFile(chemin)) }
  catch { res.writeHead(404).end() }
}).listen(0, '127.0.0.1')
await new Promise((r) => serveur.once('listening', r))
const port = serveur.address().port

const nav = await chromium.launch({ channel: process.env.CANAL, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
const page = await nav.newPage()
const tmp = join(tmpdir(), `jaquettes-ps1-${process.pid}`)
await mkdir(tmp, { recursive: true }); await mkdir(join(SORTIE, 'covers'), { recursive: true })
for (const nom of choix) {
  const taille = nom === 'decor' ? '&size=320x180' : ''
  await page.goto(`http://127.0.0.1:${port}/scripts/jaquettes-ps1/index.html?scene=${nom}&style=${piste}${taille}`)
  await page.waitForFunction(() => window.__done, null, { timeout: 30000 })
  const { png, err } = await page.evaluate(() => ({ png: window.__png, err: window.__err }))
  if (err) { console.error(nom, err); process.exitCode = 1; continue }
  const brut = join(tmp, `${nom}.png`)
  await writeFile(brut, Buffer.from(png.split(',')[1], 'base64'))
  const cible = nom === 'decor' ? join(SORTIE, 'decor-ps1.webp') : join(SORTIE, 'covers', `${JEUX[nom].toLowerCase()}${piste === EN_SERVICE ? '' : '-' + piste}.webp`)
  execFileSync('python3', ['-I', '-c', 'import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2], lossless=True, quality=100, method=6)', brut, cible])
  console.log(`${nom} → ${cible.replace(RACINE + '/', '')}`)
}
await nav.close(); serveur.close()
