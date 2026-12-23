import { join } from 'node:path'
import { close, createIndex } from 'pagefind'

export async function buildSearchIndex(outputDirectory: string): Promise<number> {
  try {
    const { index, errors } = await createIndex()
    if (!index) throw new Error(`Cannot create the search index: ${errors.join(', ')}`)

    const added = await index.addDirectory({ path: outputDirectory })
    const written = await index.writeFiles({ outputPath: join(outputDirectory, 'pagefind') })
    const failures = [...added.errors, ...written.errors]
    if (failures.length > 0)
      throw new Error(`Cannot build the search index: ${failures.join(', ')}`)
    return added.page_count
  } finally {
    await close()
  }
}
