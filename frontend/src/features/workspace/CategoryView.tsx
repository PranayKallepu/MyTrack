import { ChevronDown, ChevronRight, Plus } from 'lucide-react'
import { useState } from 'react'
import type { CategoryNode, PhaseNode, SectionNode, TaskFields, TaskParent } from '../../api/types'
import ActionsMenu from '../../components/ActionsMenu'
import ConfirmDelete from '../../components/ConfirmDelete'
import { describeCounts } from '../../components/counts'
import InlineEdit from '../../components/InlineEdit'
import NameModal from '../../components/NameModal'
import ProgressBar from '../../components/ProgressBar'
import SortableList, { DragHandle, type HandleProps } from '../../components/SortableList'
import type { TaskFilters } from '../tasks/filters'
import TaskList from '../tasks/TaskList'
import { parentKey } from './parentKey'
import { useCreateTask, useReorder, useStructureMutations, useUpdateTask } from './useWorkspace'

interface Props {
  projectId: string
  category: CategoryNode
  filters: TaskFilters
  addingTo: string | null
  setAddingTo: (key: string | null) => void
  onOpenTask: (taskId: string) => void
}

type Dialog =
  | { kind: 'newPhase' }
  | { kind: 'newSection'; phase: PhaseNode }
  | { kind: 'deletePhase'; phase: PhaseNode }
  | { kind: 'deleteSection'; section: SectionNode }

