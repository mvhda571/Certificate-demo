import { useEffect, useRef } from 'react'

// Tanlangan tugma ostidagi belgi yangi tanlovga siljiydi: oldingi cheti tez, orqasi sekinroq (`.glide`, index.css).
// Ichidagi tugmalardan tanlangani `data-on` oladi. Belgi faqat bezak: rang o'zgarishi tugmaning o'zida ham bor.
export function GlideGroup({ active, pill, className = '', as: Tag = 'div', children, ...props }) {
  const root = useRef(null)
  const mark = useRef(null)
  useEffect(() => {
    const place = () => {
      const on = root.current?.querySelector('[data-on]')
      const style = mark.current.style
      if (!on) { style.opacity = 0; return }
      const left = on.offsetLeft
      const right = root.current.clientWidth - left - on.offsetWidth
      const before = mark.current.dataset.left
      if (before !== undefined && Number(before) !== left) mark.current.dataset.to = left > Number(before) ? 'right' : 'left'
      mark.current.dataset.left = left
      Object.assign(style, { opacity: 1, top: `${on.offsetTop}px`, height: `${on.offsetHeight}px`, left: `${left}px`, right: `${right}px` })
    }
    place()
    const watch = new ResizeObserver(place)
    watch.observe(root.current)
    for (const child of root.current.children) if (child !== mark.current) watch.observe(child)
    return () => watch.disconnect()
  }, [active])
  return <Tag ref={root} className={`relative ${className}`} {...props}><span ref={mark} aria-hidden="true" className={`glide ${pill}`}/>{children}</Tag>
}
