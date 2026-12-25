// Javob berilmagan savol — xato emas. Server natijasida `selectedText: null` keladi, brauzerda baholangan testlarda
// esa `selectedOption` bo'ladi, lekin bo'sh turadi. Belgisi yo'q eski yozuvlar xato deb qoladi.
export function isSkipped(item) {
  if (typeof item?.skipped === 'boolean') return item.skipped
  if (!item || item.selectedOption != null) return false
  if (item.selectedText !== undefined) return item.selectedText === null
  return 'selectedOption' in item && typeof (item.correctOption ?? item.answer) === 'number'
}
