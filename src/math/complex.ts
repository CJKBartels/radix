// A complex number re + im·i with decimal parts. Approximate by design: Muller's method needs square roots,
// which Fraction can't hold.
class Complex {
    readonly re: number;
    readonly im: number;

    constructor(re: number, im: number = 0) {
        this.re = re;
        this.im = im;
    }

    negate(): Complex {
        return new Complex(-this.re, -this.im);
    }

    add(other: Complex): Complex {
        return new Complex(this.re + other.re, this.im + other.im);
    }

    subtract(other: Complex): Complex {
        return new Complex(this.re - other.re, this.im - other.im);
    }

    multiply(other: Complex): Complex {
        return new Complex(
            this.re * other.re - this.im * other.im,
            this.re * other.im + this.im * other.re,
        );
    }

    // Smith's method: the textbook formula divides by c² + d², which overflows for large c or d
    // even when the answer fits.
    divide(other: Complex): Complex {
        const { re: c, im: d } = other;
        if (c === 0 && d === 0) {
            throw new Error("Cannot divide by zero");
        }

        if (Math.abs(c) >= Math.abs(d)) {
            const ratio = d / c;
            const scale = c + d * ratio;
            return new Complex((this.re + this.im * ratio) / scale, (this.im - this.re * ratio) / scale);
        }

        const ratio = c / d;
        const scale = c * ratio + d;
        return new Complex((this.re * ratio + this.im) / scale, (this.im * ratio - this.re) / scale);
    }

    // Distance from 0 (the modulus).
    abs(): number {
        return Math.hypot(this.re, this.im);
    }

    // The square root with a non-negative real part. Computes the larger of the two parts first and
    // derives the other by division, so the result never comes from subtracting two nearly equal numbers.
    sqrt(): Complex {
        if (this.re === 0 && this.im === 0) return new Complex(0);

        const r = this.abs();
        if (this.re >= 0) {
            const t = Math.sqrt((r + this.re) / 2);
            return new Complex(t, this.im / (2 * t));
        }

        const t = Math.sqrt((r - this.re) / 2);
        return new Complex(Math.abs(this.im) / (2 * t), this.im < 0 ? -t : t);
    }
}

export default Complex
