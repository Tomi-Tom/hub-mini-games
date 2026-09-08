import { defineConfig } from 'vitest/config'

/**
 * Le hub ne lance pas les tests de son propre paquet dans la même passe.
 *
 * `packages/arcade` a sa configuration à lui — jsdom, la mise en scène commune
 * — et la laisser tomber dans le glob du hub la ferait tourner sans jsdom, donc
 * échouer sur `document is not defined` pour une raison qui n'a rien à voir
 * avec ce qu'on teste. Le `test` de la racine enchaîne les deux, dans cet ordre.
 */
export default defineConfig({
  test: {
    exclude: ['**/node_modules/**', 'packages/**'],
  },
})
