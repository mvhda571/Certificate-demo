---
title: "Matrix and Determinant"
fan: "Mathematics"
bolim: "Advanced section"
daraja: "advanced"
tartib: 41
slug: "41-matritsa-va-determinant"
---

# Topic 41. Matrix and Determinant

## Key knowledge
- **2×2 determinant:** ad − bc
- **3×3 determinant:** Expansion along the first row, signs + − +
- **Multiplication:** Row by column; AB ≠ BA
- **Inverse matrix:** Exists only if det ≠ 0
- **Cramer:** x = Δx/Δ, y = Δy/Δ
- **Eigenvalues:** det(A − λE) = 0; their sum is the trace, their product is det

## Examples and problems

**Problem 1 (easy).** A = [5 0; −4 5] (rows are separated by a semicolon). detA = ? **Solution.** ad − bc = 5·5 − 0·(−4) = 25. Answer: **25**.

**Problem 2 (medium).** A = [−2 3 1; −2 −2 −1; −2 0 4]. detA = ? **Solution.** Along the first row: (−2)·(−8) − 3·(−10) + 1·(−4) = 42. Answer: **42**.

**Problem 3 (medium).** A = [4 3; −3 3], B = [4 3; −3 2]. AB = ? **Solution.** A row is multiplied by a column: the first element is 4·4 + 3·(−3) = 7. Answer: **[7 18; −21 −3]**.

**Problem 4 (hard).** What are the eigenvalues of the matrix A = [−4 3; −7 6]? **Solution.** Characteristic equation: λ² − 2λ − 3 = 0. The roots are −1 and 3. Answer: **−1 and 3**.

## Common mistake
Multiplying matrices element by corresponding element.

## Memory trick
The way — “the row walks, the column waits”.

## Problems for independent work
1. A = [7 4; 4 −2] (rows are separated by a semicolon). detA = ?
2. A = [3 1; −1 6] (rows are separated by a semicolon). detA = ?
3. A = [1 3 −2; 0 −1 2; 0 0 4]. detA = ?
4. A = [1 2 4; 3 4 2; 0 −2 −2]. detA = ?
5. A = [3 3; 0 1], B = [2 −2; −2 −3]. AB = ?
6. A = [−1 2; 2 −2], B = [1 2; 2 4]. AB = ?
7. What are the eigenvalues of the matrix A = [7 2; −3 2]?
8. What are the eigenvalues of the matrix A = [4 2; 7 −1]?

## Answers to the problems for independent work
1. −30
2. 19
3. −4
4. −16
5. [0 −15; −2 −3]
6. [3 6; −2 −4]
7. 4 and 5
8. −3 and 6
