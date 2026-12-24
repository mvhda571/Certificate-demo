---
title: "Combinatorics and Newton's Binomial"
sinf: 11
fan: "Algebra"
bolim: "Chapter III. Data analysis and probability"
tartib: 6
slug: 06-kombinatorika-va-nyuton-binomi
---

# Topic 6. Combinatorics and Newton's Binomial

## Main idea
First ask: does order matter? Standing in a queue — it matters (arrangements), choosing a team — it does not (combinations).

## Rules
- Permutations: Pₙ = n!
- Arrangements (order matters): Aₙᵏ = n!/(n − k)!
- Combinations (order does not matter): Cₙᵏ = n!/(k!(n − k)!)
- Cₙᵏ = Cₙⁿ⁻ᵏ, 0! = 1.
- **Newton's binomial:** (a + b)ⁿ = Σ Cₙᵏ aⁿ⁻ᵏbᵏ. The sum of the coefficients is 2ⁿ.

## Worked examples
**Example.** A team of 3 from 10 people: C₁₀³ = 10 · 9 · 8/6 = **120**.

**Example.** A captain, an assistant and a secretary from 10 people: A₁₀³ = 10 · 9 · 8 = **720**.

**Example.** (x + 2)⁴ = x⁴ + 8x³ + 24x² + 32x + 16.

## Common mistake
Using A when choosing a team: the answer comes out 6 times too large.

## Memory trick
> **C** — "collect in a bucket" (no order), **A** — "assigned places" (ordered). The binomial coefficients are in Pascal's triangle: 1-4-6-4-1.

## Quick check
1. C₅² = ? — **10**
2. A₅² = ? — **20**
3. 8 people all shook hands with one another. How many handshakes in total? — **28**
