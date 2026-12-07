// "Biletlərim" siyahısının son uğurlu nüsxəsi: internet olmayanda (məs. arena girişində zəif şəbəkə)
// QR biletlər yenə də göstərilsin. Yalnız ən son daxil olmuş istifadəçinin siyahısı saxlanılır və
// çıxışda / sessiya bitəndə silinir. Şəxsiyyət şəkilləri və s. burada YOXDUR — yalnız bilet kartı sahələri.

const CACHE_KEY = 'ha_tickets_cache'

// Yalnız hazırda daxil olmuş istifadəçinin adı. Çıxışdan əvvəl başlamış sorğu çıxışdan sonra qayıdarsa,
// siyahını yenidən yazmasın deyə saxlamazdan əvvəl yoxlanılır.
function loggedInUsername() {
  try {
    const raw = localStorage.getItem('ha_auth')
    const parsed = raw ? JSON.parse(raw) : null
    return parsed?.token ? parsed.username || '' : ''
  } catch {
    return ''
  }
}

export function saveTicketsCache(username, tickets) {
  if (!username || !Array.isArray(tickets) || loggedInUsername() !== username) return
  try {
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ username, savedAt: Date.now(), tickets })
    )
  } catch {
    // yaddaş dolu və ya əlçatmazdır — oflayn nüsxə olmadan işləyirik
  }
}

export function loadTicketsCache(username) {
  if (!username) return null
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed?.username !== username || !Array.isArray(parsed.tickets)) return null
    return { tickets: parsed.tickets, savedAt: Number(parsed.savedAt) || null }
  } catch {
    return null
  }
}

export function clearTicketsCache() {
  try {
    localStorage.removeItem(CACHE_KEY)
  } catch {
    // ignore
  }
}
