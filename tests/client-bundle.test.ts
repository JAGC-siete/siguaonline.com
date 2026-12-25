/**
 * _app is sent with every page of both products. Node's crypto got in once through a file of
 * constants and added ~100 KB to all of them, so this follows the imports the browser downloads.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { builtinModules } from 'node:module'
import { dirname, join, relative } from 'node:path'
import { describe, it } from 'node:test'

const ROOT = process.cwd()
const STATIC_IMPORT = /^(?:import|export)\s+(?!type\b)(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]/gm

function resolveFile(from: string, spec: string): string | null {
  const base = join(dirname(from), spec)
  return [`${base}.ts`, `${base}.tsx`, join(base, 'index.ts'), join(base, 'index.tsx')].find(existsSync) ?? null
}

function nodeImports(entry: string): string[] {
  const seen = new Set<string>()
  const found: string[] = []
  const visit = (file: string) => {
    if (seen.has(file)) return
    seen.add(file)
    for (const [, spec] of readFileSync(file, 'utf8').matchAll(STATIC_IMPORT)) {
      if (spec.startsWith('node:') || builtinModules.includes(spec)) found.push(`${relative(ROOT, file)} → ${spec}`)
      const next = spec.startsWith('.') ? resolveFile(file, spec) : null
      if (next) visit(next)
    }
  }
  visit(join(ROOT, entry))
  assert.ok(seen.size > 5, 'the walk must reach the components of _app')
  return found
}

describe('lo que baja el navegador en cada página', () => {
  it('_app no arrastra módulos de Node', () => {
    assert.deepEqual(nodeImports('pages/_app.tsx'), [])
  })
})
