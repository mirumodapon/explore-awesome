import type { APIRoute, GetStaticPaths } from 'astro'
import { getResources, getSnapshots, type LibraryResource } from '../../lib/library'

export const getStaticPaths = (async () => {
  const resources = await getResources()
  return resources
    .filter(({ sources }) => sources.length > 0)
    .map((resource) => ({ params: { id: resource.id }, props: { resource } }))
}) satisfies GetStaticPaths

export const GET: APIRoute<{ resource: LibraryResource }> = async ({ props }) =>
  Response.json(await getSnapshots(props.resource))
