// Test foiziga qarab Nishon emotsiyasi (matni: nishon.result.<mood>).
export function examMood(percent) {
  if (percent >= 90) return 'zor'
  if (percent >= 70) return 'topdi'
  if (percent >= 50) return 'norm'
  if (percent >= 30) return 'xafa'
  return 'yiqildi'
}
