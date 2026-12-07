import { pad } from '../../../utils/datetime'

/** "dd.mm.yyyy hh:mm"; boş və ya səhv dəyər üçün "—". */
export function formatDateTime(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`
}