export default function CategoryView(props: Props) {
  const { projectId, category } = props
  const structure = useStructureMutations(projectId)
  const reorder = useReorder(projectId)
  const createTask = useCreateTask(projectId)
  const updateTask = useUpdateTask(projectId)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())

  const toggle = (id: string) =>
    setCollapsed((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const taskListProps = (parent: TaskParent, tasks: CategoryNode['tasks']) => ({
    tasks,
    parent,
    filters: props.filters,
    adding: props.addingTo === parentKey(parent),
    onStartAdding: () => props.setAddingTo(parentKey(parent)),
    onStopAdding: () => props.setAddingTo(null),
    onCreate: (target: TaskParent, title: string) =>
      createTask.mutateAsync({ parent: target, title }),
    onOpen: props.onOpenTask,
    onChange: (id: string, changes: Partial<TaskFields>) => updateTask.mutate({ id, changes }),
    onReorder: (target: TaskParent, ids: string[]) =>
      reorder.mutate({ kind: 'tasks', parent: target, ids }),
  })

  return (
    <section aria-label={category.name}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{category.name}</h2>
        <ProgressBar progress={category.progress} />
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-3">
        <h3 className="mb-1 px-2 text-xs font-semibold tracking-wide text-gray-500 uppercase">
          Tasks in this category
        </h3>
        <TaskList
          {...taskListProps({ categoryId: category.id, sectionId: null }, category.tasks)}
        />
      </div>

      <SortableList
        className="mt-4 space-y-3"
        items={category.phases}
        onReorder={(ids) => reorder.mutate({ kind: 'phases', categoryId: category.id, ids })}
        renderItem={(phase, handle) => (
          <PhaseBlock
            phase={phase}
            handle={handle}
            collapsed={collapsed.has(phase.id)}
            onToggle={() => toggle(phase.id)}
            onRename={(name) => structure.renamePhase.mutateAsync({ id: phase.id, name })}
            onAddSection={() => setDialog({ kind: 'newSection', phase })}
            onDelete={() => setDialog({ kind: 'deletePhase', phase })}
          >
            <SortableList
              className="space-y-2"
              items={phase.sections}
              onReorder={(ids) => reorder.mutate({ kind: 'sections', phaseId: phase.id, ids })}
              renderItem={(section, sectionHandle) => (
                <SectionBlock
                  section={section}
                  handle={sectionHandle}
                  collapsed={collapsed.has(section.id)}
                  onToggle={() => toggle(section.id)}
                  onRename={(name) => structure.renameSection.mutateAsync({ id: section.id, name })}
                  onAddTask={() => {
                    setCollapsed((current) => {
                      const next = new Set(current)
                      next.delete(section.id)
                      return next
                    })
                    props.setAddingTo(section.id)
                  }}
                  onDelete={() => setDialog({ kind: 'deleteSection', section })}
                >
                  <TaskList
                    {...taskListProps(
                      { categoryId: category.id, sectionId: section.id },
                      section.tasks,
                    )}
                  />
                </SectionBlock>
              )}
            />
            <button
              type="button"
              aria-label="+ Phase"
              onClick={() => setDialog({ kind: 'newSection', phase })}
              className="mt-2 inline-flex items-center gap-1 rounded px-2 py-1 text-sm text-primary-600 hover:bg-primary-50 max-md:py-3"
            >
              <Plus size={14} aria-hidden="true" />
              Phase
            </button>
          </PhaseBlock>
        )}
      />
      <button
        type="button"
        aria-label="+ Section"
        onClick={() => setDialog({ kind: 'newPhase' })}
        className="mt-3 inline-flex items-center gap-1 rounded px-2 py-1 text-sm text-primary-600 hover:bg-primary-50 max-md:py-3"
      >
        <Plus size={14} aria-hidden="true" />
        Section
      </button>

      {dialog?.kind === 'newPhase' && (
        <NameModal
          title={`New section in ${category.name}`}
          maxLength={120}
          onSubmit={(name) => structure.createPhase.mutateAsync({ categoryId: category.id, name })}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'newSection' && (
        <NameModal
          title={`New phase in ${dialog.phase.name}`}
          maxLength={120}
          onSubmit={(name) =>
            structure.createSection.mutateAsync({ phaseId: dialog.phase.id, name })
          }
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'deletePhase' && (
        <ConfirmDelete
          title={`Delete ${dialog.phase.name}?`}
          message={`This deletes ${describeCounts({
            sections: dialog.phase.sections.length,
            tasks: dialog.phase.progress.total,
          })}.`}
          onConfirm={() => structure.deletePhase.mutateAsync(dialog.phase.id)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'deleteSection' && (
        <ConfirmDelete
          title={`Delete ${dialog.section.name}?`}
          message={`This deletes ${describeCounts({ tasks: dialog.section.progress.total })}.`}
          onConfirm={() => structure.deleteSection.mutateAsync(dialog.section.id)}
          onClose={() => setDialog(null)}
        />
      )}
    </section>
  )
}

interface BlockProps {
  handle: HandleProps
  collapsed: boolean
  onToggle: () => void
  onRename: (name: string) => Promise<unknown>
  onDelete: () => void
  children: React.ReactNode
}

function PhaseBlock({
  phase,
  onAddSection,
  ...props
}: BlockProps & { phase: PhaseNode; onAddSection: () => void }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-3">
      <BlockHeader
        name={phase.name}
        kind="section"
        progress={phase.progress}
        extraAction={{ label: 'Add phase', onSelect: onAddSection }}
        {...props}
        titleClass="font-semibold"
      />
      {!props.collapsed && <div className="mt-2 pl-4">{props.children}</div>}
    </div>
  )
}

function SectionBlock({
  section,
  onAddTask,
  ...props
}: BlockProps & { section: SectionNode; onAddTask: () => void }) {
  return (
    <div className="rounded-md bg-gray-50 p-2">
      <BlockHeader
        name={section.name}
        kind="phase"
        progress={section.progress}
        extraAction={{ label: 'Add task', onSelect: onAddTask }}
        {...props}
        titleClass="font-medium"
      />
      {!props.collapsed && <div className="mt-1">{props.children}</div>}
    </div>
  )
}

function BlockHeader({
  name,
  kind,
  progress,
  extraAction,
  handle,
  collapsed,
  onToggle,
  onRename,
  onDelete,
  titleClass,
}: Omit<BlockProps, 'children'> & {
  name: string
  kind: 'phase' | 'section'
  progress: PhaseNode['progress']
  extraAction: { label: string; onSelect: () => void }
  titleClass: string
}) {
  const [renaming, setRenaming] = useState(false)
  return (
    <div className="group flex flex-wrap items-center gap-2">
      <DragHandle handle={handle} label={`Reorder ${kind} ${name}`} />
      <button
        type="button"
        aria-expanded={!collapsed}
        aria-label={`${collapsed ? 'Expand' : 'Collapse'} ${name}`}
        onClick={onToggle}
        className="w-4 text-gray-500 max-md:flex max-md:h-11 max-md:w-8 max-md:items-center max-md:justify-center"
      >
        {collapsed ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
      </button>
      <div className={`min-w-0 flex-1 truncate text-sm ${titleClass}`}>
        <InlineEdit
          key={renaming ? 'editing' : 'viewing'}
          startEditing={renaming}
          onFinish={() => setRenaming(false)}
          value={name}
          onSave={onRename}
          maxLength={120}
          label={`Rename ${kind}`}
        />
      </div>
      <ProgressBar progress={progress} />
      <ActionsMenu
        label={`${kind} actions for ${name}`}
        actions={[
          { label: 'Rename', onSelect: () => setRenaming(true) },
          extraAction,
          { label: 'Delete', onSelect: onDelete, danger: true },
        ]}
      />
    </div>
  )
}
