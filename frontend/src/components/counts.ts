/** "2 phases, 5 sections and 34 tasks" – only the non-zero parts. */
export function describeCounts(counts: { phases?: number; sections?: number; tasks: number }) {
  const parts: string[] = []
  const add = (n: number | undefined, word: string) => {
    if (n) parts.push(`${n} ${word}${n === 1 ? '' : 's'}`)
  }
  add(counts.phases, 'phase')
  add(counts.sections, 'section')
  add(counts.tasks, 'task')
  if (parts.length === 0) return 'nothing else'
  if (parts.length === 1) return parts[0]
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
}
