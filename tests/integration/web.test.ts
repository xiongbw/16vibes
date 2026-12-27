import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { demos, samples } from '../../src/analysis/demo.js'
import { demoReport } from '../../src/report/example.js'
import { coverageReport } from '../../src/local/coverage.js'
import { roles } from '../../src/web/Character.js'
import { SampleReport, Coverage, percent } from '../../src/web/Report.js'
import { Scope } from '../../src/web/Scope.js'
import { standalone } from '../../src/web/export.js'
import { words } from '../../src/web/words.js'
import { Fraction } from '../../src/scoring/fraction.js'
import { fixture, lines, marker, ordinary, run, thread } from '../fixtures/sessions.js'

test('eligible percentages never round across the balance boundaries', () => {
  assert.equal(percent(new Fraction(11,20)), '55.00%')
  assert.equal(percent(new Fraction(549999,1000000)), '54.9999%')
  assert.equal(percent(new Fraction(450001,1000000)), '45.0001%')
  assert.equal(percent(new Fraction(5,9)), '55.56%')
})

test('synthetic inputs resolve deterministically across all roles and mixed evidence', () => {
  assert.equal(samples.length, 21)
  const codes = new Set<string>()
  for (const input of samples) {
    const data = demoReport(input)
    assert.deepEqual(data, demoReport(input))
    if (data.score.kind === 'complete') codes.add(data.score.code)
    if (input === 'mixed') {
      assert.equal(data.score.code, 'PTDS')
      assert.ok(data.score.results.every(r => r.left.n && r.right.n))
    }
  }
  assert.deepEqual(codes, new Set(roles))
})

