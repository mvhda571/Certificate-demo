---
title: "De Moivre, Fermat, Random Variables"
fan: "Mathematics"
bolim: "Advanced section"
daraja: "advanced"
tartib: 48
slug: "48-muavr-ferma-tasodifiy-miqdorlar"
---

# Topic 48. De Moivre, Fermat, Random Variables

## Key knowledge
- **De Moivre:** (r(cosφ + i·sinφ))ⁿ = rⁿ(cos nφ + i·sin nφ)
- **Fermat’s little theorem:** aᵖ⁻¹ ≡ 1 (mod p)
- **Binomial distribution:** E = np, D = np(1 − p)
- **Conditional probability:** P(A|B) = P(AB)/P(B)
- **Bayes:** P(H|A) = P(H)P(A|H)/P(A)
- **Expected value:** E = Σxᵢpᵢ

## Examples and problems

**Problem 1 (easy).** z = cos90° + i·sin90°. z⁸ = ? **Solution.** De Moivre: the modulus is 1⁸ = 1, the angle is 90°·8 = 720° ≡ 0°. Answer: **1**.

**Problem 2 (medium).** What is the remainder when 9^1898 is divided by 11? **Solution.** Fermat’s theorem: 9^10 ≡ 1 (mod 11). 1898 ≡ 8 (mod 10), 9^8 ≡ 3. Answer: **3**.

**Problem 3 (medium).** In 4 independent trials the probability of success is 1/2. What is the variance of the number of successes? **Solution.** D = np(1 − p) = 4·1/2·1/2 = 1. Answer: **1**.

**Problem 4 (hard).** A disease occurs in 10% of people. The test detects 95% of the sick and gives 5% false positives among the healthy. The test came out positive. What is the probability of being ill? **Solution.** Bayes: 10·95/(10·95 + 90·5) = 950/1400 = 19/28 ≈ 67.9%. Answer: **19/28**.

## Common mistake
Saying that if a test is 95% accurate, a positive result means a 95% chance of the disease.

## Memory trick
For Bayes imagine 10 000 people and count.

## Problems for independent work
1. z = cos60° + i·sin60°. z³ = ?
2. z = cos120° + i·sin120°. z⁶ = ?
3. What is the remainder when 3^531 is divided by 7?
4. What is the remainder when 6^78 is divided by 7?
5. In 5 independent trials the probability of success is 1/2. What is the variance of the number of successes?
6. In 4 independent trials the probability of success is 1/4. What is the variance of the number of successes?
7. A disease occurs in 20% of people. The test detects 95% of the sick and gives 5% false positives among the healthy. The test came out positive. What is the probability of being ill?
8. A disease occurs in 1% of people. The test detects 80% of the sick and gives 10% false positives among the healthy. The test came out positive. What is the probability of being ill?

## Answers to the problems for independent work
1. −1
2. 1
3. 6
4. 1
5. 5/4
6. 3/4
7. 19/23
8. 8/107
