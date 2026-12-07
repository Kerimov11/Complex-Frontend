import { useEffect, useRef } from 'react'

/**
 * Pəncərə (modal) açıq olanda Escape düyməsi ilə bağlanması üçün.
 * onEscape hər render-də yeni funksiya ola bilər; dinləyici yalnız `active` dəyişəndə yenilənir.
 */
export function useEscapeKey(active, onEscape) {
  const callbackRef = useRef(onEscape)
  callbackRef.current = onEscape

  useEffect(() => {
    if (!active) return undefined
    const handler = (event) => {
      if (event.key === 'Escape') callbackRef.current?.()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [active])
}
