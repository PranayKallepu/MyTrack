/** Grey rows in the shape of a list; used instead of a full-page spinner. */
export default function Skeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="h-5 animate-pulse rounded bg-gray-200"
          style={{ width: `${90 - i * 10}%` }}
        />
      ))}
    </div>
  )
}
