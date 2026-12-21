// vitest/config's defineConfig also knows about the "test" section.
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue({ template: { compilerOptions: { isCustomElement: tag => tag === 'math-field' } } })],
  test: {
    // Only look for tests in tests/, so the spikes' own files are never picked up.
    include: ['tests/**/*.test.ts'],
    // Also run type tests (*.test-d.ts): TypeScript checks them, and a type error counts as a failed test.
    typecheck: {
      enabled: true,
      include: ['tests/**/*.test-d.ts'],
    },
  },
})
