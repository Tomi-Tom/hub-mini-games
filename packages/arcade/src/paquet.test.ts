import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'

/* Sous Windows, `npm` est un `.cmd` que `execFileSync` ne trouve qu'à travers
   un shell — et depuis les correctifs de sécurité de Node 20, il l'exige.
   Ailleurs, le shell ne sert à rien et peut au contraire mélanger les
   arguments : on ne l'allume que là où il manque. */
const SHELL_WINDOWS = process.platform === 'win32'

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

  /**
   * Motustom l'a signalé : un avertissement par module à chaque `vitest`, chez
   * les onze. Les `dist/*.js` portent un `//# sourceMappingURL`, la carte
   * désigne `../src/*.tsx`, et `files: ["dist"]` ne met pas `src` dans
   * l'archive. Une carte qui désigne un fichier absent n'aide personne et
   * parle à chaque démarrage.
   *
   * Le test porte sur le contrat, pas sur le réglage : peu importe que la
   * source soit embarquée dans la carte ou livrée à côté, il faut qu'on puisse
   * la trouver depuis l'archive.
   */
  /* Une minute, parce que ce test appelle vraiment `npm pack` : c'est npm qui
     décide ce que l'archive emporte, et le réimplémenter ici reviendrait à
     tester notre lecture de `files` plutôt que l'archive. Le budget est celui
     du sous-processus, pas celui d'une assertion qu'on assouplit. */
  it('ne promet aucune carte de source que son archive ne tienne', { timeout: 60_000 }, () => {
    const brut = execFileSync('npm', ['pack', '--dry-run', '--json'], {
      cwd: RACINE,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: SHELL_WINDOWS,
    })
    const livres = new Set<string>(
      (JSON.parse(brut) as { files: { path: string }[] }[])[0].files.map((f) => f.path),
    )

    const manquants: string[] = []
    const porteurs = [...livres].filter(
      (f) => f.startsWith('dist/') && (f.endsWith('.js') || f.endsWith('.d.ts')),
    )
    for (const chemin of porteurs) {
      const code = readFileSync(join(RACINE, chemin), 'utf8')
      const m = /\/\/#\s*sourceMappingURL=(.+)\s*$/.exec(code.trimEnd())
      if (!m) continue
      const carteChemin = join(chemin, '..', m[1].trim()).replaceAll('\\', '/')
      if (!livres.has(carteChemin)) {
        manquants.push(`${chemin} → ${carteChemin} (carte absente de l'archive)`)
        continue
      }
      const carte = JSON.parse(readFileSync(join(RACINE, carteChemin), 'utf8')) as {
        sources: string[]
        sourcesContent?: (string | null)[]
      }
      carte.sources.forEach((src, i) => {
        if (carte.sourcesContent?.[i]) return // embarquée : rien à livrer
        const vise = join(carteChemin, '..', src).replaceAll('\\', '/')
        if (!livres.has(vise)) manquants.push(`${carteChemin} → ${vise} (source absente de l'archive)`)
      })
    }
    expect(manquants).toEqual([])
  })

  it("se charge sous Node, sans empaqueteur pour rattraper l'adresse", () => {
    // Construit si besoin : le test doit pouvoir répondre tout seul, et c'est
    // précisément le fichier livré qu'il s'agit de charger.
    if (!existsSync(join(DIST, 'index.js'))) {
      execFileSync('npm', ['run', 'build'], {
        cwd: RACINE,
        stdio: 'pipe',
        shell: SHELL_WINDOWS,
      })
    }
    /* Le chargeur ESM de Node exige une URL, pas un chemin : sous Windows,
       `D:\…` n'a pas de schéma et est refusé net. `pathToFileURL` rend
       l'adresse sur n'importe quelle plateforme. */
    const sortie = execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `const m = await import(${JSON.stringify(pathToFileURL(join(DIST, 'index.js')).href)});
         process.stdout.write([...Object.keys(m)].sort().join(','))`,
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    )
    const exports = sortie.split(',')
    expect(exports).toContain('FICHES')
    expect(exports).toContain('BoutonSon')
    expect(exports).toContain('deverrouiller')
    expect(exports).toContain('EcranFin')
    // Le son d'un jeu passe par eux : c'est ce qui lui fait suivre le bouton de son.
    expect(exports).toContain('contexte')
    expect(exports).toContain('bus')
  })
})
