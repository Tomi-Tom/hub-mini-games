import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { configVitestRendu } from '@tombp/arcade/test'

/**
 * Le hub se teste avec le socle de rendu de son propre paquet — jsdom, la mise
 * en scène commune — mais ne lance pas les tests du paquet dans la même passe :
 * `packages/arcade` a sa configuration à lui, et le `test` de la racine
 * enchaîne les deux, dans cet ordre.
 */
export default defineConfig({
  plugins: [react()],
  ...configVitestRendu({
    test: {
      exclude: ['**/node_modules/**', 'packages/**'],
    },
  }),
})
