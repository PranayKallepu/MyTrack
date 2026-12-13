/** True when a key press is meant for a form field or an open dialog, not a shortcut. */
export function isTyping(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null
  if (!target) return false
  const tag = target.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable ||
    document.querySelector('[role="dialog"]') !== null
  )
}
