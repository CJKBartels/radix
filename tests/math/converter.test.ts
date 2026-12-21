import { describe, it, expect } from 'vitest'
import { parseEquation } from '../../src/math/converter'

function expectTerms(text: string, expected: [string, Record<string, number>][]) {
  const poly = parseEquation(text)
  expect(poly.terms.map(term => [term.coefficient.toString(), term.powers])).toEqual(expected)
}

describe('parseEquation: the basics', () => {
  it('reads a number', () => {
    expectTerms('7', [['7', {}]])
  })

  it('reads a variable', () => {
    expectTerms('x', [['1', { x: 1 }]])
  })

  it('reads decimals as exact fractions', () => {
    expectTerms('0.1', [['1/10', {}]])
  })

  it('reads whole numbers too big for a JavaScript number', () => {
    expectTerms('12345678901234567890', [['12345678901234567890', {}]])
  })

  it('handles implicit multiplication', () => {
    expectTerms('2x', [['2', { x: 1 }]])
    expectTerms('3(x + 1)', [
      ['3', { x: 1 }],
      ['3', {}],
    ])
  })

  it('handles unary minus and plus', () => {
    expectTerms('-x', [['-1', { x: 1 }]])
    expectTerms('+x', [['1', { x: 1 }]])
    expectTerms('-(x - 2)', [
      ['-1', { x: 1 }],
      ['2', {}],
    ])
  })
})

describe('parseEquation: expanding', () => {
  it('expands both sides and combines like terms', () => {
    // 3(x + 1)² = 2x − 0.5  →  3x² + 6x + 3 − 2x + 1/2  =  3x² + 4x + 7/2
    expectTerms('3(x+1)^2 = 2x - 0.5', [
      ['3', { x: 2 }],
      ['4', { x: 1 }],
      ['7/2', {}],
    ])
  })

  it('multiplies two brackets', () => {
    expectTerms('(x + 1)(x - 1)', [
      ['1', { x: 2 }],
      ['-1', {}],
    ])
  })

  it('works with more than one variable', () => {
    expectTerms('(x + y)^2', [
      ['1', { x: 2 }],
      ['2', { x: 1, y: 1 }],
      ['1', { y: 2 }],
    ])
  })

  it('cancels terms that add to zero', () => {
    expectTerms('x - x', [])
  })
})

describe('parseEquation: the equals sign', () => {
  it('moves everything to one side', () => {
    expectTerms('x^2 = 4', [
      ['1', { x: 2 }],
      ['-4', {}],
    ])
  })

  it('treats no equals sign as "= 0"', () => {
    expectTerms('x^2 + 1', [
      ['1', { x: 2 }],
      ['1', {}],
    ])
  })

  it('rejects more than one equals sign', () => {
    expect(() => parseEquation('x = 2 = 3')).toThrow("Only one '=' allowed")
  })

  it('rejects an empty side or empty input', () => {
    expect(() => parseEquation('x^2 =')).toThrow("Nothing on one side of '='")
    expect(() => parseEquation('= 4')).toThrow("Nothing on one side of '='")
    expect(() => parseEquation('   ')).toThrow('Nothing to solve')
  })
})

describe('parseEquation: division', () => {
  it('divides by a number', () => {
    expectTerms('x/2 = 3', [
      ['1/2', { x: 1 }],
      ['-3', {}],
    ])
  })

  it('divides several variables by a number', () => {
    // Would fail if the converter used Polynomial.divide, which handles one variable only.
    expectTerms('(x + y)/2', [
      ['1/2', { x: 1 }],
      ['1/2', { y: 1 }],
    ])
  })

  it('divides by a fraction', () => {
    expectTerms('x / (1/2)', [['2', { x: 1 }]])
  })

  it('rejects dividing by anything with a variable', () => {
    expect(() => parseEquation('1/x = 2')).toThrow('Can only divide by a number')
    // This one divides evenly, but would "find" x = 1, where the original is undefined.
    expect(() => parseEquation('(x^2 - 1)/(x - 1) = 2')).toThrow('Can only divide by a number')
  })

  it('rejects dividing by zero', () => {
    expect(() => parseEquation('x/0')).toThrow('Cannot divide by zero')
    expect(() => parseEquation('x/(1 - 1)')).toThrow('Cannot divide by zero')
  })
})

