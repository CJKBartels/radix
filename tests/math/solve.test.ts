import { describe, it, expect } from 'vitest'
import { parseEquation } from '../../src/math/converter'
import { solve } from '../../src/math/solve'

const solveText = (text: string) => solve(parseEquation(text))

function exactRoots(text: string): string[] {
  const result = solveText(text)
  if (result.kind !== 'roots') throw new Error(`Expected roots, got ${result.kind}`)
  return result.roots.map(root => {
    if (root.kind !== 'fraction') throw new Error(`Expected a fraction, got ${root.kind}`)
    return root.value.toString()
  })
}

function decimalRoots(text: string): number[] {
  const result = solveText(text)
  if (result.kind !== 'roots') throw new Error(`Expected roots, got ${result.kind}`)
  return result.roots.map(root => {
    if (root.kind !== 'decimal') throw new Error(`Expected a decimal, got ${root.kind}`)
    return root.value
  })
}

describe('solve: linear', () => {
  it('solves exactly', () => {
    expect(exactRoots('2x + 3 = 0')).toEqual(['-3/2'])
    expect(exactRoots('5x = 0')).toEqual(['0'])
  })

  it('reports which variable was solved for', () => {
    expect(solveText('t = 1')).toMatchObject({ kind: 'roots', variable: 't' })
  })

  it('goes by the degree after simplifying', () => {
    expect(exactRoots('x^2 + x = x^2 + 1')).toEqual(['1'])
    expect(exactRoots('x + y = y + 2')).toEqual(['2'])
  })
})

describe('solve: quadratic with fraction roots', () => {
  it('lists the larger root first, whatever the sign of x²', () => {
    expect(exactRoots('x^2 = 4')).toEqual(['2', '-2'])
    expect(exactRoots('-x^2 + 4 = 0')).toEqual(['2', '-2'])
  })

  it('handles missing terms and fraction roots', () => {
    expect(exactRoots('x^2 = 3x')).toEqual(['3', '0'])
    expect(exactRoots('6x^2 - 5x + 1 = 0')).toEqual(['1/2', '1/3'])
  })

  it('lists a repeated root once', () => {
    expect(exactRoots('(x - 1)^2 = 0')).toEqual(['1'])
    expect(exactRoots('x^2 = 0')).toEqual(['0'])
  })
})

describe('solve: quadratic with decimal roots', () => {
  it('finds irrational roots', () => {
    const [a, b] = decimalRoots('x^2 = 2')
    expect(a).toBeCloseTo(Math.SQRT2, 14)
    expect(b).toBeCloseTo(-Math.SQRT2, 14)

    const [c, d] = decimalRoots('x^2 - x - 1 = 0')
    expect(c).toBeCloseTo((1 + Math.sqrt(5)) / 2, 14)
    expect(d).toBeCloseTo((1 - Math.sqrt(5)) / 2, 14)
  })

  it('keeps its digits when b is much bigger than c', () => {
    // The plain formula gives 7.45e-9 for the small root instead of 1e-8.
    expect(decimalRoots('x^2 - 100000000x + 1 = 0')[1] / 1e-8).toBeCloseTo(1, 14)
    expect(decimalRoots('x^2 + 100000000x + 1 = 0')[0] / -1e-8).toBeCloseTo(1, 14)
  })

  it('says so when a number does not fit in a decimal', () => {
    expect(solveText('x^2 = 2 * 10^401').kind).toBe('unsupported')
    expect(solveText('x^2 = 2 / 10^401').kind).toBe('unsupported')
  })
})

describe('solve: results without roots', () => {
  it('recognizes equations that are always true', () => {
    expect(solveText('x = x')).toEqual({ kind: 'everyNumber' })
    expect(solveText('2(x + 1) = 2x + 2')).toEqual({ kind: 'everyNumber' })
  })

  it('recognizes equations that are never true', () => {
    expect(solveText('5 = 3')).toEqual({ kind: 'noSolution' })
    expect(solveText('x = x + 1')).toEqual({ kind: 'noSolution' })
  })

  it('separates "not yet" from "no solution"', () => {
    for (const text of ['x^3 = 8', 'x^2 = -1', 'x + y = 2', 'x*y = 1']) {
      expect(solveText(text).kind).toBe('unsupported')
    }
  })
})
