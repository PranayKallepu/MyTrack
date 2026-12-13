import { GripVertical } from 'lucide-react'
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  horizontalListSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { HTMLAttributes, ReactNode } from 'react'

/** Props to spread on the element that acts as the drag handle. */
export type HandleProps = HTMLAttributes<HTMLElement> & {
  ref: (element: HTMLElement | null) => void
}

interface Props<T extends { id: string }> {
  items: T[]
  onReorder: (ids: string[]) => void
  renderItem: (item: T, handle: HandleProps) => ReactNode
  direction?: 'vertical' | 'horizontal'
  className?: string
}

/** A list reorderable by mouse, touch or keyboard (Space to lift, arrows, Space to drop). */
export default function SortableList<T extends { id: string }>({
  items,
  onReorder,
  renderItem,
  direction = 'vertical',
  className = '',
}: Props<T>) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const ids = items.map((item) => item.id)

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const from = ids.indexOf(String(active.id))
    const to = ids.indexOf(String(over.id))
    if (from < 0 || to < 0) return
    onReorder(arrayMove(ids, from, to))
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext
        items={ids}
        strategy={
          direction === 'vertical' ? verticalListSortingStrategy : horizontalListSortingStrategy
        }
      >
        <div className={className}>
          {items.map((item) => (
            <SortableItem key={item.id} id={item.id}>
              {(handle) => renderItem(item, handle)}
            </SortableItem>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  )
}

function SortableItem({
  id,
  children,
}: {
  id: string
  children: (handle: HandleProps) => ReactNode
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id })
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={isDragging ? 'relative z-10 opacity-70' : undefined}
    >
      {children({ ...attributes, ...listeners, ref: setActivatorNodeRef })}
    </div>
  )
}

/** The six-dot grip shown on hover. */
export function DragHandle({ handle, label }: { handle: HandleProps; label: string }) {
  return (
    <span
      {...handle}
      aria-label={label}
      title="Drag to reorder"
      className="cursor-grab touch-none px-1 text-gray-400 opacity-0 group-hover:opacity-100 focus:opacity-100 active:cursor-grabbing max-md:flex max-md:h-11 max-md:w-8 max-md:items-center max-md:justify-center max-md:opacity-100"
    >
      <GripVertical size={16} />
    </span>
  )
}
