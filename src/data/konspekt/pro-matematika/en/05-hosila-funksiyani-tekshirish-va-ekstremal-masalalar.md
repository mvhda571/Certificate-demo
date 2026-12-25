---
title: "The Derivative: Investigating a Function and Extremum Problems"
fan: "Mathematics"
bolim: "Mathematical Analysis"
daraja: "basic"
tartib: 5
slug: 05-hosila-funksiyani-tekshirish-va-ekstremal-masalalar
---

# Topic 5. The Derivative: Investigating a Function and Extremum Problems

## Main idea
The derivative is the rate of change and the gradient of the tangent. Its sign shows whether the function is increasing or decreasing.

## Key knowledge
- (xⁿ)′ = nxⁿ⁻¹; (sinx)′ = cosx; (cosx)′ = −sinx; (eˣ)′ = eˣ; (lnx)′ = 1/x.
- (uv)′ = u′v + uv′; (u/v)′ = (u′v − uv′)/v²; (f(g(x)))′ = f′(g)·g′.
- **Tangent:** y = f(x₀) + f′(x₀)(x − x₀).
- f′ > 0 — it increases; if f′ passes from positive to negative — a maximum; the other way round — a minimum.
- The greatest/smallest value on an interval: compare the critical points and **the ends**.

## Advanced
- **Second derivative:** f″ > 0 — concave up (cup-shaped), f″ < 0 — concave down; if the sign of f″ changes — a point of inflection.
- **L’Hôpital’s rule:** for 0/0 or ∞/∞ lim f/g = lim f′/g′ (if the limit on the right exists).
- **Remarkable limits:** $\lim_{x\to0}\dfrac{\sin x}{x} = 1$, $\lim_{n\to\infty}\left(1 + \dfrac1n\right)^n = e$.
- **Lagrange’s theorem:** for a function that is continuous on [a; b] and differentiable inside it there is a c such that f′(c) = (f(b) − f(a))/(b − a).

## Examples and problems

**Problem 1.** f = x³ − 3x² − 9x + 5, what is the greatest value on [−2; 4]? **Solution.** f′ = 3(x − 3)(x + 1). f(−2) = 3, f(−1) = 10, f(3) = −22, f(4) = −15: **10**.

**Problem 2.** Squares were cut from the corners of a square with a side of 12 cm to make a box. What is the greatest volume? **Solution.** V = x(12 − 2x)², at V′ = 0 x = 2: **128 cm³**.

**Problem 3.** What is the tangent to y = x² at x₀ = 3? **Solution.** **y = 6x − 9**.

**Problem 4.** What is lim(x→0) (1 − cosx)/x²? **Solution.** L’Hôpital: sinx/(2x) → **1/2**.

## Common mistake
Saying that if f′(x₀) = 0, there is certainly an extremum. For x³ f′(0) = 0, but there is no extremum: the sign must change.

## Memory trick
“**From plus to minus — a peak, from minus to plus — a hollow**”: the sign of the derivative is like a mountain road.

## Problems for independent work
1. What are the local maximum and minimum of f = x³ − 3x?
2. What are the local maximum and minimum of f = x³ − 27x?
3. What is the equation of the tangent to y = x² + 3x at x₀ = 2?
4. What is the equation of the tangent to y = 2x² + x at x₀ = 3?

## Answers to the problems for independent work
1. 2 at x = −1; −2 at x = 1
2. 54 at x = −3; −54 at x = 3
3. y = 7x − 4
4. y = 13x − 18

## Quick check
1. (e²ˣ)′ = ? — **2e²ˣ**
2. How does the sign of f′ change at a minimum? — **From negative to positive**
3. (x·lnx)′ = ? — **lnx + 1**
