import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import Button from '../../components/Button'
import { errorMessage } from '../../components/labels'
import Modal from '../../components/Modal'
import ColorPicker from './ColorPicker'
import { PROJECT_COLORS } from './colors'
import { useCreateProject } from './useProjects'

/** Flow F1: name, optional description and colour; opens the new workspace. */
export default function NewProjectModal({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [color, setColor] = useState<string | null>(PROJECT_COLORS[0])
  const create = useCreateProject()
  const navigate = useNavigate()

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return
    create.mutate(
      { name: name.trim(), description: description.trim() || null, color },
      {
        onSuccess: (project) => {
          onClose()
          navigate(`/projects/${project.id}`)
        },
      },
    )
  }

  return (
    <Modal title="New project" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-medium text-gray-700">
          Name
          <input
            autoFocus
            required
            maxLength={120}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
          />
        </label>
        <label className="block text-sm font-medium text-gray-700">
          Description <span className="font-normal text-gray-400">(optional)</span>
          <textarea
            rows={2}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
          />
        </label>
        <div className="text-sm font-medium text-gray-700">
          <span className="mb-1 block">Colour</span>
          <ColorPicker value={color} onChange={setColor} />
        </div>
        {create.isError && <p className="text-sm text-red-600">{errorMessage(create.error)}</p>}
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={create.isPending || !name.trim()}>
            {create.isPending ? 'Creating…' : 'Create'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
