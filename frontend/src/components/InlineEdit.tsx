import { useState } from 'react'

interface Props {
  value: string
  onSave: (value: string) => Promise<unknown>
  maxLength: number
  label: string
  className?: string
  /** Open in edit mode, e.g. when chosen from a "..." menu. */
  startEditing?: boolean
  /** Called when editing ends (saved or cancelled). */
  onFinish?: () => void
}

/** Click the text to rename; Enter saves, Escape cancels. Keeps the text on failure. */
export default function InlineEdit({
  value,
  onSave,
  maxLength,
  label,
  className = '',
  startEditing = false,
  onFinish,
}: Props) {
  const [draft, setDraftState] = useState<string | null>(startEditing ? value : null)
  const setDraft = (next: string | null) => {
    setDraftState(next)
    if (next === null) onFinish?.()
  }
  const [error, setError] = useState<string | null>(null)

  if (draft === null) {
    return (
      <button
        type="button"
        title="Click to rename"
        onClick={() => setDraft(value)}
        className={`cursor-text rounded px-1 text-left hover:bg-gray-100 max-md:min-h-11 ${className}`}
      >
        {value}
      </button>
    )
  }

  const save = async () => {
    const trimmed = draft.trim()
    if (!trimmed || trimmed === value) {
      setDraft(null)
      setError(null)
      return
    }
    try {
      await onSave(trimmed)
      setDraft(null)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Not saved, retry')
    }
  }

  return (
    <span className="inline-flex flex-col">
      <input
        aria-label={label}
        autoFocus
        value={draft}
        maxLength={maxLength}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={save}
        onKeyDown={(event) => {
          if (event.key === 'Enter') void save()
          if (event.key === 'Escape') {
            event.stopPropagation()
            setDraft(null)
            setError(null)
          }
        }}
        className={`rounded border border-primary-400 px-1 focus:outline-none ${className}`}
      />
      {error && <span className="text-xs font-normal text-red-600">{error}</span>}
    </span>
  )
}
