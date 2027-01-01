import { execFileSync } from 'node:child_process'
import { chmodSync, copyFileSync, cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// Keep the private checkout distinct so npx resolves the published executable.
const name = '16vibes'
const { description, homepage, repository, bugs, keywords, engines, license, version: releaseVersion } = JSON.parse(readFileSync('package.json', 'utf8'))
const candidate = process.argv[2] === '--candidate'
const version = candidate ? releaseVersion : '0.0.0-local'
const stage = mkdtempSync(join(tmpdir(), '16vibes-pack-'))
try {
  // Compile only the launcher, its worker and their imports in an empty directory.
  execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '-p', 'tsconfig.local.json', '--outDir', stage], { stdio: 'inherit' })
  cpSync('dist/web', join(stage, 'web'), { recursive: true })
  copyFileSync('scripts/npm-readme.md', join(stage, 'README.md'))
  for (const file of ['LICENSE', 'ASSETS.md', 'THIRD_PARTY_NOTICES.md']) {
    copyFileSync(file, join(stage, file))
  }
  const entry = 'src/local/launch.js'
  const bin = join(stage, entry)
  writeFileSync(bin, '#!/usr/bin/env node\n' + readFileSync(bin, 'utf8'))
  chmodSync(bin, 0o755)
  writeFileSync(join(stage, 'package.json'), JSON.stringify({
    name, version, private: !candidate, license,
    description, homepage, repository, bugs, keywords,
    engines, type: 'module', bin: { [name]: entry }
  }, null, 2))
  const args = ['pack', '--offline', '--ignore-scripts']
  const options = { cwd: stage, stdio: 'inherit' }
  if (process.platform === 'win32') execFileSync('cmd.exe', ['/d', '/c', 'npm', ...args], options)
  else execFileSync('npm', args, options)
  const archive = name + '-' + version + '.tgz'
  copyFileSync(join(stage, archive), join('dist', archive))
} finally {
  rmSync(stage, { recursive: true, force: true })
}
