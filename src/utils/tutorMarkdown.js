// Kod bloklari (```...```, ~~~...~~~) va inline `kod` — ularning ichiga tegilmaydi.
const CODE_SEGMENTS = /(```[\s\S]*?(?:```|$)|~~~[\s\S]*?(?:~~~|$)|`[^`\n]*`)/g;

function normalizeMath(text) {
  return text
    // \[ ... \]  →  $$ ... $$ (alohida qatorlarda, aks holda remark-math display deb tanimaydi)
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, formula) => `\n$$\n${formula.trim()}\n$$\n`)
    // \( ... \)  →  $ ... $
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, formula) => `$${formula.trim()}$`);
}

// 【3†L11-L13】 → [1](url) — 3 bu browser_search "cursor" raqami; mos sahifa bo'lmasa belgi olib tashlanadi.
function normalizeCitations(text, webSources) {
  return text
    .replace(/\s?【(\d+)(?:†[^】]*)?】/g, (_, cursor) => {
      const index = webSources.findIndex((source) => source.cursor === Number(cursor));
      return index === -1 ? '' : ` [[${index + 1}]](${webSources[index].url})`;
    })
    // Bir xil manba ketma-ket takrorlansa ("[2] [2]"), bittasi qoladi.
    .replace(/( \[\[(\d+)\]\]\([^)\s]*\))(?:\s*\[\[\2\]\]\([^)\s]*\))+/g, '$1')
    .replace(/【[^】]*】/g, '')
    // Stream paytida hali yopilmagan belgi ko'rinmasin.
    .replace(/【[^】]*$/, '');
}

// Model ba'zan ichki blok nomini javobga yozib yuboradi ("[Verified Exam Facts]") — o'quvchiga ko'rsatilmaydi (eski suhbatlarda ham).
const INTERNAL_LABEL = /[ \t]*(?:\*\*|_)?[[(【]\s*(?:\*\*)?(?:VERIFIED EXAM FACTS?|PLATFORM NOTES?(?:\s*\(konspekt\))?|SPELLING \/ MEMORY SECTIONS)(?: block)?(?:\*\*)?\s*[\])】](?:\*\*|_)?/gi
export const stripInternalLabels = text => String(text || '').replace(INTERNAL_LABEL, '')

export function normalizeTutorMarkdown(text, webSources = []) {
  const withoutThinking = stripInternalLabels(text).replace(/<think>[\s\S]*?(?:<\/think>|$)/g, '');
  return withoutThinking
    .split(CODE_SEGMENTS)
    .map((part, index) => (index % 2 === 1 ? part : normalizeCitations(normalizeMath(part), webSources)))
    .join('');
}
