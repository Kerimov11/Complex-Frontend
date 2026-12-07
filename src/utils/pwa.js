import { useCallback, useEffect, useState } from 'react'

/**
 * Service worker qeydiyyatı (yalnız production build-də). Dev rejimində keşləmə hot-reload-ı pozardı.
 * Qeydiyyat uğursuz olsa sayt əvvəlki kimi işləyir — PWA əlavə imkandır.
 */
export function registerServiceWorker() {
  if (
    typeof window === 'undefined' ||
    !('serviceWorker' in navigator) ||
    !import.meta.env.PROD
  ) {
    return
  }
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}

/**
 * "Tətbiqi telefona əlavə et" düyməsi üçün. Brauzer quraşdırmanı təklif etməyə hazır olanda
 * (beforeinstallprompt) canInstall true olur. iOS Safari bu hadisəni göndərmir.
 */
export function useInstallPrompt() {
  const [promptEvent, setPromptEvent] = useState(null)

  useEffect(() => {
    const onPrompt = (event) => {
      event.preventDefault()
      setPromptEvent(event)
    }
    const onInstalled = () => setPromptEvent(null)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const promptInstall = useCallback(async () => {
    if (!promptEvent) return
    promptEvent.prompt()
    try {
      await promptEvent.userChoice
    } finally {
      setPromptEvent(null)
    }
  }, [promptEvent])

  return { canInstall: Boolean(promptEvent), promptInstall }
}
