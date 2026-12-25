---
title: "Methods of Integration"
fan: "Mathematics"
bolim: "Advanced section"
daraja: "advanced"
tartib: 46
slug: "46-integrallash-usullari"
---

# Topic 46. Methods of Integration

## Key knowledge
- **By parts:** ∫u dv = uv − ∫v du
- **Choosing u:** Logarithm, polynomial, then trigonometry and eˣ
- **Partial fractions:** 1/((x − a)(x − b)) = (1/(a − b))(1/(x − a) − 1/(x − b))
- **Improper integral:** Taking the limit with the bound b → ∞
- **∫dx/xᵖ, from 1 to ∞:** 1/(p − 1) at p > 1
- **Double:** First the inner, then the outer integral

## Examples and problems

**Problem 1 (easy).** ∫ x·cos5x dx = ? **Solution.** u = x, dv = cos5xdx: x·sin5x/5 − ∫sin5xdx/5. Answer: **x·sin5x/5 + cos5x/25 + C**.

**Problem 2 (medium).** ∫ (from 1 to ∞) dx/x³ = ? **Solution.** p = 3 > 1, it converges: 1/(p − 1) = 1/2. Answer: **1/2**.

**Problem 3 (medium).** ∫ dx/(x² − 2x − 3) = ? **Solution.** Partial fractions: 1/((x − 3)(x + 1)) = (1/4)(1/(x − 3) − 1/(x + 1)). Answer: **(1/4)ln(|x − 3|/|x + 1|) + C**.

**Problem 4 (hard).** ∬ xy dxdy, D: 0 ≤ x ≤ 2, 0 ≤ y ≤ 2. What is its value? **Solution.** It separates: (2²/2)·(2²/2) = 4. Answer: **4**.

## Common mistake
Calculating ∫x·f dx as ∫x dx·∫f dx.

## Memory trick
Checking the result by differentiating takes 10 seconds.

## Problems for independent work
1. ∫ x·e^(5x) dx = ?
2. ∫ x·e^(3x) dx = ?
3. ∫ (from 0 to ∞) e^(−5x) dx = ?
4. ∫ (from 0 to ∞) e^(−6x) dx = ?
5. ∫ dx/(x² + 2x − 3) = ?
6. ∫ dx/(x² − 7x + 12) = ?
7. ∬ (2x + 2y) dxdy, D: 0 ≤ x ≤ 3, 0 ≤ y ≤ 3. What is its value?
8. ∬ (2x + 2y) dxdy, D: 0 ≤ x ≤ 3, 0 ≤ y ≤ 4. What is its value?

## Answers to the problems for independent work
1. e^(5x)(x/5 − 1/25) + C
2. e^(3x)(x/3 − 1/9) + C
3. 1/5
4. 1/6
5. (1/4)ln(|x − 1|/|x + 3|) + C
6. ln(|x − 4|/|x − 3|) + C
7. 54
8. 84
