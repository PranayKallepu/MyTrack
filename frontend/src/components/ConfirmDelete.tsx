import { useState } from 'react'
import Button from './Button'
import { errorMessage } from './labels'
import Modal from './Modal'

interface Props {
  title: string
  /** What will be removed, e.g. "This deletes 2 phases, 5 sections and 34 tasks." */
  message: string
  onConfirm: () => Promise<unknown>
  onClose: () => void
  confirmLabel?: string
}

export default function ConfirmDelete({
  title,
  message,
  onConfirm,
  onClose,
  confirmLabel = 'Delete',
}: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const confirm = async () => {
    setBusy(true)
    setError(null)
    try {
      await onConfirm()
      onClose()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-sm text-gray-700">{message}</p>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="danger" onClick={confirm} disabled={busy}>
          {busy ? 'Deleting…' : confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
