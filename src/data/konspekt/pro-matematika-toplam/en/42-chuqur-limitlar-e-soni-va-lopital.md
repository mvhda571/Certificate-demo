---
title: "Advanced Limits: the Number e and L’Hôpital"
fan: "Mathematics"
bolim: "Advanced section"
daraja: "advanced"
tartib: 42
slug: "42-chuqur-limitlar-e-soni-va-lopital"
---

# Topic 42. Advanced Limits: the Number e and L’Hôpital

## Key knowledge
- **Second remarkable limit:** (1 + 1/x)ˣ → e (x → ∞)
- **(1 + a/x)^(kx):** → e^(ak)
- **L’Hôpital:** for 0/0 or ∞/∞ lim f/g = lim f′/g′
- **Expansion of eˣ:** 1 + x + x²/2 + x³/6 + …
- **Expansion of sinx:** x − x³/6 + …
- **The type 1^∞:** First ln is taken

## Examples and problems

**Problem 1 (easy).** lim (x→∞) (1 + 9/(5x))^(3x) = ? **Solution.** The second remarkable limit: the exponent is (9/5)·3 = 27/5. Answer: **e^(27/5)**.

**Problem 2 (medium).** lim (x→0) (cos3x − 1)/x² = ? **Solution.** We apply L’Hôpital’s rule until 0/0 disappears, or use the Taylor series: −9/2. Answer: **−9/2**.

**Problem 3 (medium).** lim (n→∞) (9ⁿ + 2ⁿ)^(1/n) = ? **Solution.** We take out the larger term: 9·(1 + (2/9)ⁿ)^(1/n) → 9. Answer: **9**.

**Problem 4 (hard).** lim (x→0) (cos2x)^(1/x²) = ? **Solution.** We take ln: 1·ln(cos2x)/x² → 1·(−4/2) = −2. Answer: **e^(−2)**.

## Common mistake
Taking (u/v)′ of the fraction in L’Hôpital’s rule. The numerator and denominator are differentiated separately.

## Memory trick
If you see 1^∞, the answer almost always contains e.

## Problems for independent work
1. lim (x→∞) (1 + 4/x)^(4x) = ?
2. lim (x→∞) (1 + 7/(5x))^(2x) = ?
3. lim (x→0) (cos6x − 1)/x² = ?
4. lim (x→0) (ln(1 + 2x) − 2x)/x² = ?
5. lim (n→∞) (4ⁿ + 7ⁿ)^(1/n) = ?
6. lim (n→∞) (2ⁿ + 7ⁿ)^(1/n) = ?

## Answers to the problems for independent work
1. e^(16)
2. e^(14/5)
3. −18
4. −2
5. 7
6. 7
