import { useEffect, useRef } from 'react'

const BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'
).replace(/\/+$/, '')

let sharedSource = null
let reconnectTimer = null
const listeners = new Set()

function ensureConnected() {
  if (sharedSource || typeof window === 'undefined' || typeof EventSource === 'undefined') {
    return
  }
  try {
    const es = new EventSource(`${BASE_URL}/api/events/stream`)
    sharedSource = es

    es.addEventListener('arena-event', (e) => {
      try {
        const data = JSON.parse(e.data)
        listeners.forEach((fn) => {
          try {
            fn(data)
          } catch {
            // ignore listener error
          }
        })
      } catch {
        // ignore parse error
      }
    })

    es.onerror = () => {
      try {
        es.close()
      } catch {
        // ignore
      }
      sharedSource = null
      if (listeners.size > 0 && !reconnectTimer) {
        reconnectTimer = setTimeout(() => {
          reconnectTimer = null
          if (listeners.size > 0) ensureConnected()
        }, 4000)
      }
    }
  } catch {
    sharedSource = null
  }
}

function maybeClose() {
  if (listeners.size === 0 && sharedSource) {
    try {
      sharedSource.close()
    } catch {
      // ignore
    }
    sharedSource = null
  }
}

/**
 * Backend SSE axınına qoşulur və uyğun hadisə gəldikdə `onEvent(payload)` çağırır.
 */
export function useRealtimeEvents(eventTypes, onEvent) {
  const callbackRef = useRef(onEvent)
  const typesRef = useRef(eventTypes)
  callbackRef.current = onEvent
  typesRef.current = eventTypes

  useEffect(() => {
    const handler = (payload) => {
      const types = typesRef.current
      if (
        !types ||
        types.length === 0 ||
        types.includes('*') ||
        types.includes(payload?.type)
      ) {
        callbackRef.current?.(payload)
      }
    }
    listeners.add(handler)
    ensureConnected()
    return () => {
      listeners.delete(handler)
      maybeClose()
    }
  }, [])
}

/**
 * Xarici səs faylına ehtiyac olmadan Web Audio API ilə səsli xəbərdarlıq (chime / alarm).
 */
export function playAlertSound(tone = 'info') {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()

    const playNote = (freq, startOffset, duration, type = 'sine', gainVal = 0.14) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset)
      gain.gain.setValueAtTime(gainVal, ctx.currentTime + startOffset)
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + startOffset + duration
      )
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(ctx.currentTime + startOffset)
      osc.stop(ctx.currentTime + startOffset + duration)
    }

    if (tone === 'warning') {
      playNote(880, 0, 0.18, 'triangle', 0.18)
      playNote(660, 0.2, 0.18, 'triangle', 0.18)
      playNote(880, 0.4, 0.25, 'triangle', 0.2)
    } else {
      playNote(587.33, 0, 0.16, 'sine', 0.14)
      playNote(880, 0.15, 0.24, 'sine', 0.14)
    }

    setTimeout(() => {
      ctx.close().catch(() => {})
    }, 1000)
  } catch {
    // Brauzer autoplay bloklayıbsa səssiz keçirik
  }
}
