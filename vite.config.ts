import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: { include: ['tests/unit/**/*.test.ts'] },
  server: { proxy: { '/api': 'http://127.0.0.1:4173' } },
})
