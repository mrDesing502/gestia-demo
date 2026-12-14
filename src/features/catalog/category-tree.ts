import type { Category } from './types'

export type CategoryNode = { category: Category; depth: number }

/** Árbol aplanado en orden (padre, luego hijos). Las huérfanas cuentan como raíz. */
export function flattenTree(categories: Category[]): CategoryNode[] {
  const ids = new Set(categories.map((c) => c.id))
  const children = new Map<string | null, Category[]>()
  for (const c of categories) {
    const key = c.parent_id && ids.has(c.parent_id) ? c.parent_id : null
    children.set(key, [...(children.get(key) ?? []), c])
  }
  const out: CategoryNode[] = []
  const seen = new Set<string>()
  const walk = (parent: string | null, depth: number) => {
    for (const c of (children.get(parent) ?? []).toSorted((a, b) => a.name.localeCompare(b.name, 'es'))) {
      if (seen.has(c.id)) continue
      seen.add(c.id)
      out.push({ category: c, depth })
      walk(c.id, depth + 1)
    }
  }
  walk(null, 0)
  return out
}

/** Id de la categoría y de todas sus descendientes. */
export function descendantIds(categories: Category[], rootId: string): Set<string> {
  const result = new Set<string>([rootId])
  let grew = true
  while (grew) {
    grew = false
    for (const c of categories) {
      if (c.parent_id && result.has(c.parent_id) && !result.has(c.id)) {
        result.add(c.id)
        grew = true
      }
    }
  }
  return result
}

/** "Facial › Sérums" */
export function categoryPath(categories: Category[], id: string | null): string {
  if (!id) return ''
  const byId = new Map(categories.map((c) => [c.id, c]))
  const names: string[] = []
  let current = byId.get(id)
  const guard = new Set<string>()
  while (current && !guard.has(current.id)) {
    guard.add(current.id)
    names.unshift(current.name)
    current = current.parent_id ? byId.get(current.parent_id) : undefined
  }
  return names.join(' › ')
}
