import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const lock = JSON.parse(await readFile('package-lock.json', 'utf8'))
const inventory = []
await mkdir('docs/licenses', { recursive: true })
for (const [path, metadata] of Object.entries(lock.packages)) {
  if (!path) continue
  const name = path.split('node_modules/').at(-1)
  const item = { name, version: metadata.version, license: metadata.license ?? 'UNDECLARED', development: Boolean(metadata.dev), optional: Boolean(metadata.optional), notice: null, additionalNotices: [] }
  try {
    const files = (await readdir(path, { withFileTypes: true })).filter(file => file.isFile()).map(file => file.name)
    const license = files.find(file => /^licen[cs]e(\.|$)/i.test(file))
    if (license) {
      const target = `${name.replaceAll('/', '__')}-${metadata.version}.txt`
      await writeFile(join('docs/licenses', target), await readFile(join(path, license)))
      item.notice = `licenses/${target}`
    }
    for (const file of files.filter(file => file !== license && /licen[cs]e|notice|copyright/i.test(file))) {
      const target = `${name.replaceAll('/', '__')}-${metadata.version}__${file}.txt`
      await writeFile(join('docs/licenses', target), await readFile(join(path, file)))
      item.additionalNotices.push(`licenses/${target}`)
    }
  } catch { /* Optional binaries for other platforms are not installed. */ }
  inventory.push(item)
}
inventory.sort((a, b) => a.name.localeCompare(b.name))
await writeFile('docs/DEPENDENCIES.json', JSON.stringify(inventory, null, 2) + '\n')
console.log(`${inventory.length} lockfile entries; ${inventory.filter(item => item.notice).length} installed license texts; ${inventory.reduce((count, item) => count + item.additionalNotices.length, 0)} additional notices; undeclared: ${inventory.filter(item => item.license === 'UNDECLARED').length}`)
