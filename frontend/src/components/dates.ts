/** Date helpers for YYYY-MM-DD strings, which are calendar dates with no time zone. */

export function todayIso(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

function daysBetween(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split('-').map(Number)
  const [ty, tm, td] = toIso.split('-').map(Number)
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000)
}

export type DueState = 'overdue' | 'soon' | 'normal'

/** Red when overdue, amber when due within 2 days; done tasks are never flagged. */
export function dueState(dueDate: string | null, done: boolean, today = todayIso()): DueState {
  if (!dueDate || done) return 'normal'
  const days = daysBetween(today, dueDate)
  if (days < 0) return 'overdue'
  if (days <= 2) return 'soon'
  return 'normal'
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "Dec 08" */
export function shortDate(iso: string): string {
  const [, month, day] = iso.split('-').map(Number)
  return `${MONTHS[month - 1]} ${String(day).padStart(2, '0')}`
}

/** "Dec 05" from an ISO timestamp, in local time. */
export function shortDateTime(timestamp: string): string {
  return shortDate(todayIso(new Date(timestamp)))
}
