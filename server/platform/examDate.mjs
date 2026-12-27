// Imtihon sanasi (sayt profili va bot uchun bitta qoida): 'YYYY-MM-DD', bo'sh bo'lsa null, noto'g'ri bo'lsa undefined.
export function parseExamDate(input) {
  const value = String(input || '').trim();
  if (value === '') return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) return undefined;
  return parsed.getUTCFullYear() > new Date().getUTCFullYear() + 5 ? undefined : value;
}
