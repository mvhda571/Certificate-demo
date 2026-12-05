import { useState } from 'react'

const categories = [
  ['technical', 'Texnik muammo'],
  ['content', 'Dars mazmuni'],
  ['suggestion', 'Taklif'],
  ['other', 'Boshqa'],
]

export function FeedbackPage() {
  const [category, setCategory] = useState('suggestion')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState({ type: 'idle', text: '' })
  const [sending, setSending] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setSending(true)
    setStatus({ type: 'idle', text: '' })
    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ category, message }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) {
        const messages = {
          feedback_rate_limited: 'Juda ko‘p xabar yuborildi. Keyinroq urinib ko‘ring.',
          unauthenticated: 'Sessiya tugagan. Sahifani yangilab, qayta kiring.',
        }
        throw new Error(messages[result.error] || 'Xabar yuborilmadi. Keyinroq urinib ko‘ring.')
      }
      setMessage('')
      setStatus({ type: 'success', text: 'Xabaringiz adminga yuborildi. Rahmat!' })
    } catch (error) {
      setStatus({ type: 'error', text: error.message })
    } finally {
      setSending(false)
    }
  }

  return <section className="mx-auto max-w-2xl space-y-5">
    <div className="hero-panel"><p className="eyebrow">Aloqa</p><h1 className="page-title">Fikr-mulohaza yuborish</h1><p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Xabaringiz loyiha administratorlariga ko‘rinadi. Maxfiy ma’lumotlarni yubormang.</p></div>
    <form onSubmit={submit} className="card-panel space-y-4 p-6">
      <label className="block"><span className="mb-2 block text-sm font-semibold">Xabar turi</span><select value={category} onChange={event => setCategory(event.target.value)} className="form-input">{categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label className="block"><span className="mb-2 block text-sm font-semibold">Xabaringiz</span><textarea value={message} onChange={event => setMessage(event.target.value)} required minLength={5} maxLength={2000} rows={7} className="form-input resize-y" placeholder="Taklif yoki muammoni yozing..."/></label>
      {status.text && <p role="status" className={`text-sm ${status.type === 'error' ? 'text-red-600' : 'text-emerald-600'}`}>{status.text}</p>}
      <button disabled={sending} className="btn-primary w-full disabled:opacity-60">{sending ? 'Yuborilmoqda...' : 'Xabarni yuborish'}</button>
    </form>
  </section>
}
