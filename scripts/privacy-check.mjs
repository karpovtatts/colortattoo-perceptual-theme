import { readFile, readdir } from 'node:fs/promises'
import { extname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const ignoredDirectories = new Set(['node_modules', '.git', 'coverage', 'dist', 'data', 'output'])
const textExtensions = new Set(['.md', '.json', '.ts', '.mjs', '.cff', '.txt', '.yaml', '.yml', ''])
const forbiddenNames = [/^\.env(?:\.|$)/i, /server[_-]?info/i, /id_rsa/i, /\.pem$/i, /\.key$/i]
const forbiddenContent = [
  { name: 'private key', pattern: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { name: 'generic secret assignment', pattern: /(?:api[_-]?key|secret|password|token)\s*[:=]\s*["'][^"']{8,}["']/i },
  { name: 'Windows user path', pattern: /[A-Z]:\\Users\\[^\\\s]+\\/i },
  { name: 'Unix home path', pattern: /\/home\/[^/\s]+\// },
  { name: 'public IPv4 literal', pattern: /\b(?!(?:127|10|192\.168)\.)(?:\d{1,3}\.){3}\d{1,3}\b/ },
]

async function walk(directory) {
  const files = []
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.isDirectory() && ignoredDirectories.has(entry.name)) continue
    const path = join(directory, entry.name)
    if (entry.isDirectory()) files.push(...await walk(path))
    else files.push(path)
  }
  return files
}

const failures = []
for (const path of await walk(root)) {
  const name = relative(root, path)
  if (forbiddenNames.some((pattern) => pattern.test(name))) failures.push(`${name}: forbidden filename`)
  if (!textExtensions.has(extname(path).toLowerCase())) continue
  const content = await readFile(path, 'utf8')
  for (const rule of forbiddenContent) if (rule.pattern.test(content)) failures.push(`${name}: ${rule.name}`)
}

if (failures.length) {
  console.error(`Privacy check failed:\n${failures.map((failure) => `- ${failure}`).join('\n')}`)
  process.exit(1)
}
console.log('Privacy check passed: no forbidden filenames or high-risk content patterns found.')
