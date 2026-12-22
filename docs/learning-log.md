# Learning Log

Design decisions and lessons from working in this codebase.
Newest entries at the top.

## 2026-12-22 — Complex numbers: our own class

- **Tags:** design, limits
- **Task:** choose how to store complex numbers for Muller's Method, which finds approximate roots.
- **Decision:** our own immutable `Complex` class, with decimal real and imaginary parts. Decimals fit because Muller takes a square root at every step, which `Fraction` can't hold, and its roots are approximate anyway. Division and square root are arranged to avoid overflow and lost digits. Checked: `(1e300 + 1e300i)` divided by itself gives 1, and the square root of `1e10 + i` keeps its small imaginary part.
- **Alternatives considered:** math.js's `Complex` (would spread math.js beyond `converter.ts`, and our own class maps more directly onto C++'s `std::complex` if a solver is ported). `Fraction` parts (can't hold most square roots).
- **Lesson:** two formulas can be equal on paper but not in decimals. Choosing the one that avoids losing digits is called *numerical stability*.
- **Revisit:** when a computed root should count as real. The plan is a relative cutoff: treat the root as real when its imaginary part is tiny compared to the root's size. In phase 5, consider Sturm's theorem, which counts the real roots exactly from the fraction coefficients, as a check on the cutoff. It needs the derivative, which is built in that phase.

## 2026-12-21 — Math input: MathLive

- **Tags:** research-input, choice-frontend, limits
- **Task:** decide how users type equations.
- **Decision:** MathLive, an input field that shows math as it is typed. It was chosen for user convenience: fractions and exponents look like they do on paper. Its ASCII text output goes to the existing math.js converter, which first fixes two differences. Whole fractions get their own brackets, because math.js read `(3)/(2)^2` as 3/4 instead of 9/4. A lone letter before a bracket gets a `*`, because math.js read `x(x+1)` as a function call. Checked in the browser: `(1)/(2)x=3` gives 6, `x(x+1)=6` gives 2 and -3, and `sqrt(x)=2` is rejected with a message.
- **Alternatives considered:** a plain text box (users would have to write fractions and exponents as code). MathLive's MathML output (math.js can't read it, and it left out the multiplication sign when the brackets were auto-sizing).
- **Lesson:** the same text can mean different things to two programs. On screen, a fraction bar groups what's above and below it. Plain text loses that grouping, so it has to be put back where the two programs meet.
- **Revisit:** if MathLive writes other text that math.js misreads. Each fix belongs in the converter's `prepare` step.

## 2026-12-20 — Solver results: labelled kinds at two levels

