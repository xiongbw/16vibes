import { demos, type Demo } from './analysis/demo.js'
import type { Run, Selection } from './contracts/index.js'
import { instant } from './reader/calendar.js'
import { demoReport, render, transcriptReport } from './report/index.js'
import { copy, type Language } from './report/copy.js'

const args = process.argv.slice(2)
const lang: Language = args.some((arg, i) => arg === '--lang' && args[i + 1] === 'zh-CN') ? 'zh-CN' : 'en'
const json = args.includes('--json')

function parse() {
  const [mode, ...rest] = args
  if (mode === 'demo' && rest.length === 0) throw new Error()
  const example = mode === 'demo' ? rest.shift() : undefined
  const selection: Selection[] = []
  const run: Run = { asOf: Date.now() }
  const seen = new Set<string>()
  for (let i = 0; i < rest.length; i++) {
    const flag = rest[i]!
    if (flag !== '--claude' && flag !== '--codex' && seen.has(flag)) throw new Error()
    seen.add(flag)
    if (flag === '--json') continue
    const value = rest[++i]
    if (!value || value.startsWith('--')) throw new Error()
    if (flag === '--lang' && (value === 'en' || value === 'zh-CN')) continue
    if (mode !== 'analyze') throw new Error()
    if (flag === '--zone') run.zone = value
    else if (flag === '--from') run.from = value
    else if (flag === '--through') run.through = value
    else if (flag === '--as-of') {
      const time = instant(value)
      if (time === undefined) throw new Error()
      run.asOf = time
    } else if (flag === '--codex' || flag === '--claude') {
      selection.push({ source: flag === '--codex' ? 'codex' : 'claude', path: value })
    } else throw new Error()
  }
  if (mode === 'demo' && demos.some(d => d === example)) return demoReport(example as Demo)
  if (mode === 'analyze' && selection.length) return transcriptReport(selection, run)
  throw new Error()
}

function help() {
  return [copy[lang].usage,
    'node dist/src/cli.js demo ' + demos.join('|') + ' [--lang en|zh-CN] [--json]',
    'node dist/src/cli.js analyze (--claude FILE | --codex FILE)... [--lang en|zh-CN] [--json]',
    '  [--as-of ISO] [--zone ZONE] [--from YYYY-MM-DD|all] [--through YYYY-MM-DD]'].join('\n')
}

if (args[0] === '--help') console.log(help())
else {
  try {
    const report = parse()
    console.log(json ? JSON.stringify(report) : render(report, lang))
    if (report.status !== 'complete') process.exitCode = 1
  } catch {
    console.error(json ? '{"error":"invalid_request"}' : copy[lang].invalid + '\n' + help())
    process.exitCode = 2
  }
}
