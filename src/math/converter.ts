// The only file that uses math.js. Its node types must not leave here, so the parser can be swapped.
import {
    create,
    parseDependencies,
    fractionDependencies,
    isConstantNode,
    isFraction,
    isOperatorNode,
    isParenthesisNode,
    isSymbolNode,
    type Fraction as MathFraction,
    type MathNode,
} from 'mathjs'
import Fraction from './fraction'
import Polynomial from './polynomial'
import Term from './term'

// 'Fraction' keeps decimals exact: 0.1 is read as 1/10.
const math = create({ parseDependencies, fractionDependencies }, { number: 'Fraction' })

// Returns left side minus right side, so a solution is where the result equals zero.
export function parseEquation(text: string): Polynomial {
    const sides = text.split('=')
    if (sides.length > 2) throw new Error("Only one '=' allowed")
    // math.js doesn't reject an empty string, so empty sides are caught here.
    if (sides.some(side => side.trim() === '')) {
        throw new Error(sides.length === 1 ? 'Nothing to solve' : "Nothing on one side of '='")
    }

    const [left, right = Polynomial.zeroPolynomial()] = sides.map(side => toPolynomial(math.parse(prepare(side))))
    return left.subtract(right)
}

// Rewrites text that math.js would read differently from how it looks on screen.
function prepare(text: string): string {
    return wrapFractions(addTimesAfterVariables(text))
}

// x(x + 1) becomes x*(x + 1), because math.js would call a function named x.
// Only single letters, with an optional subscript like x_1, so that sqrt(x) stays a function.
function addTimesAfterVariables(text: string): string {
    return text.replace(/(?<![A-Za-z_])([A-Za-z](?:_\w+)?)\s*\(/g, '$1*(')
}

// (3)/(2)^2 becomes ((3)/(2))^2. MathLive writes every fraction as (top)/(bottom), and math.js would apply
// whatever follows to the bottom only.
function wrapFractions(text: string): string {
    const before = new Map<number, string>()
    const after = new Map<number, string>()

    for (let i = 0; i < text.length; i++) {
        if (text.slice(i - 1, i + 2) !== ')/(') continue

        const start = matchingBracket(text, i - 1, -1)
        const end = matchingBracket(text, i + 1, 1)
        // In x^(10)/(2), the (10) is an exponent, not the top of a fraction.
        if (start === -1 || end === -1 || text[start - 1] === '^') continue

        before.set(start, (before.get(start) ?? '') + '(')
        after.set(end, (after.get(end) ?? '') + ')')
    }

    return text.split('').map((char, i) => (before.get(i) ?? '') + char + (after.get(i) ?? '')).join('')
}

// Index of the bracket that pairs with the one at `from`, or -1. `step` is 1 to search right, -1 to search left.
function matchingBracket(text: string, from: number, step: 1 | -1): number {
    let depth = 0
    for (let i = from; i >= 0 && i < text.length; i += step) {
        if (text[i] === '(') depth += step
        if (text[i] === ')') depth -= step
        if (depth === 0) return i
    }
    return -1
}

function toPolynomial(node: MathNode): Polynomial {
    if (isConstantNode(node)) {
        if (!isFraction(node.value)) throw new Error(`Unsupported: ${show(node)}`)
        return new Polynomial([new Term(toFraction(node.value), {})])
    }

    if (isSymbolNode(node)) {
        // pi, e and i are treated as variables too.
        return new Polynomial([new Term(new Fraction(1n), { [node.name]: 1 })])
    }

    if (isParenthesisNode(node)) {
        return toPolynomial(node.content)
    }

    if (isOperatorNode(node)) {
        const args = node.args.map(toPolynomial)

        switch (node.fn) {
            case 'add': return args[0].add(args[1])
            case 'subtract': return args[0].subtract(args[1])
            case 'multiply': return args[0].multiply(args[1])
            case 'unaryMinus': return args[0].negate()
            case 'unaryPlus': return args[0]
            case 'divide': return divideByConstant(args[0], args[1])
            case 'pow': return raiseToConstant(args[0], args[1])
        }
    }

    throw new Error(`Unsupported: ${show(node)}`)
}

function toFraction(value: MathFraction): Fraction {
    // s is the sign; n is never negative.
    return new Fraction(value.s * value.n, value.d)
}

function show(node: MathNode): string {
    // math.js would print the number 1 as "1/1".
    return node.toString({
        handler: (inner: MathNode) =>
            isConstantNode(inner) && isFraction(inner.value) ? toFraction(inner.value).toString() : undefined,
    })
}

// Dividing by a variable is rejected even when it divides evenly, because cancelling can create
// a fake solution: x²/x = 0 has no solution, but cancelling gives x = 0.
function divideByConstant(dividend: Polynomial, divisor: Polynomial): Polynomial {
    if (!divisor.isConstant()) throw new Error('Can only divide by a number')
    const value = divisor.constantValue()
    if (value.isZero()) throw new Error('Cannot divide by zero')

    // Not Polynomial.divide, which handles only one variable and would fail on (x + y)/2.
    const reciprocal = new Fraction(1n).divide(value)
    return dividend.multiply(new Polynomial([new Term(reciprocal, {})]))
}

function raiseToConstant(base: Polynomial, exponent: Polynomial): Polynomial {
    if (!exponent.isConstant()) throw new Error('Exponent must be a number')
    const value = exponent.constantValue()
    if (value.denominator !== 1n) throw new Error('Exponent must be a whole number 0 or above')
    return base.pow(Number(value.numerator))
}
