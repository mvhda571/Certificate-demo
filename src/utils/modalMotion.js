// Oynalar bir xil ochilib yopiladi: `<motion.div {...overlayMotion}>` fon, `<motion.div {...panelMotion}>` oyna, tashqarida <AnimatePresence>.
// Yopilayotganda bosib bo'lmaydi: tugma ikki marta ishlab ketmasin.
export const overlayMotion = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0, pointerEvents: 'none' }, transition: { duration: 0.18 } }
export const panelMotion = { initial: { y: 14, scale: 0.97 }, animate: { y: 0, scale: 1 }, transition: { duration: 0.2, ease: 'easeOut' } }
