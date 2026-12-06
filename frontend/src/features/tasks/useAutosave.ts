import { useCallback, useEffect, useRef, useState } from 'react'

export type SaveState = 'idle' | 'saving' | 'saved' | 'error'

/** Holds one field's draft and saves it `delay` ms after the last change (document 2:
 * about 600 ms). A failed save keeps the draft so the user can retry. */
export function useAutosave<T>(initial: T, save: (value: T) => Promise<unknown>, delay = 600) {
  const [value, setValue] = useState(initial)
  const [state, setState] = useState<SaveState>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pending = useRef<{ value: T } | null>(null)
  const saveRef = useRef(save)

  useEffect(() => {
    saveRef.current = save
  }, [save])

  const run = useCallback(async () => {
    timer.current = null
    const next = pending.current
    if (!next) return
    pending.current = null
    setState('saving')
    try {
      await saveRef.current(next.value)
      setState('saved')
    } catch {
      setState('error')
    }
  }, [])

  const change = useCallback(
    (next: T, immediate = false) => {
      setValue(next)
      pending.current = { value: next }
      if (timer.current) clearTimeout(timer.current)
      if (immediate) void run()
      else timer.current = setTimeout(() => void run(), delay)
    },
    [delay, run],
  )

  /** Updates the draft without saving it, e.g. while a required field is blank. */
  const hold = useCallback((next: T) => {
    setValue(next)
    pending.current = null
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    setState('idle')
  }, [])

  const retry = useCallback(() => {
    pending.current = { value }
    void run()
  }, [run, value])

  // Save anything still waiting when the panel closes.
  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current)
        void run()
      }
    },
    [run],
  )

  return { value, change, hold, state, retry }
}
