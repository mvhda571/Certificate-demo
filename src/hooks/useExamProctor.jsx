import { MyNishon } from '../components/nishon/MyNishon'
/* eslint-disable react-refresh/only-export-components */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnimatePresence, motion } from 'framer-motion'
import { overlayMotion, panelMotion } from '../utils/modalMotion'
import { enterFullscreen, leaveFullscreen } from '../utils/fullscreen'

export function useExamProctor(onExit) {
  const [startOpen,setStartOpen]=useState(false); const [exitOpen,setExitOpen]=useState(false)
  const activeRef=useRef(false); const pendingStart=useRef(null)
  const askStart=useCallback(action=>{pendingStart.current=action||null;setStartOpen(true)},[])
  const confirmStart=useCallback(async()=>{await enterFullscreen();activeRef.current=true;setStartOpen(false);pendingStart.current?.();pendingStart.current=null},[])
  const cancelStart=useCallback(()=>{pendingStart.current=null;setStartOpen(false)},[])
  const finishExam=useCallback(async()=>{activeRef.current=false;setExitOpen(false);await leaveFullscreen()},[])
  const confirmExit=useCallback(async()=>{await finishExam();onExit?.()},[finishExam,onExit])
  const stayInExam=useCallback(async()=>{await enterFullscreen();setExitOpen(false)},[])
  useEffect(()=>{const fullscreen=()=>{if(activeRef.current&&!document.fullscreenElement)setExitOpen(true)};const visibility=()=>{if(activeRef.current&&document.hidden)setExitOpen(true)};const unload=event=>{if(activeRef.current){event.preventDefault();event.returnValue=''}};document.addEventListener('fullscreenchange',fullscreen);document.addEventListener('visibilitychange',visibility);window.addEventListener('beforeunload',unload);return()=>{document.removeEventListener('fullscreenchange',fullscreen);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('beforeunload',unload)}},[])
  return{startOpen,exitOpen,askStart,confirmStart,cancelStart,confirmExit,stayInExam,finishExam}
}

export function ExamProctorModals({proctor}){const{t}=useTranslation();return <><AnimatePresence>{proctor.startOpen&&<Modal title={t('proctor.fullscreenTitle')}><div className="flex items-center gap-4"><MyNishon mood="imtihon" className="h-32 w-auto shrink-0"/><p className="text-sm leading-6 text-slate-500">{t('proctor.fullscreenMessage')}</p></div><div className="mt-6 flex justify-end gap-3"><button onClick={proctor.cancelStart} className="btn-secondary">{t('proctor.cancel')}</button><button onClick={proctor.confirmStart} className="btn-primary">{t('proctor.agree')}</button></div></Modal>}</AnimatePresence>{proctor.exitOpen&&<Modal still title={t('proctor.exitTitle')}><p className="text-sm leading-6 text-red-600">{t('proctor.exitMessage')}</p><div className="mt-6 flex justify-end gap-3"><button onClick={proctor.stayInExam} className="btn-primary">{t('proctor.stay')}</button><button onClick={proctor.confirmExit} className="btn-secondary text-red-600">{t('proctor.exit')}</button></div></Modal>}</>}
// `still` — test ketayotganda chiqadigan oyna: animatsiyasiz.
function Modal({title,children,still}){return <motion.div {...(still?{}:overlayMotion)} className="fixed inset-0 z-[2000] grid place-items-center bg-slate-950/75 p-4"><motion.div {...(still?{}:panelMotion)} role="dialog" aria-modal="true" className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900"><h2 className="text-xl font-black">{title}</h2><div className="mt-3">{children}</div></motion.div></motion.div>}
