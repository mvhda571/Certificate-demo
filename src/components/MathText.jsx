import katex from 'katex'
import 'katex/dist/katex.min.css'

// Matn ichidagi \( \), \[ \], $ $, $$ $$ formulalarni KaTeX bilan chizadi; qolgan matn oddiy shriftda qoladi.
// Yakka $ uchun ichki chekkada bo'shliq bo'lmasligi shart — "5$ va 10$" kabi narxlar formula bo'lib qolmaydi.
const MATH = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?=\S)[^$\n]*?\S\$|\$[^\s$]\$)/g

function Formula({ source }) {
  const display = source.startsWith('$$') || source.startsWith('\\[')
  const cut = source.startsWith('$') && !source.startsWith('$$') ? 1 : 2
  let html = null
  try {
    html = katex.renderToString(source.slice(cut, -cut), { displayMode: display, throwOnError: false, strict: 'ignore' })
  } catch { /* noto'g'ri LaTeX sahifani buzmaydi — asl matn ko'rsatiladi */ }
  return html === null ? source : <span dangerouslySetInnerHTML={{ __html: html }}/>
}

export function MathText({ text }) {
  const value = text == null ? '' : String(text)
  if (!/[$\\]/.test(value)) return value
  return value.split(MATH).map((part, index) => index % 2 ? <Formula key={index} source={part}/> : part)
}
