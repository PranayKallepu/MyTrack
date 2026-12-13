import { MoreHorizontal } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

interface Action {
  label: string
  onSelect: () => void
  danger?: boolean
}

/** The "..." menu on section and phase headers (Rename, Add, Delete). */
export default function ActionsMenu({ label, actions }: { label: string; actions: Action[] }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="rounded px-1.5 text-gray-500 hover:bg-gray-200 max-md:h-11 max-md:min-w-11"
      >
        <MoreHorizontal size={16} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-1 w-40 rounded-md border border-gray-200 bg-white py-1 shadow-lg"
        >
          {actions.map((action) => (
            <button
              key={action.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                action.onSelect()
              }}
              className={`block w-full px-3 py-1.5 text-left text-sm hover:bg-gray-100 max-md:py-3 ${action.danger ? 'text-red-600' : 'text-gray-700'}`}
            >
              {action.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
