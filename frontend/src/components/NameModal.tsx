import { useState, type FormEvent } from 'react'
import Button from './Button'
import { errorMessage } from './labels'
import Modal from './Modal'

interface Props {
  title: string
  maxLength: number
  onSubmit: (name: string) => Promise<unknown>
  onClose: () => void
}

/** The one-field form for new categories, sections and phases. */
export default function NameModal({ title, maxLength, onSubmit, onClose }: Props) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    setError(null)
    try {
      await onSubmit(name.trim())
      onClose()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit}>
        <label className="block text-sm font-medium text-gray-700">
          Name
          <input
            autoFocus
            required
            value={name}
            maxLength={maxLength}
            onChange={(event) => setName(event.target.value)}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:ring-primary-500 focus:outline-none"
          />
        </label>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={busy || !name.trim()}>
            {busy ? 'Saving…' : 'Create'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
