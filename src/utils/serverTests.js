// Serverda baholanadigan testlar: savollar /api/tests/start dan javobsiz keladi,
// javoblar /api/tests/submit ga yuboriladi va foizni server hisoblaydi.
const errorMessages = {
  unauthenticated: 'Testni ishlash uchun akkauntingizga qayta kiring.',
  rate_limited: 'Juda ko‘p test boshlandi. Birozdan keyin qayta urinib ko‘ring.',
  session_expired: 'Test vaqti tugagan. Testni qaytadan boshlang.',
  already_submitted: 'Bu test allaqachon topshirilgan.',
  backend_not_configured: 'Server hozircha sozlanmagan. Keyinroq urinib ko‘ring.',
}

async function post(path, body) {
  let response
  try {
    response = await fetch(path, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error('Internet aloqasini tekshirib, qayta urinib ko‘ring.')
  }
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(errorMessages[result.error] || 'Serverga ulanib bo‘lmadi. Qayta urinib ko‘ring.')
  return result
}

export const startServerTest = testId => post('/api/tests/start', { testId })

export const submitServerTest = (sessionId, answers) => post('/api/tests/submit', { sessionId, answers })