for (const lang of ['zh-CN','en'] as const) {
  const t = words(lang)
  test('shared report and standalone file distinguish five synthetic states in ' + lang, async () => {
    for (const name of demos) {
      const data = demoReport(name)
      const before = JSON.stringify(data)
      const render = () => renderToStaticMarkup(createElement(SampleReport,{data,lang}))
      const body = render()
      const file = await standalone(body, '', lang)
      assert.equal(render(), body)
      assert.equal(before, JSON.stringify(data))
      assert.ok(file.includes(body) && file.includes(t.synthetic))
      assert.match(file,/default-src 'none'/)
      assert.doesNotMatch(file, /127\.0\.0\.1|Bearer |\/api|<script src|<input|<select|localStorage|fetch\(/)
      assert.ok(body.includes(t.reliable) && body.includes(t.formula))
      const reveal = body.split('id="scales"')[0]!
      assert.doesNotMatch(reveal, /\d+\.\d+%/)
      const positions = body.match(/style="left:/g) ?? []
      assert.equal(positions.length, name === 'sparse' ? 0 : name === 'gap' ? 1 : 4)
      if (name === 'complete') {
        assert.ok(body.includes('PTDS') && body.includes(t.unstable))
        assert.match(body, /83.33%/)
      } else if (name === 'partial') {
        assert.match(body, /data-role="ptds"/)
        assert.match(body, /data-role="vtds"/)
      } else if (name === 'balanced') {
        assert.ok(body.includes(t.even) && body.includes(t.guide))
        assert.match(body,/50.00%/)
      } else if (name === 'sparse') {
        assert.ok(!body.includes(t.guide) && body.includes(t.INSUFFICIENT))
        assert.doesNotMatch(body,/75.00%|data-copy|data-role/)
      } else {
        assert.ok(body.includes(t.gap) && body.includes(t.sensitive))
        assert.match(body,/60.00% \(3\/5\)/)
        assert.match(body,/50.00% \(1\/2\)/)
        assert.match(body,/55.56%/)
      }
    }
  })
  test('coverage export excludes transcript, identity, paths, controls and credentials in ' + lang, async ctx => {
    const input = fixture(ctx,'legacy',lines(ordinary('legacy')),marker + '.jsonl')
    const data = coverageReport({ selection:[input], run }, () => {})
    const body = renderToStaticMarkup(createElement(Coverage,{data,lang}))
    const html = await standalone(body,'',lang)
    assert.ok(html.includes(t.noScore) && html.includes(t.unknown) && html.includes('2026-01-10'))
    for (const token of [marker, thread, input.path,'先比较布局','/synthetic', 'Bearer ', '/api', 'data-copy=',
      t.synthetic,t.guide,'PTDS','16Vibes-',t.rerun,t.save]) assert.ok(!html.includes(token))
  })
}

test('review summary separates verified bytes, unknown formats and omitted files', ctx => {
  const input = fixture(ctx, 'legacy', lines(ordinary('legacy')))
  const unknown = fixture(ctx, 'legacy', '{"unrecognized":true}\n')
  const data = coverageReport({ selection: [input,unknown,input], run }, () => {})
  assert.equal(data.status, 'coverage')
  assert.equal(data.files[1]!.profile,'unknown')
  for (const lang of ['en','zh-CN'] as const) {
    const t = words(lang)
    const summary = renderToStaticMarkup(createElement(Coverage,{data,lang})).split('<details')[0]!
    assert.ok(summary.includes(t.consistency + ' 2 / 3'))
    assert.ok(summary.includes(t.recognized + ' 1 / 3'))
    assert.ok(summary.includes(t.omitted + ' 1'))
    assert.ok(summary.includes(t.unrecognized + ' 1'))
  }
})

test('scope disables analysis for excessive bytes or count, including a one-byte excess', () => {
  for (const lang of ['en', 'zh-CN'] as const) {
    const render = (sizes: number[]) => {
      const files = sizes.map((bytes,i) => ({ id: String(i), name: i + '.jsonl', bytes,
        standard: true, checked: true, source: i % 2 ? 'claude' as const : 'codex' as const }))
      return renderToStaticMarkup(createElement(Scope, { lang, initial: { files },
        request: async () => assert.fail(), advance: () => assert.fail() }))
    }
    const max = 1024 ** 3
    const disabled = /<button disabled="" class="primary"/
    assert.doesNotMatch(render([max]), disabled)
    assert.doesNotMatch(render([max]), /scope-limit/)
    const t = words(lang)
    const summary = render([Math.round(401.67 * 1024 ** 2)])
    assert.ok(summary.indexOf(t.periodTitle) < summary.indexOf(t.scope))
    assert.ok(summary.includes(t.periodHint) && summary.includes(t.advanced))
    assert.ok(summary.includes('401.67 MiB') && summary.includes('1 GiB'))
    assert.doesNotMatch(summary, disabled)
    const checkLimit = (sizes: number[], ...excess: string[]) => {
      const body = render(sizes)
      assert.match(body, disabled)
      const reason = body.match(/id="scope-limit-reason"[^>]*>(.*?)<\/strong>/)?.[1]
      assert.ok(reason?.includes(t.cannotStart) && excess.every(value => reason.includes(value)))
      assert.match(body, /<button disabled=""[^>]*aria-describedby="scope-limit-reason"/)
      assert.ok(body.includes(t.adjustFiles))
      assert.equal(body.match(/role="alert"/g)?.length, 1)
    }
    checkLimit([max, 1], '1 B')
    checkLimit([max + 272 * 1024 ** 2], '272 MiB')
    assert.doesNotMatch(render(Array(256).fill(1)), disabled)
    checkLimit(Array(257).fill(1), '1 ' + t.file)
    checkLimit([max,...Array(256).fill(1)], '256 B', '1 ' + t.file)
  }
})

test('runtime budget messages explain why a smaller selection is needed without publishing a partial result', t => {
  const selection = [fixture(t, 'legacy', lines(ordinary('legacy')))]
  for (const limit of ['readBytes', 'units'] as const) {
    const data = coverageReport({ selection, run: { ...run, limits: { [limit]: 1 } } }, () => {})
    assert.equal(data.status, 'interrupted')
    for (const lang of ['en','zh-CN'] as const) {
      const text = words(lang)
      const body = renderToStaticMarkup(createElement(Coverage,{data,lang}))
      assert.ok(body.includes(text[`${limit}Limit`]) && body.includes(text.discarded))
      assert.ok(!body.includes('run_limit') && !body.includes(text.coverage))
    }
  }
})
