---
title: "Operations on Probabilities and Distributions"
sinf: 11
fan: "Algebra"
bolim: "Chapter III. Data analysis and probability"
tartib: 8
slug: 08-ehtimolliklar-ustida-amallar-va-taqsimotlar
---

# Topic 8. Operations on Probabilities and Distributions

## Main idea
If we repeat one experiment many times, the results are random, yet the overall picture obeys a law.

## Rules
- P(A ∪ B) = P(A) + P(B) − P(A ∩ B), P(Ā) = 1 − P(A).
- **Conditional:** P(A ∩ B) = P(A) · P(B|A). Independent: P(A) · P(B).
- **Bernoulli (binomial):** P(k) = Cₙᵏ pᵏ(1 − p)ⁿ⁻ᵏ. Its mean is np.
- **Normal distribution** — bell-shaped: ≈ 68% within x̄ ± σ, ≈ 95% within ± 2σ, ≈ 99.7% within ± 3σ.

## Worked examples
**Example.** A coin was tossed 4 times. Exactly 2 heads: C₄² · (1/2)⁴ = 6/16 = **3/8**.

**Example.** 5 white and 3 black balls. Two white in a row without returning them: 5/8 · 4/7 = **5/14**.

**Example.** Mean height 170, σ = 6. For ≈ 95% of people: **158–182 cm**.

## Common mistake
Not changing the second probability when the ball is not returned.

## Memory trick
> Return it — the same, do not return it — it decreases.

## Quick check
1. A coin 3 times. All three heads? — **1/8**
2. n = 100, p = 0.3. How many times will it happen on average? — **30**
3. P(A) = 0.6, P(B) = 0.5, independent. P(A ∪ B) = ? — **0.8**