- **Tags:** design, limits
- **Task:** decide what the solver returns, so the page can tell apart roots, "every number works", "no solution" and "can't solve this yet".
- **Decision:** every result has a `kind`: `roots`, `everyNumber`, `noSolution` or `unsupported` (with a reason). Each root has its own `kind`: `fraction` or `decimal` for now. Planned for phase 5: a `radical` root stored as `a + b√c`, which covers every root of a quadratic with fraction coefficients.
- **Alternatives considered:** returning polynomials (can't hold √2 or say "every number works"). A plain list of numbers (an empty list could mean "no solution" or "can't solve yet"). Labelling the whole result as radical (`x^3 - 2x = 0` has both fraction and radical roots). Storing equations as trees too (`x + x` and `2x` would be different shapes, so every solver would have to simplify first).
- **Lesson:** when a function can end in different ways, give each one a name instead of hiding it in a special value. In TypeScript this is a *discriminated union*, and the compiler can report a case nobody handled.
- **Revisit:** complex roots in phase 4, radicals in phase 5, answers with a free variable (`x = 2 − y`) in phase 6. Roots inside roots are still undecided.

## 2026-12-20 — Quadratics: avoiding lost digits

- **Tags:** research-solving, limits
- **Task:** compute decimal roots of a quadratic without losing accuracy.
- **Decision:** if the square root is exact, return exact fractions. Otherwise use the quadratic formula only for the root where `−b` and the square root add up, and get the other by dividing `c` by it, since the roots of `x² + bx + c` multiply to `c`. Checked: for `x^2 - 100000000x + 1 = 0`, the plain formula gives a small root of 7.45e-9, and this gives 1e-8.
- **Alternatives considered:** the plain formula for both roots (about 25% off in that example).
- **Lesson:** subtracting two nearly equal decimals leaves mostly rounding error (*catastrophic cancellation*). Rearranging the formula can avoid the subtraction.
- **Revisit:** numbers too large or small for a JavaScript decimal are reported as unsupported.

## 2026-12-20 — Converter: equation text to one Polynomial

- **Tags:** design, choice-parser, limits
- **Task:** decide how typed equations become a `Polynomial`, and which input to reject.
- **Decision:** split the text on `=`, parse each side with math.js, and return left minus right. The converter walks the parse tree and turns every node into a `Polynomial`, children before parents, so each operator is just a `Polynomial` method. Only listed node types and operators are accepted. Divisors and exponents must work out to a number. Only `converter.ts` uses math.js. Checked: `3(x+1)^2 = 2x - 0.5` gives `3x² + 4x + 7/2`.
- **Alternatives considered:** listing what to reject instead (anything we forgot would slip through). Cancelling when a division comes out even (can create a fake solution: `x^2/x = 0` would give `x = 0`, where the original is undefined). `Polynomial.divide` for dividing by numbers (it handles one variable only, so `(x + y)/2` would fail).
- **Lesson:** simplifying an equation can lose a condition it carried, such as "x can't be 0". Answers that break the lost condition are called *extraneous solutions*.
- **Revisit:** `x(x + 1)` is rejected, because math.js reads it as calling a function named `x`. The user has to type `x*(x + 1)`. Also, `pi`, `e` and `i` are treated as variables.

## 2026-11-25 — Working agreement: Claude writes the code

- **Tags:** process
- **Task:** decide how to split the work between the developer and Claude, now that the project is behind schedule.
- **Decision:** Claude writes all code, the math core included. The developer proposes designs, and Claude critiques them. Before each commit with new math, the developer answers 2–3 questions about it in their own words. Concepts the developer has shown they understand go to their notes vault. The paper discloses that AI wrote the code; the developer is checking the committee's AI policy.
- **Alternatives considered:** keep the developer writing the math core. That was too slow: on 2026-11-25 the project was still in phase 2 of 8. Or let Claude code with no check, which is fast but leaves the developer unable to defend the code.
- **Lesson:** when the goal shifts from "I can write it" to "I can explain and defend it," the check has to shift too. Explaining it in your own words becomes the test.
- **Revisit:** when the committee answers about its AI policy.

## 2026-11-25 — Parser: math.js (final)

- **Tags:** choice-parser, research-input
- **Task:** finalize the parser choice that the 2026-10-02 entry left tentative.
- **Decision:** math.js with `number: 'Fraction'`. It had already passed every test input in the 2026-10-02 spike: `2x`, `3(x+1)`, `^`, exact decimals, and `=` (handled by splitting the text on it). A Compute Engine spike was started (`spikes/compute_engine/try.js`) but never run against those inputs. (The spike was deleted on 2026-12-21.)
- **Alternatives considered:** Compute Engine was not compared, because the project is behind schedule. math.js already met every requirement, so a comparison could only confirm it or turn up something slightly nicer. It couldn't unblock anything. Other libraries: see the 2026-10-02 entry.
- **Lesson:** once one option passes every requirement, more comparison only pays off if its result could change the decision. Choosing the first option that's good enough, instead of searching for the best, is called *satisficing*.
- **Revisit:** if the converter runs into a math.js tree it can't handle. The paper should say plainly that Compute Engine wasn't compared. The converter keeps math.js's tree types out of the rest of the code (the *anti-corruption layer*), so switching parsers later only means rewriting the converter.

## 2026-10-13 — Polynomial: storage shape and rules

- **Tags:** design
- **Task:** choose how a `Polynomial` stores its terms, and which rules every polynomial must follow.
- **Decision:** a list of terms, each `{ coefficient: Fraction, powers: { x: 2, y: 1 } }`. `Polynomial` is immutable, and its constructor enforces five rules: coefficients are `Fraction`s; terms with coefficient 0 aren't stored (the zero polynomial is an empty list); powers of 0 aren't stored (a constant has `powers: {}`); like terms are combined; and terms are sorted by total power, highest first, with ties broken by comparing powers variable by variable in alphabetical order. Checked: `x + y² + 3 + xy` sorts to `xy, y², x, 3`.
- **Alternatives considered:** a flat list of `{ variable, power, coefficient }` (can't tell `3x²y` from `3x² + y`). A flat object `{ c: 3, x: 2, y: 1 }` (a variable named `c` collides with the coefficient). A list of `{ variableName, power }` per term (the same term can be written in several orders, and a variable can repeat). Sorting by highest single power (flips under multiplication: `y²` comes before `x`, but `x · x` comes before `y² · x`).
- **Lesson:** rules enforced in the constructor of an immutable class hold for every object. That covers results of operations too, like the derivative of `3x` producing `x⁰`. A term order must never flip when both sides are multiplied by the same term (*monomial order*). Otherwise the leading term of a product isn't the product of the leading terms, and division and Gröbner bases break.
- **Revisit:** Gröbner bases (phase 7) may need pure alphabetical order (*lex*) to eliminate variables. Keeping the comparison in one function makes switching cheap.

## 2026-10-13 — Fraction: an immutable class

- **Tags:** design
- **Task:** choose the shape of `Fraction` in code.
- **Decision:** a class with methods (`a.add(b)`). Every operation returns a new `Fraction` and never changes the old one. It's stored as a `BigInt` numerator and denominator, always in lowest terms, with the sign in the numerator and a denominator that's never 0 (zero is `0/1`).
- **Alternatives considered:** plain functions, `add(a, b)` (`Polynomial` would import `Fraction`'s functions by name and be tied to them, so swapping in approximate coefficients would mean passing the operations in from outside). Fractions that can change in place (polynomials will share coefficient objects, e.g. when deflation copies terms, so changing one in place would silently change another: an *aliasing bug*).
- **Lesson:** when `Polynomial` calls `coef.add()`, it works with any type that has the same methods (*polymorphism*). That's how the phase 0 rule gets put into practice. A value that never changes (*immutable*) can be shared freely, just like the number 3.
- **Revisit:** the rule for mixing a `Fraction` with an approximate number (Phase 4).

## 2026-10-13 — Language: TypeScript instead of JavaScript

- **Tags:** choice-language, design
- **Task:** decide whether to write the app in TypeScript instead of plain JavaScript, before any math code exists.
- **Decision:** TypeScript for both the math and the Vue UI, with strict checks on. Vite and Vitest run `.ts` files directly. Types are checked separately with `vue-tsc` (`npm run typecheck`, which also runs as part of the build). Checked: mixing `1n + 1` is reported as an error before the code runs. TypeScript is pinned to 6.x, because 7 (the native rewrite) broke `vue-tsc` at setup time.
- **Alternatives considered:** staying with JavaScript (no learning cost, but mistakes like mixing `BigInt` with regular numbers, or a coefficient type missing an operation, only show up when the code runs). TypeScript 7 (incompatible with `vue-tsc` at setup time).
- **Lesson:** the rule from the storage decision, "polynomial code reaches coefficients only through their operations," becomes an *interface* the compiler checks. `Fraction` and any later approximate type must both satisfy it. A rule written in a document is enforced by memory. A rule written as a type is enforced by a tool. Switching languages was cheapest before any code existed.
- **Revisit:** if typing slows progress badly, loosen the strict checks rather than dropping TypeScript. Move to TypeScript 7 once `vue-tsc` supports it. The C++/WebAssembly pivot rule from the 2026-10-01 language entry is unchanged.

## 2026-10-13 — Repeat counts: square-free decomposition (tentative)

- **Tags:** research-solving, limits
- **Task:** keep each root's repeat count (its *multiplicity*), which the square-free step throws away: `(x − 1)^3 (x + 2)` came out as just `1, −2`.
- **Decision:** run the square-free step in rounds. Each round takes the previous GCD `q` and computes `gcd(q, q')` and the square-free part `q ÷ gcd(q, q')`, until only a constant is left. Then divide each round's square-free part by the next round's. Division k holds exactly the roots that appear k times. Each of those polynomials is solved once by the rest of the chain, and its roots get count k. Worked by hand: `(x − 1)^3 (x + 2)` gives the square-free parts `(x − 1)(x + 2)`, `x − 1`, `x − 1`, `1`. The divisions give `x + 2` (roots appearing once), `1` (none appear twice), and `x − 1` (appears three times). Also settled: substitution (`y = x^2`, only when every power is even) sits in the degree-3+ branch, before Muller. Not yet written out: the full chain order with this step included, to be confirmed when it's built in phase 5.
- **Alternatives considered:** re-testing the same candidate in the Rational Root Theorem loop (counts rational repeats, but misses irrational ones like `(x^2 − 2)^3`, whose roots that loop can't find). Running the whole chain again on every round (correct for exact roots, but it solves the same roots repeatedly, and Muller's results from different rounds, e.g. `2.0945514815` vs `2.0945514817`, would have to be matched with a closeness cutoff that's wrong for some input).
- **Lesson:** take the count from *where a root came from*, not from comparing approximate numbers. Deciding whether two decimals are "the same" (*floating-point equality*) has no cutoff that's right for every input. So keep the information exact while you can, and approximate only at the last step. The standard efficient version of this method is *Yun's algorithm*.
- **Revisit:** compare with Yun's algorithm when building phase 5. Tier 2 limit for the paper: degree-4+ polynomials that split into quadratics with no rational roots, e.g. `(x^2 − 5)(x^2 + x + 1) = x^4 + x^3 − 4x^2 − 5x − 5`, get approximate answers. Only full factoring (Kronecker's method, Tier 3) would make them exact.

## 2026-10-05 — Scope: target tier per problem type

- **Tags:** research-solving, limits, design
- **Task:** decide how far to take each problem type, weighing difficulty, time before graduation, and how reliably the app solves what users type.
- **Decision:** One variable: Tier 2. That's the Rational Root Theorem with deflation, the quadratic formula, square-free factorization, and substitution tricks (e.g. `y = x^2`) limited to cases whose answers stay in shapes we already handle. Muller's method is required on top. Linear systems: Tier 3. That's Gaussian elimination with exact fractions, a rank check for 0/1/infinitely many solutions, parametric answers (`x = 1 − t, y = t`), and showing the steps, which is built last because it's UI polish. Non-linear systems: resultants (eliminate a variable from 2 equations in 2 unknowns), with Gröbner bases as a committed goal. If Gröbner slips, iterated resultants (eliminate one variable at a time) give a rougher 3-variable path.
- **Alternatives considered:** Newton's method for systems (one solution per starting guess and can miss solutions; not needed for approximate output, because resultants hand off to the one-variable chain, which already has Muller). Gröbner as a hard requirement with no fallback (rough odds ~35%, and it's built in the last phase). One-variable Tier 3, i.e. the cubic formula and Kronecker factoring (new answer shapes like cube roots and nested radicals that the simplifier would have to handle). Accepting nested radicals now (deferred, see Revisit).
- **Lesson:** substitution and resultants both turn a system into one-variable polynomials, so the one-variable chain does the work for two problem types. Those polynomials tend to be high degree (two quadratics give degree 4), so effort on Muller pays off more than effort on the cubic formula. *Reduce a new problem to one you've already solved*, then make the shared piece solid.
- **Revisit:** the Phase 1 non-linear research decides whether Gröbner looks realistic. Back-substituting an approximate root gives a polynomial with approximate coefficients, which only Muller can handle, so `Polynomial` must accept non-`Fraction` coefficients on the approximate path. Decide nested radicals and the cubic formula together, since they share the simplifier cost.

## 2026-10-05 — One-variable solve chain

- **Tags:** research-solving, limits
- **Task:** choose the order of the exact methods for one variable, and when to hand off to Muller's method.
- **Decision:** 1) Square-free factorization always runs first: divide `p` by `gcd(p, p')`, with the GCD found by Euclid's algorithm, so later steps see each root once. 2) Rational Root Theorem + deflation as one loop: clear denominators to get integer coefficients; test each `p/q` candidate with synthetic division; a leftover of 0 means it's a root, and the quotient is the smaller polynomial. 3) What's left goes by degree. Degree 0: done (if the input itself was constant, the answer is "no solution" for `5 = 0` or "every number" for `0 = 0`). Degree 1: `x = −b/a`. Degree 2: the quadratic formula, always the general path, with the simplifier cleaning up. Degree 3+: Muller. Worked by hand: `2x^3 − x^2 − 4x + 2` gives `1/2, ±√2`. `x^4 − 4x^2 + 4` has no rational roots, but `gcd(p, p') = x^2 − 2` exposes it.
- **Alternatives considered:** special-casing easy quadratics like `b = 0` (more branches to test, and the simplifier must handle `(p ± q√d) / r` anyway). Skipping square-free factorization (misses irrational repeated roots like `(x^2 − 2)^2`, and repeated roots slow Muller down). The cubic formula for degree 3 (see the scope entry).
- **Lesson:** Muller isn't only a backup for code we didn't write. By the Abel–Ruffini theorem, some degree-5+ polynomials (e.g. `x^5 − x − 1`) have no exact answer using radicals at all. A degree-n polynomial always has n roots counting repeats. That's an *invariant* (a fact that must always hold), and it makes a cheap test: fewer roots back means something was dropped.
- **Revisit:** square-free factorization loses repeat counts (`(x − 1)^2` comes out as "1, once"); still open. Substitution tricks are limited for now; nested radicals and the cubic formula get decided together.

## 2026-10-02 — Parser: math.js (tentative)

- **Tags:** choice-parser, research-input
- **Task:** check whether math.js can turn typed equations into a tree the converter can read (spike in `spikes/mathjs/`).
- **Decision:** math.js with `number: 'Fraction'` passes every test, so it's the choice unless Compute Engine beats it. Tested: `2x`, `3(x+1)` and `^` work. Decimals stay exact (`0.1` → `1/10`, stored with `BigInt`). math.js reads `=` as assignment, so we split on `=`, parse each side, and subtract. No `=` means simplify/expand/factor. Two or more `=`, and scientific notation, are out of scope and get a clear error message.
- **Alternatives considered:** expr-eval, math-expression-evaluator, Nerdamer, Algebrite, algebra.js (no longer maintained); writing our own parser (a few hundred lines, with tricky cases like `-x^2`, `2^3^2` and implicit multiplication, which delays the solvers when math.js already passes); the default number type (rounds decimals to binary before the converter sees them); moving terms across `=` in the text (doing the parser's job by hand); scientific notation by text rewrite (can't tell `2e3` from `2·e`) or the `BigNumber` setting (a second number type for rarely typed input).
- **Lesson:** exactness lost at the input edge can't be recovered later, so make values exact where they enter. Keep library types at the edge too, and translate them into our own types in the converter (*anti-corruption layer*). That boundary is also what makes swapping the parser later cheap.
- **Revisit:** test Compute Engine (CortexJS, maintained) with the same inputs, especially `0.1` and `=`; use it only to parse, never to solve, though its solver could serve as a *test oracle*. Custom parser is a stretch goal after the core solvers. The converter must reject non-polynomials (`sin(x)`, `1/x`, `x^0.5`).

## 2026-10-01 — Language for the math

- **Tags:** choice-language
- **Task:** choose whether the math core is JavaScript or C++ compiled to WebAssembly (with JavaScript for display).
- **Decision:** JavaScript for everything, with a C++ pivot kept possible for individual slow solvers.
- **Alternatives considered:** C++/WebAssembly lost for now. Polynomial solving at this size takes microseconds in JavaScript, C++ needs an outside library (GMP) for the exact fractions JavaScript's `BigInt` gives for free, and every value crossing the language line must be converted and is harder to debug.
- **Lesson:** don't pay for speed before measuring a need for it. A clean boundary (solvers take `Polynomial` in, give answers out) lets you defer the decision and replace one piece later instead of guessing now.
- **Revisit:** pivot a solver to C++ only if a realistic input is noticeably slow (roughly over a second), most likely Gröbner bases in phase 7. To keep that cheap, solvers stay plain functions with no Vue, DOM, or shared state.

## 2026-10-01 — How equations are stored

- **Tags:** design
- **Task:** choose the internal format that the parser produces and every solver reads.
- **Decision:** one standard sparse polynomial form — every equation becomes `polynomial = 0`, stored as a list of `{ coef, powers }` terms; systems are lists of these. Coefficients are exact fractions (`BigInt` numerator/denominator), and polynomial code reaches them only through `Fraction` functions.
- **Alternatives considered:** keep the parser's expression tree (every solver must re-simplify it, and all of them break if the parser changes); a separate format per problem type (needs a classifier, plus conversions between formats, and every shared feature written three times).
- **Lesson:** put one standard format in the middle and translate into it at the edge. Only the converter knows the parser library (an *anti-corruption layer*). Depending on the coefficient's operations instead of its insides keeps letter coefficients possible later, without building for them now and paying for *speculative generality*.
- **Revisit:** letter coefficients are out of scope; approximation methods can't support them, and matrix methods would need case splits. Answer/root storage is a separate decision, still open.
