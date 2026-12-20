// Type tests: run by `npm test` in Vitest's typecheck mode (see vite.config.ts), and by `npm run typecheck`.
// A `@ts-expect-error` comment makes the check FAIL if the line below it is NOT a type error.
// Nothing here runs: these lines only have to compile, or fail to compile, as marked.
import { test } from 'vitest'
import Fraction from '../../src/math/fraction'
import Polynomial from '../../src/math/polynomial'
import Term from '../../src/math/term'

test('Polynomial has a read-only terms array', () => {
  const five = new Term(new Fraction(5n), {})
  const poly = new Polynomial([five])
  // @ts-expect-error: terms must be a read-only array
  poly.terms.push(five)
  // @ts-expect-error: terms must be a read-only array
  poly.terms.sort()
  // @ts-expect-error: terms must be a read-only array
  poly.terms[0] = five
})
