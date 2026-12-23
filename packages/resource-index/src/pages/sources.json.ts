import type { APIRoute, GetStaticPaths } from 'astro'
import { repositoriesOf } from '../lib/github-repository'
import { getAllSnapshots, getResources } from '../lib/library'
import type { Resource } from '../lib/resources'

export const getStaticPaths = (async () => {
  const resources = await getResources()
  return resources
    .filter((resource) => resource.sources.length > 0 || repositoriesOf(resource).length > 0)
    .map((resource) => ({ params: { id: resource.id }, props: { resource } }))
}) satisfies GetStaticPaths

export const GET: APIRoute<{ resource: Resource }> = async ({ props }) =>
  Response.json(await getAllSnapshots(props.resource))
