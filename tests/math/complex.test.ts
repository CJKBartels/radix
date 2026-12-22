import { describe, it, expect } from 'vitest'
import Complex from '../../src/math/complex'

const c = (re: number, im: number) => new Complex(re, im)

function expectComplex(actual: Complex, re: number, im: number) {
  expect(actual.re).toBeCloseTo(re, 12)
  expect(actual.im).toBeCloseTo(im, 12)
}

describe('Complex arithmetic', () => {
  it('defaults the imaginary part to 0', () => {
    expectComplex(new Complex(5), 5, 0)
  })

  it('negates', () => {
    expectComplex(c(1, -2).negate(), -1, 2)
  })

  it('adds and subtracts part by part', () => {
    expectComplex(c(1, 2).add(c(3, -5)), 4, -3)
    expectComplex(c(1, 2).subtract(c(3, -5)), -2, 7)
  })

  it('multiplies using i² = -1', () => {
    expectComplex(c(0, 1).multiply(c(0, 1)), -1, 0)
    expectComplex(c(1, 2).multiply(c(3, 4)), -5, 10)
  })

  it('divides', () => {
    expectComplex(c(-5, 10).divide(c(3, 4)), 1, 2)
    expectComplex(c(1, 0).divide(c(0, 1)), 0, -1)
  })

  it('divides when the imaginary part of the divisor is larger', () => {
    expectComplex(c(-5, 10).divide(c(1, 2)), 3, 4)
  })

  it('divides huge numbers without overflowing', () => {
    // The textbook formula computes 1e300² = Infinity here and returns 0.
    expectComplex(c(1e300, 1e300).divide(c(1e300, 1e300)), 1, 0)
  })

  it('rejects dividing by zero', () => {
    expect(() => c(1, 1).divide(c(0, 0))).toThrow('Cannot divide by zero')
  })

  it('gives the distance from 0', () => {
    expect(c(3, -4).abs()).toBe(5)
  })
})

describe('Complex.sqrt', () => {
  it('takes the root of a positive real', () => {
    expectComplex(c(4, 0).sqrt(), 2, 0)
  })

  it('takes the root of a negative real', () => {
    expectComplex(c(-4, 0).sqrt(), 0, 2)
  })

  it('takes the root of zero', () => {
    expectComplex(c(0, 0).sqrt(), 0, 0)
  })

  it('returns the root with a non-negative real part', () => {
    expectComplex(c(3, -4).sqrt(), 2, -1)
    expectComplex(c(-3, 4).sqrt(), 1, 2)
    expectComplex(c(-3, -4).sqrt(), 1, -2)
  })

  it('squares back to the original', () => {
    for (const z of [c(2, 7), c(-6, 1), c(-1e-8, 3), c(5, -1e-10)]) {
      const root = z.sqrt()
      expectComplex(root.multiply(root), z.re, z.im)
    }
  })

  it('keeps the small part accurate when the other part dominates', () => {
    // The textbook formula gets im = sqrt((r - re) / 2), where r and re nearly cancel and the answer is lost.
    const root = c(1e10, 1).sqrt()
    expect(root.im).toBeCloseTo(1 / (2 * Math.sqrt(1e10)), 18)
  })
})
