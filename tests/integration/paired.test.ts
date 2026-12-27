import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { scan } from '../../src/reader/index.js'
import { resolveFacts, type Fact } from '../../src/analysis/resolve.js'
import { transcriptReport } from '../../src/report/index.js'
import { score } from '../../src/scoring/index.js'
import { paired } from '../expected/sessions.js'
import { block, fixture, header, legacy, lines, page, pairedSession, profiles, project, run } from '../fixtures/sessions.js'

for (const format of profiles) {
  test(format + ' paired retention ledger, separate from production attribution', t => {
    for (const { loss, mirror, retained, mask } of paired) {
      const selected = [0,1,2,3].map(goal => fixture(t,format,
        lines(pairedSession(format,goal,mirror,goal === 3 ? loss : 'none'))))
      const emitted: string[] = []
      const observed: string[] = []
      const first = format === 'claude-project' ? 1 : 2
      const result = scan(selected, run, {
        observation: o => {
          if (o.disposition === 'candidate') {
            assert.equal(o.fragments.length, 1)
            assert.equal(o.fragments[0]?.kind, 'text')
            observed.push([o.file,o.row,o.clock.day].join('/'))
          }
        },
        text: ({file,row},position,body) => {
          assert.equal(position, 0)
          const part = row - first
          if (part === 0) assert.match(body,mirror ? /^Try a prototype/ : /^Compare layouts/)
          if (part === 1) assert.equal(body.includes('SQLite and JSON'), file !== 4 || loss !== 'options')
          if (part === 2) assert.match(body,mirror ? /^I choose SQLite/ : /^You choose storage/)
          emitted.push(file + '/' + part)
        }
      })
      assert.equal(result.status,'complete')
      assert.deepEqual(result.evidence, [])
      const expected: string[] = []
      const allowed: string[] = []
      for (const file of [1,2,3,4]) {
        for (const part of [0,1,2]) {
          if (file === 4 && ((loss === 'opening' && part === 0) || (loss === 'answer' && part === 2))) continue
          allowed.push(file + '/' + part)
          if (part !== 1) expected.push([file,first + part,file <= 2 ? '2026-01-10' : '2026-01-11'].join('/'))
        }
      }
      // Exact sets and order catch substitutions as well as missing and extra units.
      assert.deepEqual(observed,expected)
      assert.deepEqual(emitted,allowed)
      assert.equal(result.coverage.rows.candidate,expected.length)
      assert.equal(result.coverage.reasons.unknown_origin,expected.length)
      assert.equal(result.coverage.reasons.unlinked_view ?? 0,
        format !== 'claude-project' && ['opening','answer'].includes(loss) ? 1 : 0)

      const report = transcriptReport(selected, run)
      assert.equal(report.status, 'complete')
      assert.deepEqual(report.evidence, [])
      assert.equal(report.score.code, '????')

      // Test-only consequence of the annotations, conditional on authorship and
      // dates. Each of the four independent goals supplies at most one per axis.
      const weights = [0,0,0,0]
      const facts: Fact[] = []
      for (const entry of observed) {
        const [file,row] = entry.split('/').map(Number)
        const axes = row === first ? [0,2] : file === 4 && loss === 'options' ? [3] : [1,3]
        for (const a of axes) weights[a]!++
        assert.ok(file && row)
        const add = (meaning: Fact['meaning']) => {
          const choice = facts.length + 1
          facts.push({ choice, ref: { file, row }, session: file, independence: choice,
            scopes: [{ goal: file, scope: 1 }], origin: 'direct', grade: 'strong',
            clock: { basis: 'event', day: file <= 2 ? '2026-01-10' : '2026-01-11' }, meaning })
        }
        if (row === first) {
          add({ kind: 'opening', strategy: mirror ? 'trial' : 'compare', execution: 'before' })
          add({ kind: 'brief', detail: mirror ? 'self_contained' : 'voluntary', execution: 'before' })
        } else {
          add({ kind: 'authority', owner: mirror ? 'user' : 'assistant',
            viable: file !== 4 || loss !== 'options', priorUse: 'before' })
          add({ kind: 'review', schedule: mirror ? 'final' : 'stages', divisible: true, handoff: 'before' })
        }
      }
      assert.equal(weights.reduce((a,b) => a+b), retained)
      assert.equal(weights.map((w,i) => w === 4 ? (mirror ? 'VCBA' : 'PTDS')[i] : '?').join(''),mask)
      const { evidence } = resolveFacts(facts)
      const conditional = score(evidence)
      assert.equal(evidence.length, retained)
      assert.equal(conditional.code, mask)
      assert.deepEqual(conditional.results.map(r => String(r.weight)), weights.map(String))
    }
  })
}

test('paired common limit measures envelope loss independently of pole', t => {
  for (const pole of 'PVCTDBSA') {
    const body = '读'.repeat(200) + pole
    for (const format of profiles) {
      const input = format === 'claude-project' ? project(1,body)
        : format === 'legacy' ? legacy(body) : page([block(body)])
      const head = format === 'claude-project' ? [] : [header(format)]
      const bytes = Buffer.byteLength(JSON.stringify(input))
      for (const lineBytes of [bytes-1,bytes,bytes+1, 830]) {
        const result = scan([fixture(t,format,lines([...head,input]))], { ...run, limits: { lineBytes } })
        assert.equal(result.status,'complete')
        const fits = lineBytes === 830 ? format === 'legacy' : lineBytes >= bytes
        assert.equal(result.coverage.rows.candidate, Number(fits), format + '/' + bytes)
        assert.equal(result.coverage.reasons.size_limit ?? 0, Number(!fits))
      }
    }
  }
})

test('M1 synthetic English, Chinese and mixed requests survive all three envelopes', t => {
  // The three controlled CSVs use plain fields only. Refuse schema drift.
  const table = (name: string, columns: number) => readFileSync('docs/algorithm/' + name + '.csv','utf8')
    .trim().split(/\r?\n/).slice(1).map(line => {
      const values = line.split(',')
      assert.equal(values.length,columns)
      return values
    })
  const goals = table('goals',6)
  const clauses = table('clauses',5)
  const cases = table('profiles',5)
  const prompts: string[] = []
  for (const [,start,storage,request,review] of cases) {
    for (const [language,clause] of [[2,3],[3,4],[3,3]] as const) {
      for (const goal of goals) {
        const parts = [goal[language]]
        if (request === 'expanded') parts.push(goal[language+2])
        for (const key of [start,storage,review]) {
          const phrase = clauses.find(c => c[1] === key)?.[clause]
          assert.ok(phrase)
          parts.push(phrase)
        }
        prompts.push(parts.join(' '))
      }
    }
  }
  assert.equal(prompts.length,192)
  for (const format of profiles) {
    const rows = prompts.map((s,i) => format === 'legacy' ? legacy(s,i+1)
      : format === 'paginated' ? page([block(s)],i+1) : project(i+1,s))
    const data = format === 'claude-project' ? rows : [header(format),...rows]
    const observed: string[] = []
    const result = scan([fixture(t,format,lines(data))],run,{ text: (_,__,s) => observed.push(s) })
    assert.equal(result.status,'complete')
    assert.equal(result.coverage.rows.candidate,192)
    assert.deepEqual(observed,prompts)
  }
})
