---
title: "Combinatorics, Probability and Statistics"
fan: "Mathematics"
bolim: "Sets, Combinatorics, Probability"
daraja: "advanced"
tartib: 7
slug: 07-kombinatorika-ehtimollik-va-statistika
---

# Topic 7. Combinatorics, Probability and Statistics

## Main idea
First ask “does the order matter?” Conditional probability, in turn, shows how to change a probability when new information arrives.

## Key knowledge
- Permutations Pₙ = n!; arrangements Aₙᵏ = n!/(n − k)!; combinations Cₙᵏ = n!/(k!(n − k)!).
- **Newton’s binomial:** the (k + 1)th term of (a + b)ⁿ is Cₙᵏaⁿ⁻ᵏbᵏ; the sum of the coefficients is 2ⁿ (a = b = 1).
- P(A) = favourable/total; P(A or B) = P(A) + P(B) − P(AB); if they are independent, P(AB) = P(A)P(B).
- “At least one” = 1 − “none”.

## Advanced
- **Conditional probability:** P(A|B) = P(AB)/P(B).
- **Bayes’ formula:** P(H|A) = P(H)·P(A|H)/P(A).
- **Bernoulli:** exactly k successes in n independent trials: Cₙᵏpᵏ(1 − p)ⁿ⁻ᵏ.
- **Expected value** E = Σxᵢpᵢ; **variance** D = E(X²) − E(X)²; standard deviation √D.
- Permutations with repetition: n!/(k₁!k₂!…).

## Examples and problems

**Problem 1.** How many “words” can be made from the letters of “MATEMATIKA”? **Solution.** 10 letters: M 2, A 3, T 2: 10!/(2!·3!·2!) = **151 200**.

**Problem 2.** A team of 3 out of 7 people: one particular person must be included. **Solution.** C₆² = **15**.

**Problem 3.** A disease occurs in 1% of people. The test finds 90% of the sick and gives 5% false positives for the healthy. The test is positive. What is the probability of being ill? **Solution.** 0.009/(0.009 + 0.0495) ≈ **15.4%**. Because the disease is rare, there are many false positives.

**Problem 4.** A coin was tossed 5 times, what is the probability of exactly 3 heads? **Solution.** C₅³/32 = **10/32 = 5/16**.

## Common mistake
Using arrangements when choosing a team. If the order does not matter, use combinations.

## Memory trick
“**Is there an order? — A. Is there no order? — C.**” At least one — “subtract none from 1”.

## Problems for independent work
1. In how many ways can a team of 3 be chosen from 8 people, and 3 different posts be filled?
2. In how many ways can a team of 4 be chosen from 10 people, and 4 different posts be filled?
3. A coin was tossed 4 times. What is the probability of getting exactly 2 heads?
4. A coin was tossed 6 times. What is the probability of getting exactly 4 heads?

## Answers to the problems for independent work
1. C = 56; A = 336
2. C = 210; A = 5040
3. 6/16
4. 15/64

## Quick check
1. C₅² = ? — **10**
2. What is the probability of a sum of 7 on two dice? — **1/6**
3. What is the sum of the coefficients of (a + b)⁴? — **16**
