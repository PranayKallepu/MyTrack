import { useState } from 'react'
import type { ProjectTree, TaskParent } from '../../api/types'
import Button from '../../components/Button'
import { errorMessage } from '../../components/labels'
import Modal from '../../components/Modal'
import { selectBorder, selectClass } from '../../components/selectStyle'

interface Props {
  tree: ProjectTree
  current: TaskParent
  onMove: (target: TaskParent) => Promise<unknown>
  onClose: () => void
}

const encode = (parent: TaskParent) => `${parent.categoryId}|${parent.sectionId ?? ''}`

/** D5: move a task to another category or section of the same project. */
export default function MoveTaskModal({ tree, current, onMove, onClose }: Props) {
  const [target, setTarget] = useState(encode(current))
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    const [categoryId, sectionId] = target.split('|')
    setBusy(true)
    try {
      await onMove({ categoryId, sectionId: sectionId || null })
      onClose()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <Modal title="Move task" onClose={onClose}>
      <label className="block text-sm font-medium text-gray-700">
        Move to
        <select
          value={target}
          onChange={(event) => setTarget(event.target.value)}
          className={`mt-1 block w-full ${selectClass} ${selectBorder}`}
        >
          {tree.categories.map((category) => (
            <optgroup key={category.id} label={category.name}>
              <option value={encode({ categoryId: category.id, sectionId: null })}>
                {category.name} (directly)
              </option>
              {category.phases.flatMap((phase) =>
                phase.sections.map((section) => (
                  <option
                    key={section.id}
                    value={encode({ categoryId: category.id, sectionId: section.id })}
                  >
                    {category.name} › {phase.name} › {section.name}
                  </option>
                )),
              )}
            </optgroup>
          ))}
        </select>
      </label>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" onClick={submit} disabled={busy || target === encode(current)}>
          Move
        </Button>
      </div>
    </Modal>
  )
}
