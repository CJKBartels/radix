import Fraction from "./fraction.js"
import Term from "./term.js"

class Polynomial {
    // `readonly Term[]` is an array with no push, sort or index assignment.
    // (`readonly` before the name alone would only stop `poly.terms = ...`, not changes to the array.)
    readonly terms: readonly Term[]

    // Takes a read-only array too, so a polynomial can pass its own `terms` to a new Polynomial.
    constructor(terms: readonly Term[]) {
        const sorted = [...terms].sort((a, b) => a.compareTo(b))

        for (let i = 0; i < sorted.length - 1; i++) {
            const currentTerm = sorted[i]
            let currentCoefficient = currentTerm.coefficient
            for (let j = i + 1; j < sorted.length; j++) {
                const futureTerm = sorted[j]

                if (currentTerm.compareTo(futureTerm) === 0) {
                    currentCoefficient = currentCoefficient.add(futureTerm.coefficient)
                    sorted[j] = Term.zeroTerm()
                } else break
            }

            sorted[i] = new Term(currentCoefficient, currentTerm.powers)
        }

        const noZeroTerms = sorted.filter(term => !term.coefficient.isZero())
        this.terms = noZeroTerms
    }


    isZero(): boolean {
        return this.terms.length === 0
    }

    equals(other: Polynomial): boolean {
        return this.subtract(other).isZero()
    }

    add(other: Polynomial): Polynomial {
        return new Polynomial([...this.terms, ...other.terms])
    }

    subtract(other: Polynomial): Polynomial {
        return this.add(other.negate())
    }

    negate(): Polynomial {
        return new Polynomial(this.terms.map((t) => t.negate()))
    }

    multiply(other: Polynomial): Polynomial {
        const terms: Term[] = []

        for (const a of this.terms) {
            for (const b of other.terms) {
                terms.push(a.multiply(b))
            }
        }

        return new Polynomial(terms)
    }

    // Raises the polynomial to a whole-number power by multiplying it by itself:
    // (x + 1).pow(2) is (x + 1)(x + 1) = x² + 2x + 1. The converter uses this to expand `^`.
    pow(exponent: number): Polynomial {
        if (!Number.isInteger(exponent) || exponent < 0) {
            throw new Error("Exponent must be a whole number 0 or above")
        }

        // Anything to the power 0 is 1. That includes 0⁰, the usual convention in algebra.
        let result = new Polynomial([new Term(new Fraction(1n), {})])
        for (let i = 0; i < exponent; i++) {
            result = result.multiply(this)
        }
        return result
    }

    degree(): number {
        if (this.terms.length == 0) return -Infinity
        return this.terms[0].totalPower()
    }

    isConstant(): boolean {
        // The zero polynomial's degree is −Infinity, not 0.
        return this.isZero() || this.degree() === 0
    }

    constantValue(): Fraction {
        if (!this.isConstant()) throw new Error("Polynomial is not a constant")
        if (this.isZero()) return new Fraction(0n)
        return this.terms[0].coefficient
    }

    variables(): string[] {
        return [...new Set(this.terms.flatMap(term => Object.keys(term.powers)))].sort()
    }

    leadingTerm(): Term {
        if (this.terms.length == 0) throw new Error("Zero polynomial has no leading term")
        return this.terms[0]
    }

    static zeroPolynomial(): Polynomial {
        return new Polynomial([])
    }

    divide(divisor: Polynomial): { quotient: Polynomial, remainder: Polynomial } {
        if (divisor.terms.length === 0) throw new Error("Cannot divide by zero");

        if (this.terms.length === 0)
            return { quotient: Polynomial.zeroPolynomial(), remainder: Polynomial.zeroPolynomial() }

        const tV = this.terms.reduce<string[]>((acc, cv) =>
            [...acc, ...Object.keys(cv.powers)]
            , [])

        const dV = divisor.terms.reduce<string[]>((acc, cv) =>
            [...acc, ...Object.keys(cv.powers)]
            , [])

        const aV = [...tV, ...dV]

        if (aV.some(v => v !== aV[0])) throw new Error("Division supports only one variable")

        let quotient: Polynomial = Polynomial.zeroPolynomial()
        // Safe to start from `this` itself: a Polynomial never changes, and the loop only reassigns `remainder`.
        // eslint-disable-next-line @typescript-eslint/no-this-alias
        let remainder: Polynomial = this

        while (remainder.degree() >= divisor.degree()) {
            const leadDiv = remainder.leadingTerm().divide(divisor.leadingTerm())
            remainder = remainder.subtract(divisor.multiply(new Polynomial([leadDiv])))
            quotient = quotient.add(new Polynomial([leadDiv]))
        }

        return { quotient: quotient, remainder: remainder }
    }
}


export default Polynomial

