import type { ProjectTree, Task } from '../../api/types'

export function breadcrumbFor(tree: ProjectTree, task: Pick<Task, 'categoryId' | 'sectionId'>) {
  const category = tree.categories.find((c) => c.id === task.categoryId)
  if (!category) return ''
  for (const phase of category.phases) {
    const section = phase.sections.find((s) => s.id === task.sectionId)
    if (section) return `${category.name} › ${phase.name} › ${section.name}`
  }
  return category.name
}
