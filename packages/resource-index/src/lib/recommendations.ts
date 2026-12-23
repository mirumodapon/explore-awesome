export interface Recommendation {
  resource: string
  note?: string | undefined
}

export interface Recommender {
  username: string
  name: string
  url: string | undefined
  recommendations: Recommendation[]
}

export function assertKnownResources(
  recommenders: readonly Recommender[],
  resourceIds: ReadonlySet<string>,
): void {
  for (const { username, recommendations } of recommenders) {
    const seen = new Set<string>()
    for (const { resource } of recommendations) {
      if (!resourceIds.has(resource)) {
        throw new Error(`users/${username}.yaml recommends unknown resource "${resource}"`)
      }
      if (seen.has(resource)) {
        throw new Error(`users/${username}.yaml recommends "${resource}" more than once`)
      }
      seen.add(resource)
    }
  }
}

export function recommendersOf(
  resourceId: string,
  recommenders: readonly Recommender[],
): Recommender[] {
  return recommenders.filter(({ recommendations }) =>
    recommendations.some(({ resource }) => resource === resourceId),
  )
}
