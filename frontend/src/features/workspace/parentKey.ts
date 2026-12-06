import type { TaskParent } from '../../api/types'

/** Identifies one task list: a section, or a category's own tasks. */
export const parentKey = (parent: TaskParent) => parent.sectionId ?? `category:${parent.categoryId}`
