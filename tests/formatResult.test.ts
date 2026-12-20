import { describe, it, expect } from 'vitest'
import { formatResult } from '../src/formatResult'
import { parseEquation } from '../src/math/converter'
import { solve } from '../src/math/solve'

describe('typed text to displayed answer', () => {
  it.each([
    ['x^2 = 4', ['x = 2', 'x = -2']],
    ['2t = 1', ['t = 1/2']],
    ['x^2 = 2', ['x ≈ 1.414213562', 'x ≈ -1.414213562']],
    ['x = x', ['Every number is a solution']],
    ['5 = 3', ['No solution']],
    ['x^3 = 8', ["Equations with a power above 2 can't be solved yet"]],
  ])('%s', (text, expected) => {
    expect(formatResult(solve(parseEquation(text)))).toEqual(expected)
  })
})