describe('parseEquation: powers', () => {
  it('accepts an exponent that works out to a number', () => {
    expectTerms('x^(1+1)', [['1', { x: 2 }]])
  })

  it('accepts an exponent of 0, which is the zero polynomial', () => {
    expectTerms('x^0', [['1', {}]])
    expectTerms('x^(1-1)', [['1', {}]])
  })

  it('rejects an exponent with a variable', () => {
    expect(() => parseEquation('x^y')).toThrow('Exponent must be a number')
    expect(() => parseEquation('2^x = 8')).toThrow('Exponent must be a number')
  })

  it('rejects negative and fractional exponents', () => {
    expect(() => parseEquation('x^-1')).toThrow('Exponent must be a whole number 0 or above')
    expect(() => parseEquation('x^(1/2)')).toThrow('Exponent must be a whole number 0 or above')
  })

  it('rejects an exponent that only rounds to a whole number', () => {
    expect(() => parseEquation('x^(100000000000000000001/100000000000000000000)')).toThrow(
      'Exponent must be a whole number 0 or above',
    )
  })
})

describe('parseEquation: unsupported input (allowlist)', () => {
  it('rejects function calls', () => {
    expect(() => parseEquation('sin(x) = 0')).toThrow('Unsupported: sin(x)')
  })

  it('rejects operators outside the list, not only functions', () => {
    expect(() => parseEquation('x! = 6')).toThrow('Unsupported')
    expect(() => parseEquation('x % 2 = 1')).toThrow('Unsupported')
    expect(() => parseEquation('x > 2')).toThrow('Unsupported')
  })

  it('rejects constants that are not numbers', () => {
    expect(() => parseEquation('"abc"')).toThrow('Unsupported')
    expect(() => parseEquation('true')).toThrow('Unsupported')
  })

  it('does not mistake a function name for a variable', () => {
    expect(() => parseEquation('sqrt(x) = 2')).toThrow('Unsupported: sqrt(x)')
    expect(() => parseEquation('sqrt(x)(1)/(2)')).toThrow('Unsupported: sqrt(x)')
  })
})

// The inputs are what MathLive's 'ascii-math' output really looks like.
describe('parseEquation: text from MathLive', () => {
  it('multiplies a variable by a bracket', () => {
    expectTerms('x(x+1)', [['1', { x: 2 }], ['1', { x: 1 }]])
    expectTerms('2x(x+1)', [['2', { x: 2 }], ['2', { x: 1 }]])
    expectTerms('x_1(x_1+1)', [['1', { x_1: 2 }], ['1', { x_1: 1 }]])
  })

  it('multiplies a fraction by what follows it', () => {
    expectTerms('(1)/(2)x', [['1/2', { x: 1 }]])
    expectTerms('(1)/(2)x^2', [['1/2', { x: 2 }]])
    expectTerms('(1)/(2)(4)', [['2', {}]])
    expectTerms('(x)/(2)(x)/(3)', [['1/6', { x: 2 }]])
  })

  it('raises the whole fraction to a power', () => {
    expectTerms('(3)/(2)^2', [['9/4', {}]])
    expectTerms('-(3)/(2)^2', [['-9/4', {}]])
    expectTerms('((3)/(2))^2', [['9/4', {}]])
  })

  it('handles what comes before a fraction', () => {
    expectTerms('x(1)/(2)', [['1/2', { x: 1 }]])
    expectTerms('x^(10)(1)/(2)', [['1/2', { x: 10 }]])
  })

  it('handles fractions inside fractions', () => {
    expectTerms('((1)/(2))/(3)x', [['1/6', { x: 1 }]])
    expectTerms('(1)/((1)/(2))x', [['2', { x: 1 }]])
    expectTerms('(x(x+1))/(2)', [['1/2', { x: 2 }], ['1/2', { x: 1 }]])
  })

  it('still rejects a variable on the bottom', () => {
    expect(() => parseEquation('(1)/(2x)=1')).toThrow('Can only divide by a number')
  })

  it('does not treat an exponent as the top of a fraction', () => {
    expectTerms('x^(10)/(2)', [['1/2', { x: 10 }]])
  })

  it('reports unmatched brackets and empty boxes as errors', () => {
    expect(() => parseEquation('(1)/(2')).toThrow()
    expect(() => parseEquation('1)/(2)')).toThrow()
    expect(() => parseEquation('(1)/(())')).toThrow()
  })
})
