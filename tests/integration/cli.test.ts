import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { render, transcriptReport } from '../../src/report/index.js'
import { fixture, id, lines, marker, ordinary, profiles, run, thread } from '../fixtures/sessions.js'

function cli(...args: string[]) {
  const result = spawnSync(process.execPath, ['dist/src/cli.js', ...args], { encoding: 'utf8' })
  for (const token of [marker,thread,'/synthetic','Error:',process.cwd()]) {
    assert.ok(!result.stdout.includes(token) && !result.stderr.includes(token))
  }
  return result
}

test('offline command, localized output and repeatable language-independent JSON', () => {
  for (const [name,code] of [['complete','PTDS'],['partial','?TDS'],['sparse','????'],['balanced','????']] as const) {
    const args = ['demo',name]
    const en = cli(...args,'--json')
    assert.equal(en.status,0)
    assert.equal(en.stdout,cli(...args,'--json','--lang','zh-CN').stdout)
    const r = JSON.parse(en.stdout)
    assert.equal(r.synthetic,true)
    assert.equal(r.score.code,code)
    assert.equal(r.score.results[0].share, name === 'sparse' ? '3/4' : name === 'complete' ? '5/6' : '1/2')
    const zh = cli(...args,'--lang','zh-CN').stdout
    assert.match(zh,/合成演示/)
    assert.ok(zh.includes(code))
    if (name === 'complete') {
      assert.match(zh,/总导演 · 导演者/)
      assert.match(zh,/逐个移除目标 · 保持原方向 0\/4 · 回到平衡 0\/4 · 转向另一侧 0\/4 · 证据不足 4\/4/)
      assert.deepEqual(r.score.results[0].sensitivity.goal, { retained: 4, total: 4, lostEligibility: 4,
        outcomes: { same: 0, balanced: 0, opposite: 0, insufficient: 4 } })
    }
    if (name === 'partial') assert.match(zh,/PTDS 总导演 \/ VTDS 策展人/)
    if (name === 'sparse') assert.doesNotMatch(zh,/75.00%/)
    if (name === 'balanced') assert.match(zh,/倾向平衡 · 50.00% \/ 50.00%/)
  }
  assert.match(cli('demo','complete').stdout,/Director · Directors/)
  assert.match(cli('demo','gap').stdout,
    /Remove one session · Same direction 3\/7 · Back to balance 4\/7 · Opposite direction 0\/7 · Insufficient evidence 0\/7/)
  const gap = JSON.parse(cli('demo','gap','--json').stdout)
  assert.equal(gap.evidence.length,7)
  assert.equal(gap.opportunity.reason,'respondent')
  assert.equal(gap.opportunity.goal,8)
  assert.equal(gap.score.code,'???S')
  assert.equal(gap.score.results[3].share,'5/9')
  assert.deepEqual(gap.missingReview.scenarios, [
    { side: 'LEFT', share: '3/5', direction: 'LEFT' },
    { side: 'RIGHT', share: '1/2', direction: 'BALANCED' }
  ])
  const text = cli('demo','gap','--lang','zh-CN').stdout
  assert.match(text,/两种假设都不计分/)
  assert.match(text,/A → 倾向平衡 · S = 50.00%/)
})

test('three ordinary formats reach only unverified coverage with no private bytes or writes', t => {
  const args = ['analyze','--as-of','2026-02-28T12:00:00Z','--zone','UTC']
  // Distinct threads. Two competing versions of one thread must stay disputed.
  const selected = profiles.map(p => fixture(t,p,lines([...ordinary(p),'{'])
    .replaceAll(thread, p === 'paginated' ? id(80) : thread),marker + '.jsonl'))
  const before = selected.map(s => readFileSync(s.path))
  for (const s of selected) args.push('--' + s.source, s.path)
  const json = cli(...args,'--json')
  assert.equal(json.status,0)
  assert.equal(json.stdout,cli(...args,'--json').stdout)
  const report = JSON.parse(json.stdout)
  assert.equal(report.mode,'analyze')
  assert.equal(report.gapEffect,'unknown')
  assert.equal(report.score.code,'????')
  assert.deepEqual(report.evidence,[])
  assert.equal(report.batch.coverage.reasons.unparsed_tail,3)
  assert.deepEqual(report.batch.observations.map((o: Record<string, number>) =>
    [o.candidates,o.unknownAuthor,o.unresolvedDay,o.writeFallback]),[[2,2,2,0],[2,2,0,2],[2,2,0,0]])
  assert.ok(report.score.results.every((r: {share: unknown}) => r.share === null))
  assert.match(cli(...args,'--lang','zh-CN').stdout,/归属未确认/)
  assert.doesNotMatch(cli(...args).stdout,/%|Synthetic demonstration/)
  for (const [i,s] of selected.entries()) {
    assert.deepEqual(readdirSync(dirname(s.path)),[marker + '.jsonl'])
    assert.deepEqual(readFileSync(s.path),before[i])
    assert.ok(!json.stdout.includes(dirname(s.path)))
  }
  for (const order of [selected,selected.toReversed()]) {
    const r = transcriptReport(order,{ ...run, limits: { units: 2 } })
    assert.equal(r.status,'interrupted')
    assert.match(render(r, 'zh-CN'), /记录及其关联信息/)
    assert.match(render(r, 'en'), /records and related details/)
    assert.ok(!('score' in r) && !('evidence' in r))
  }
})

test('competing legacy and paginated representations cannot establish two histories', t => {
  const selected = (['legacy','paginated'] as const).map(p => fixture(t,p,lines(ordinary(p))))
  const r = transcriptReport(selected,run)
  assert.equal(r.status,'complete')
  assert.equal(r.batch.coverage.rows.candidate,0)
  assert.ok(r.batch.coverage.reasons.ambiguous_history)
})

test('invalid options, rejected selection and resource interruption never leak or score', () => {
  for (const args of [['demo','complete','--codex',marker],['analyze'],['analyze','--allow-human'],
    ['analyze','--zone',marker,'--claude',marker],['analyze','--from','2026-02-30','--codex',marker],
    ['demo',marker],['analyze','--as-of','never','--codex',marker]]) {
    const r = cli(...args,'--json')
    assert.equal(r.status,2)
    assert.equal(r.stdout,'')
    assert.deepEqual(JSON.parse(r.stderr),{ error: 'invalid_request' })
  }
  for (const n of [1,257]) {
    const args = Array.from({ length: n },() => ['--codex',marker + '.jsonl.zst']).flat()
    const r = cli('analyze',...args,'--json')
    assert.equal(r.status,1)
    assert.ok(!('score' in JSON.parse(r.stdout)))
    assert.match(r.stdout, n === 1 ? /unsupported_compression/ : /run_limit/)
  }
})
