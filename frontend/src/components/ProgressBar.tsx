import type { Progress } from '../api/types'

interface Props {
  progress: Progress
  /** Hide the "done / total" text, e.g. in the narrow sidebar. */
  compact?: boolean
  className?: string
}

/** Shows server-calculated progress. An empty group is a grey "0 / 0", never a red 0%. */
export default function ProgressBar({ progress, compact = false, className = '' }: Props) {
  const empty = progress.total === 0
  const complete = !empty && progress.done === progress.total
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress.percent}
        aria-label={`${progress.percent}% done`}
        className="h-2 w-24 shrink-0 overflow-hidden rounded-full bg-gray-200"
      >
        <div
          className={`h-full rounded-full ${complete ? 'bg-green-500' : 'bg-primary-500'}`}
          style={{ width: `${progress.percent}%` }}
        />
      </div>
      {!empty && (
        <span className="w-9 text-right text-xs font-medium text-gray-700 tabular-nums">
          {progress.percent}%
        </span>
      )}
      {!compact && (
        <span className="text-xs whitespace-nowrap text-gray-500 tabular-nums">
          {progress.done} / {progress.total}
        </span>
      )}
    </div>
  )
}
