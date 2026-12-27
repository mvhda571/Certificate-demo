import { useState } from 'react'

// Rasm yo'q yoki yuklanmasa, ismning bosh harfi chiqadi.
export function Avatar({ name, src, alt = '', className }) {
  const [failedSrc, setFailedSrc] = useState('')
  return src && src !== failedSrc
    ? <img loading="lazy" src={src} alt={alt} referrerPolicy="no-referrer" onError={() => setFailedSrc(src)} className={`${className} shrink-0 rounded-full object-cover`}/>
    : <span className={`${className} grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 font-black text-white`}>{[...(name || '').trim()][0]?.toUpperCase() || 'U'}</span>
}
