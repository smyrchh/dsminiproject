import { spawnSync } from 'node:child_process'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { build } from 'esbuild'

const root = resolve(import.meta.dirname, '..')
const testsDir = join(root, 'tests')
const entryPoints = readdirSync(testsDir)
  .filter((name) => name.endsWith('.test.ts'))
  .map((name) => join(testsDir, name))

const outDir = mkdtempSync(join(tmpdir(), 'aquaroute-tests-'))

try {
  await build({
    entryPoints,
    outdir: outDir,
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node22',
    outExtension: { '.js': '.mjs' },
    packages: 'external',
  })

  const compiled = readdirSync(outDir)
    .filter((name) => name.endsWith('.mjs'))
    .map((name) => join(outDir, name))

  const result = spawnSync(process.execPath, ['--test', ...compiled], {
    stdio: 'inherit',
  })
  process.exitCode = result.status ?? 1
} finally {
  rmSync(outDir, { recursive: true, force: true })
}
