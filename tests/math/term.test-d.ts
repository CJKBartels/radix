// Type tests: run by `npm test` in Vitest's typecheck mode (see vite.config.ts), and by `npm run typecheck`.
// A `@ts-expect-error` comment makes the check FAIL if the line below it is NOT a type error.
// Nothing here runs: these lines only have to compile, or fail to compile, as marked.
import { test } from 'vitest'
import Fraction from '../../src/math/fraction'
import Term from '../../src/math/term'

test('Term has read-only powers', () => {
  const term = new Term(new Fraction(1n), { x: 1 })
  // @ts-expect-error: powers must be a read-only object
  term.powers.x = 9
})
