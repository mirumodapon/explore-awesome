import type { APIRoute, GetStaticPaths } from 'astro'
import { getResources, getSnapshot } from '../../lib/library'

export const getStaticPaths = (async () => {
  const resources = await getResources()
  return resources.flatMap(({ id, source }) =>
    source === undefined ? [] : [{ params: { id }, props: { id, source } }],
  )
}) satisfies GetStaticPaths

export const GET: APIRoute<{ id: string; source: string }> = async ({ props }) =>
  Response.json(await getSnapshot(props.id, props.source))
