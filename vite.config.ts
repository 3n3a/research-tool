import { defineConfig } from 'vitest/config'

import pkg from './package.json' with { type: 'json' }

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  server: {
    // The api allows this origin in development
    port: 4200,
    strictPort: true,
  },
  preview: {
    port: 4200,
  },
  test: {
    environment: 'jsdom',
  },
})
