import { defineConfig } from 'vitest/config'

/* Le paquet ne peut pas se consommer par son propre nom avant d'être
   construit : il pointe donc sur la source. Les jeux, eux, passent par
   `@tombp/arcade/test`. */
export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
})
