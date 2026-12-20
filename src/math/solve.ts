import Fraction from './fraction'
import Polynomial from './polynomial'

export type Root =
    | { kind: 'fraction', value: Fraction }
    | { kind: 'decimal', value: number }

export type SolveResult =
    | { kind: 'roots', variable: string, roots: Root[] }
    | { kind: 'everyNumber' }
    | { kind: 'noSolution' }
    // Has solutions, or might, but this solver can't find them yet.
    | { kind: 'unsupported', reason: string }

// Solves polynomial = 0.
export function solve(polynomial: Polynomial): SolveResult {
    if (polynomial.isZero()) return { kind: 'everyNumber' }
    if (polynomial.isConstant()) return { kind: 'noSolution' }

    const variables = polynomial.variables()
    if (variables.length > 1) return unsupported('Equations with more than one variable')

    const degree = polynomial.degree()
    if (degree > 2) return unsupported('Equations with a power above 2')

    const a = coefficientOf(polynomial, 2)
    const b = coefficientOf(polynomial, 1)
    const c = coefficientOf(polynomial, 0)

    if (degree === 1) {
        return { kind: 'roots', variable: variables[0], roots: [{ kind: 'fraction', value: c.negate().divide(b) }] }
    }
    return solveQuadratic(b.divide(a), c.divide(a), variables[0])
}

// Solves x² + bx + c = 0. Larger root first.
function solveQuadratic(b: Fraction, c: Fraction, variable: string): SolveResult {
    const discriminant = b.multiply(b).subtract(new Fraction(4n).multiply(c))
    if (discriminant.sign() < 0) return unsupported('Equations with complex solutions')

    const exactSqrt = discriminant.sqrt()
    if (exactSqrt) {
        const half = new Fraction(1n, 2n)
        const larger = exactSqrt.subtract(b).multiply(half)
        const smaller = exactSqrt.add(b).negate().multiply(half)
        const values = larger.equals(smaller) ? [larger] : [larger, smaller]
        return { kind: 'roots', variable, roots: values.map(value => ({ kind: 'fraction', value })) }
    }

    // The usual formula loses digits when b and the square root nearly cancel. So use it only for the root
    // where they add up, and get the other from: the two roots multiply to c.
    const sqrt = Math.sqrt(discriminant.toNumber())
    const first = b.sign() > 0 ? (-b.toNumber() - sqrt) / 2 : (-b.toNumber() + sqrt) / 2
    const second = c.toNumber() / first

    // None of these can really be 0 here, so 0 or Infinity means a number didn't fit in a decimal.
    if ([sqrt, first, second].some(value => !Number.isFinite(value) || value === 0)) {
        return unsupported('Numbers this large or small')
    }

    const values = [first, second].sort((x, y) => y - x)
    return { kind: 'roots', variable, roots: values.map(value => ({ kind: 'decimal', value })) }
}

function coefficientOf(polynomial: Polynomial, power: number): Fraction {
    return polynomial.terms.find(term => term.totalPower() === power)?.coefficient ?? new Fraction(0n)
}

function unsupported(what: string): SolveResult {
    return { kind: 'unsupported', reason: `${what} can't be solved yet` }
}
