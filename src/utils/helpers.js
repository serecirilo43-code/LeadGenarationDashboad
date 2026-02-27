export function formatDateShort(str) {
  if (!str) return '—'
  try {
    const d = new Date(str)
    if (isNaN(d.getTime())) return str
    return d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })
  } catch { return str }
}

export function toDateTimeLocal(str) {
  if (!str) return ''
  try {
    const d = new Date(str)
    if (isNaN(d.getTime())) return ''
    const offset = d.getTimezoneOffset()
    const local  = new Date(d.getTime() - offset * 60000)
    return local.toISOString().substring(0, 16)
  } catch { return '' }
}

export function truncate(str, max = 35) {
  if (!str) return '—'
  return str.length > max ? str.substring(0, max) + '…' : str
}

export function clientInitial(name) {
  return (name || '?').trim()[0].toUpperCase()
}

export function pageNumbers(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  if (current <= 4) return [1, 2, 3, 4, 5, '…', total]
  if (current >= total - 3) return [1, '…', total - 4, total - 3, total - 2, total - 1, total]
  return [1, '…', current - 1, current, current + 1, '…', total]
}

export const STATUS_CLASSES = {
  New:       'status-new',
  Contacted: 'status-contacted',
  Qualified: 'status-qualified',
  Quoted:    'status-quoted',
  Won:       'status-won',
  Lost:      'status-lost',
}
