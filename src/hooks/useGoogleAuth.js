import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useUserStore } from '../store/useUserStore'
import { clearStoredReferral, readStoredReferral } from '../utils/referral'

const GOOGLE_SCRIPT_ID = 'google-identity-services'
const CLIENT_ID_PATTERN = /^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/i
let initializedClientId = ''
let activeCredentialHandler = null
let googleScriptPromise

function loadGoogleIdentityServices() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google)
  if (googleScriptPromise) return googleScriptPromise

  googleScriptPromise = new Promise((resolve, reject) => {
    let script = document.getElementById(GOOGLE_SCRIPT_ID)
    if (script?.dataset.failed === 'true') {
      script.remove()
      script = null
    }

    const timeout = window.setTimeout(() => reject(new Error('google_script_timeout')), 15000)
    const finish = (error) => {
      window.clearTimeout(timeout)
      if (error) reject(error)
      else if (window.google?.accounts?.id) resolve(window.google)
      else reject(new Error('google_identity_services_unavailable'))
    }

    if (script?.dataset.loaded === 'true') {
      finish()
      return
    }
    script ||= document.createElement('script')
    script.id = GOOGLE_SCRIPT_ID
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.addEventListener('load', () => {
      script.dataset.loaded = 'true'
      finish()
    }, { once: true })
    script.addEventListener('error', () => {
      script.dataset.failed = 'true'
      finish(new Error('google_script_failed'))
    }, { once: true })
    if (!script.isConnected) document.head.appendChild(script)
  }).catch((error) => {
    googleScriptPromise = null
    throw error
  })

  return googleScriptPromise
}

export function useGoogleAuth({ onSignedIn } = {}) {
  const buttonRef = useRef(null)
  // Onboarding o'tmagan foydalanuvchi to'g'ridan-to'g'ri ilovaga kirib ketmasligi uchun natija AuthGate'ga qaytariladi.
  const onSignedInRef = useRef(onSignedIn)
  useEffect(() => { onSignedInRef.current = onSignedIn }, [onSignedIn])
  const setAuthenticatedUser = useUserStore(state => state.setAuthenticatedUser)
  const [error, setError] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const clientId = String(import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim()
  const isConfigured = CLIENT_ID_PATTERN.test(clientId)
  const setupError = isConfigured ? '' : clientId ? 'googleAuthStatus.invalidConfig' : 'googleAuthStatus.missingConfig'
  const retry = useCallback(() => { setError(''); setRetryCount(value => value + 1) }, [])

  useEffect(() => {
    if (!isConfigured) return undefined
    let cancelled = false

    activeCredentialHandler = async ({ credential }) => {
      try {
        const referralCode = readStoredReferral()
        const response = await fetch('/api/auth/google', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ credential, ...(referralCode ? { referralCode } : {}) }),
        })
        const result = await response.json().catch(() => ({}))
        if (!response.ok || !result.user) throw new Error(result.error || 'Google sign-in failed')
        clearStoredReferral()
        if (onSignedInRef.current) onSignedInRef.current(result.user, credential)
        else setAuthenticatedUser(result.user, credential)
        toast.success('Google akkauntingiz muvaffaqiyatli ulandi')
      } catch {
        setError('Google orqali kirish amalga oshmadi. Backend sozlamalarini tekshiring va qayta urinib ko‘ring.')
      }
    }

    const initialize = () => {
      if (cancelled || !buttonRef.current || !window.google?.accounts?.id) return
      if (initializedClientId !== clientId) {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: response => activeCredentialHandler?.(response),
          ux_mode: 'popup',
          auto_select: false,
          cancel_on_tap_outside: true,
        })
        initializedClientId = clientId
      }
      buttonRef.current.replaceChildren()
      window.google.accounts.id.renderButton(buttonRef.current, {
        type: 'standard', theme: 'outline', size: 'large', shape: 'pill',
        text: 'continue_with', width: Math.min(buttonRef.current.clientWidth || 320, 400),
      })
    }

    loadGoogleIdentityServices()
      .then(initialize)
      .catch(() => {
        if (!cancelled) setError('googleAuthStatus.loadFailed')
      })

    return () => { cancelled = true }
  }, [clientId, isConfigured, setAuthenticatedUser, retryCount])

  return { buttonRef, error, isConfigured, setupError, retry }
}
