import { useState } from 'react'
import Button from '../../components/Button'
import { errorMessage } from '../../components/labels'
import Modal from '../../components/Modal'
import { selectBorder, selectClass } from '../../components/selectStyle'
import { useProjects } from '../projects/useProjects'

interface Props {
  categoryName: string
  /** The project the category is in now, or null when it is standalone. */
  currentProjectId: string | null
  onMove: (projectId: string | null) => Promise<unknown>
  onClose: () => void
}

const STANDALONE = ''

/** D15: move a category into an active project, or out of its project. */
export default function MoveCategoryModal({
  categoryName,
  currentProjectId,
  onMove,
  onClose,
}: Props) {
  const projects = useProjects('active')
  const [target, setTarget] = useState(currentProjectId ?? STANDALONE)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    setBusy(true)
    setError(null)
    try {
      await onMove(target === STANDALONE ? null : target)
      onClose()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <Modal title={`Move ${categoryName}`} onClose={onClose}>
      <label className="block text-sm font-medium text-gray-700">
        Project
        <select
          value={target}
          onChange={(event) => setTarget(event.target.value)}
          className={`mt-1 block w-full ${selectClass} ${selectBorder}`}
        >
          <option value={STANDALONE}>No project (standalone)</option>
          {(projects.data ?? []).map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
      </label>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="primary"
          disabled={busy || target === (currentProjectId ?? STANDALONE)}
          onClick={submit}
        >
          {busy ? 'Moving…' : 'Move'}
        </Button>
      </div>
    </Modal>
  )
}
