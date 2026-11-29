// vitest/config's defineConfig also knows about the "test" section.
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  test: {
    // Only look for tests in src/, so the spikes' own files are never picked up.
    include: ['src/**/*.test.ts'],
    // Also run type tests (*.test-d.ts): TypeScript checks them, and a type error counts as a failed test.
    typecheck: {
      enabled: true,
      include: ['src/**/*.test-d.ts'],
    },
  },
})
