import { writeFile } from 'node:fs/promises'
import { downloadGithub } from '../src/github.ts'

// An optional CI token stays in Node and is never exported in the JSON file.
const data = await downloadGithub(undefined, process.env.GITHUB_TOKEN)
if (!data.repos.length) throw new Error('No public repositories found. Keeping the previous snapshot.')
await writeFile(new URL('../src/data/github.json', import.meta.url), JSON.stringify(data, null, 2) + '\n')
console.log(`GitHub · ${data.syncedAt} · ${data.repos.length} repositories · ${data.activity.length} events`)
