import { useSyncExternalStore } from 'react'

/** Remembers whether the last request failed because the server was unreachable,
 * so the layout can show the "Can't reach the server" banner (document 2, states). */
let unreachable = false
const listeners = new Set<() => void>()

export function setServerUnreachable(value: boolean) {
  if (value === unreachable) return
  unreachable = value
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useServerUnreachable() {
  return useSyncExternalStore(subscribe, () => unreachable)
}
