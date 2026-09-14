import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Le paquet vu de l'extérieur, c'est-à-dire par Node.
 *
 * Bataillotom l'a signalé : `import('@tombp/arcade')` tombait en
 * `ERR_MODULE_NOT_FOUND`. `dist/index.js` réexportait depuis `'./fiches'`, sans
 * extension — une forme que les empaqueteurs acceptent et que Node refuse. Les
 * onze jeux le contournaient chacun de leur côté, par un
 * `test.server.deps.inline` dans leur configuration Vite : onze contournements
 * pour un défaut, et aucun qui dise pourquoi.
 *
 * Les tests de rendu ne pouvaient pas le voir : Vite résout comme un
 * empaqueteur, donc le paquet marchait partout sauf là où on le charge
 * vraiment.
 */

/* `process.cwd()` et non `import.meta.url` : sous jsdom, l'adresse du module
   n'est pas une adresse de fichier. Vitest part de la racine du paquet. */
const RACINE = process.cwd()
const SRC = join(RACINE, 'src')
const DIST = join(RACINE, 'dist')

function fichiers(dossier: string): string[] {
  return readdirSync(dossier).flatMap((n) => {
    const p = join(dossier, n)
    return statSync(p).isDirectory() ? fichiers(p) : [p]
  })
}

describe('le paquet, vu de Node', () => {
  it('écrit ses importations relatives avec leur extension', () => {
    const fautives: string[] = []
    for (const f of fichiers(SRC)) {
      if (!/\.tsx?$/.test(f)) continue
      const texte = readFileSync(f, 'utf8')
      for (const m of texte.matchAll(/(?:from|import\()\s*'(\.[^']*)'/g)) {
        if (!/\.(js|css|json)$/.test(m[1])) fautives.push(`${f.slice(SRC.length + 1)} → ${m[1]}`)
      }
    }
    expect(fautives).toEqual([])
  })

  it("se charge sous Node, sans empaqueteur pour rattraper l'adresse", () => {
    // Construit si besoin : le test doit pouvoir répondre tout seul, et c'est
    // précisément le fichier livré qu'il s'agit de charger.
    if (!existsSync(join(DIST, 'index.js'))) {
      execFileSync('npm', ['run', 'build'], { cwd: RACINE, stdio: 'pipe' })
    }
    const sortie = execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `const m = await import(${JSON.stringify(join(DIST, 'index.js'))});
         process.stdout.write([...Object.keys(m)].sort().join(','))`,
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    )
    const exports = sortie.split(',')
    expect(exports).toContain('FICHES')
    expect(exports).toContain('BoutonSon')
    expect(exports).toContain('deverrouiller')
    expect(exports).toContain('EcranFin')
  })
})
