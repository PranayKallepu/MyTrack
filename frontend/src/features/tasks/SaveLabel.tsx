import type { SaveState } from './useAutosave'

export default function SaveLabel({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  if (state === 'saving') return <span className="text-xs text-gray-400">Saving…</span>
  if (state === 'saved') return <span className="text-xs text-green-600">Saved</span>
  if (state === 'error') {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="text-xs font-medium text-red-600 underline"
      >
        Not saved, retry
      </button>
    )
  }
  return null
}
