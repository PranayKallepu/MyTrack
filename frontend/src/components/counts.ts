/** "2 sections, 5 phases and 34 tasks" – only the non-zero parts. UI words are swapped vs. code names (document 1). */
export function describeCounts(counts: { phases?: number; sections?: number; tasks: number }) {
  const parts: string[] = []
  const add = (n: number | undefined, word: string) => {
    if (n) parts.push(`${n} ${word}${n === 1 ? '' : 's'}`)
  }
  add(counts.phases, 'section')
  add(counts.sections, 'phase')
  add(counts.tasks, 'task')
  if (parts.length === 0) return 'nothing else'
  if (parts.length === 1) return parts[0]
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
}
