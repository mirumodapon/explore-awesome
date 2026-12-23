export const COLLAPSED_CATALOGS_KEY = 'collapsed-catalogs'

export function saveCollapsed(id: string, isCollapsed: boolean): void {
  try {
    const collapsed = new Set(readCollapsed())
    if (isCollapsed) collapsed.add(id)
    else collapsed.delete(id)
    localStorage.setItem(COLLAPSED_CATALOGS_KEY, JSON.stringify([...collapsed]))
  } catch {
    // Storage can be blocked by the browser; collapsing still works on the current page.
  }
}

function readCollapsed(): string[] {
  const value: unknown = JSON.parse(localStorage.getItem(COLLAPSED_CATALOGS_KEY) ?? '[]')
  return Array.isArray(value) ? value.filter((id) => typeof id === 'string') : []
}
