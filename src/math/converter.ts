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

    const left = toPolynomial(math.parse(sides[0]))
    const right = sides.length === 2 ? toPolynomial(math.parse(sides[1])) : Polynomial.zeroPolynomial()
    return left.subtract(right)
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

    // x(x + 1) also ends up here: math.js reads it as calling a function named x.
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
