// Esse hajmi: brauzer ham, server ham bir xil sanaydi (harf yoki raqami yo'q belgilar so'z emas).
export const ESSAY_MIN_WORDS = 100
export const countWords = (text) => String(text ?? '').split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length
