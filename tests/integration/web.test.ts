import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { samples } from '../../src/analysis/demo.js'
import { demoReport } from '../../src/report/example.js'
import { coverageReport } from '../../src/local/coverage.js'
import { roles } from '../../src/web/Character.js'
import { SampleReport, Coverage, percent } from '../../src/web/Report.js'
import { Scope } from '../../src/web/Scope.js'
import { CheckProgress } from '../../src/web/CheckProgress.js'
import { standalone } from '../../src/web/export.js'
import { headlines, words } from '../../src/web/words.js'
import { Fraction } from '../../src/scoring/fraction.js'
import { fixture, lines, marker, ordinary, run, thread } from '../fixtures/sessions.js'

test('eligible percentages never round across the balance boundaries', () => {
  assert.equal(percent(new Fraction(11,20)), '55.00%')
  assert.equal(percent(new Fraction(549999,1000000)), '54.9999%')
  assert.equal(percent(new Fraction(450001,1000000)), '45.0001%')
  assert.equal(percent(new Fraction(5,9)), '55.56%')
  assert.equal(percent(new Fraction(5,6), true), '83%')
  assert.equal(percent(new Fraction(1,8), true), '13%')
  assert.equal(percent(new Fraction(7,8), true), '87%')
  assert.equal(percent(new Fraction(549,1000), true), '54.9%')
  assert.equal(percent(new Fraction(451,1000), true), '45.1%')
})

test('synthetic inputs resolve deterministically across all roles and mixed evidence', () => {
  assert.equal(samples.length, 21)
  assert.deepEqual(new Set(Object.keys(headlines)), new Set(roles))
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
  test('local progress shows the brand and only supplied file counts in ' + lang, () => {
    for (const progress of [{stage:'checking',file:1,total:12}, {stage:'verifying',file:7,total:12},
      {stage:'resolving'}, {stage:'evaluating'}, {stage:'reporting'}] as const) {
      const body = renderToStaticMarkup(createElement(CheckProgress, {progress,lang,cancel:() => {}}))
      assert.match(body, /class="brand-mark" aria-hidden="true"/)
      assert.doesNotMatch(body, /data-role|character|%/)
      assert.ok(body.includes('role="status">' + t[progress.stage]))
      assert.ok(body.includes('<button>' + t.cancel + '</button>'))
      if ('file' in progress) assert.ok(body.includes(progress.file + ' / ' + progress.total))
      else assert.ok(body.includes('role="status">' + t[progress.stage] + '</h2>'))
    }
  })
  test('shared report and standalone file cover all synthetic inputs in ' + lang, async () => {
    for (const name of samples) {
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
      assert.ok(body.includes(t.methods) && body.includes(t.formula))
      const [reading, reliability] = body.split(t.methods)
      assert.match(body, /<details class="methods"><summary>/)
      assert.doesNotMatch(body, /<details open|这份报告有多可靠|How reliable is this report/)
      assert.doesNotMatch(reading!, /class="trace"|class="calculations"|class="audit"/)
      const visible = reading!.replace(/<details class="evidence">.*?<\/details>/gs, '')
      const guide = visible.split('<h2>' + t.guide + '</h2>')[1] ?? ''
      assert.equal(guide.match(/<h3>[^<]+<\/h3>/g)?.length ?? 0, visible.match(/data-copy/g)?.length ?? 0)
      assert.doesNotMatch(guide, /<a\b/)
      for (const key of [t.independent, t.dateCount, t.evidence, t.unstable]) assert.ok(!visible.includes(key))
      for (const r of data.score.results) {
        const card = reading!.split('id="' + r.axis + '"')[1]!.split('</article>')[0]!
        assert.equal(card.includes('<details class="evidence"><summary>' + t.link), r.contributions.length > 0)
      }
      assert.equal(reliability!.split(t.calculations).length, 2)
      assert.match(reliability!, /<details class="calculations"><summary>/)
      assert.equal(reliability!.match(/class="trace"/g)?.length,
        data.score.results.reduce((n,r) => n + r.contributions.length, 0))
      const reveal = body.split('id="scales"')[0]!
      assert.doesNotMatch(reveal, /\d+\.\d+%/)
      const positions = body.match(/style="left:/g) ?? []
      assert.equal(positions.length, name === 'sparse' ? 0 : name === 'gap' ? 1 : 4)
      if (data.score.kind === 'complete') {
        const text = headlines[data.score.code]![lang === 'en' ? 0 : 1]
        assert.ok(text && reveal.includes(text))
        assert.ok(reveal.includes('data-role="' + data.score.code.toLowerCase() + '"'))
      }
      if (name === 'complete') {
        assert.ok(body.includes('PTDS') && body.includes(t.unstable))
        assert.match(visible, /83%/)
        assert.equal(visible.split(t.limited).length, 2)
        assert.equal(visible.match(/data-copy/g)?.length, 2)
      } else if (name === 'mixed') {
        assert.ok(visible.includes(t.varied))
      } else if (name === 'partial') {
        assert.match(body, /data-role="ptds"/)
        assert.match(body, /data-role="vtds"/)
      } else if (name === 'balanced') {
        assert.ok(body.includes(t.even) && body.includes(t.guide))
        assert.match(visible,/50%/)
      } else if (name === 'sparse') {
        assert.ok(!body.includes(t.guide) && body.includes(t.INSUFFICIENT))
        assert.doesNotMatch(body,/75.00%|data-copy|data-role/)
      } else if (name === 'gap') {
        assert.ok(body.includes(t.gap) && body.includes(t.sensitive))
        assert.match(body,/60.00% \(3\/5\)/)
        assert.match(body,/50.00% \(1\/2\)/)
        assert.ok(reveal.includes(t.reviewGap) && visible.includes(t.reviewCaution))
        assert.match(visible,/56%/)
      }
    }
  })
  test('developer diagnostics exclude transcript, identity, paths, controls and credentials in ' + lang, ctx => {
    const input = fixture(ctx,'legacy',lines(ordinary('legacy')),marker + '.jsonl')
    const data = coverageReport({ selection:[input], run }, () => {})
    const body = renderToStaticMarkup(createElement(Coverage,{data,lang}))
    const html = body
    assert.ok(html.includes(t.noScore) && html.includes(t.unknown) && html.includes('2026-01-10'))
    for (const token of [marker, thread, input.path,'先比较布局','/synthetic', 'Bearer ', '/api', 'data-copy=',
      t.synthetic,t.guide,'PTDS','16Vibes-',t.save]) assert.ok(!html.includes(token))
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
    const body = renderToStaticMarkup(createElement(Coverage,{data,lang}))
    const summary = body.split('<details')[0]!
    assert.ok(!summary.includes(t.consistency) && !summary.includes(t.candidates))
    assert.ok(body.includes(t.consistency + ' 2 / 3'))
    assert.ok(body.includes(t.recognized + ' 1 / 3'))
    assert.ok(summary.includes(t.omitted + ' 1'))
    assert.ok(summary.includes(t.unrecognized + ' 1'))
  }
})

test('file groups start collapsed with independent checkboxes and disclosure buttons', () => {
  for (const lang of ['en','zh-CN'] as const) {
    const t = words(lang)
    const render = (count: number) => {
      const files = Array.from({length:count}, (_,i) => ({ id:String(i), name:i+'.jsonl',
        source:'codex' as const, standard:true, checked:i === 0, bytes:100 }))
      return renderToStaticMarkup(createElement(Scope, { lang, initial:{ files },
        request:async () => assert.fail(), advance:() => assert.fail() }))
    }
    for (const count of [1,8,9,151]) {
      const body = render(count)
      assert.ok(body.includes('>' + t.run + '</button>'))
      assert.equal(body.match(/<select\b/g)?.length, 1)
      assert.equal(body.match(/type="checkbox"/g)?.length, 1)
      assert.match(body, /class="group-head"><input [^>]*aria-label="[^"]+"[^>]*\/><button aria-expanded="false"/)
      assert.ok(body.includes('(1/' + count + ')'))
      assert.doesNotMatch(body, /class="list"|datalist|list="zones"/)
      const primary = body.split('<details')[0]!
      assert.ok(primary.includes(t.consent) && !primary.includes(t.metadata))
      assert.ok(body.includes('<details class="read-details"><summary>' + t.readDetails + '</summary><p>' + t.metadata + ' ' + t.safe + ' ' + t.scopeNote))
    }
  }
})

test('source cards stay visible and group manual selection under the corresponding tool', () => {
  for (const lang of ['en','zh-CN'] as const) {
    const t = words(lang)
    for (const sources of [[], ['codex'], ['codex','claude']] as const) {
      const files = sources.map(source => ({ id:source, name:'test.jsonl', bytes:1, source, standard:true, checked:false }))
      const body = renderToStaticMarkup(createElement(Scope,{ lang, initial:{ files },
        request:async () => assert.fail(), advance:() => assert.fail() }))
      assert.equal(body.match(/aria-pressed=/g)?.length,2)
      assert.equal(body.match(/aria-pressed="true"/g)?.length ?? 0,files.length)
      assert.equal(body.match(/class="source-files"/g)?.length ?? 0,files.length)
      assert.ok(body.includes('01 · ' + t.diagnostics))
      assert.ok(body.includes('<h2 id="sources-title">' + t.source + '</h2>'))
      assert.doesNotMatch(body, /可多选|Select one or both/)
      assert.ok(!body.includes(t.recursive))
      if (files.length === 1) assert.ok(body.includes(lang === 'en' ? '1 file, 0 selected' : '共 1 个文件，已选 0 个'))
      if (files.length === 2) assert.ok(body.includes(lang === 'en' ? '2 files, 0 selected' : '共 2 个文件，已选 0 个'))
      for (const source of sources) {
        const name = source === 'codex' ? 'Codex' : 'Claude Code'
        const block = body.split('aria-labelledby="' + source + '"')[1]!.split('class="source-files"')[0]!
        assert.ok(block.includes(t.addLocal + ' · ' + name))
        assert.ok(block.includes('aria-label="' + name + ' · ' + t.standard + '"'))
        assert.ok(block.includes('>' + t.standard + ' (0/1)'))
      }
    }
  }
})

test('custom checks require two dates and all dates has no extra date label', () => {
  for (const lang of ['en','zh-CN'] as const) {
    const t = words(lang)
    const render = (period:'custom'|'all', from = '', through = '') =>
      renderToStaticMarkup(createElement(Scope, { lang, initial:{
        files:[{id:'1', name:'test.jsonl', bytes:2, source:'codex', standard:true, checked:true}],
        dates:{period, from, through, zone:'UTC'} }, request:async () => assert.fail(), advance:() => assert.fail() }))
    assert.doesNotMatch(render('all'), / — |class="calendar"/)
    assert.ok(render('custom').includes(t.pickStart))
    const pending = render('custom','2022-01-01')
    assert.ok(pending.includes(t.pickEnd) && pending.includes('aria-label="2022-01-31"'))
    assert.match(pending, /<button disabled="" class="primary"/)
    const done = render('custom','2022-01-01','2022-01-01')
    assert.ok(done.includes('2022-01-01 — 2022-01-01'))
    assert.doesNotMatch(done, /class="calendar"|<button disabled="" class="primary"/)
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
    assert.ok(summary.includes('02 · ' + t.scope) && summary.includes('03 · ' + t.periodTitle))
    assert.ok(summary.indexOf(t.scope) < summary.indexOf('type="checkbox"'))
    assert.ok(summary.lastIndexOf('type="checkbox"') < summary.indexOf(t.periodTitle))
    assert.match(summary, /<option value="90" selected=""/)
    assert.ok(summary.indexOf(t.periodTitle) < summary.indexOf(t.consent))
    assert.doesNotMatch(summary, /period-hint|Codex ×/)
    assert.doesNotMatch(render([1,2]), /(?:Claude Code|Codex) ×/)
    assert.ok(summary.includes(lang === 'zh-CN' ? '我们承诺不会上传或修改原文件' : 'We promise never to upload or modify your files'))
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
      assert.ok(!body.includes('run_limit') && !body.includes(text.technical))
    }
  }
})

test('only a fully date-excluded check suggests widening the window', ctx => {
  const input = fixture(ctx, 'legacy', lines(ordinary('legacy')))
  const data = coverageReport({ selection:[input], run:{ ...run, from:'2026-01-11' } }, () => {})
  assert.equal(data.status,'coverage')
  for (const lang of ['en','zh-CN'] as const) {
    const t = words(lang)
    const render = (value: typeof data) => renderToStaticMarkup(createElement(Coverage,{data:value,lang,edit:() => assert.fail()}))
    const body = render(data)
    assert.ok(body.includes(t.outside) && body.includes(t.changeDates))
    assert.ok(body.includes(t.adjustDates) && body.includes(t.adjustFiles))
    const future = coverageReport({ selection:[input], run:{ ...run, from:'all', asOf:Date.parse('2026-01-01T00:00:00Z') } }, () => {})
    assert.equal(future.status,'coverage')
    const all = render(future)
    assert.ok(all.includes(t.cutoff) && !all.includes(t.changeDates) && !all.includes(t.adjustDates))
    const unknown = render({ ...data, files:data.files.map(f => ({...f,profile:'unknown'})) })
    assert.ok(!unknown.includes(t.adjustDates) && unknown.includes(t.adjust))
    assert.ok(body.includes('<details><summary>' + t.technical))
    assert.ok(!body.includes(t.save) && !body.includes('<details open'))
    const mixed = render({ ...data, rows:{ ...data.rows, invalid:1 } })
    assert.ok(!mixed.includes(t.outside) && !mixed.includes(t.adjustDates) && mixed.includes(t.reviewDetails))
  }
})

test('diagnostic totals separate parse failures, structure, budgets and excluded records', t => {
  const rows = ordinary('claude-project')
  const selection = [fixture(t,'claude-project',lines([...rows,'{}','{','{"k":0,"k":0}',
    {type:'tag',tag:marker},{type:'future'}, {text:'x'.repeat(2000)},'{']))]
  const data = coverageReport({selection,run:{...run,limits:{lineBytes:1024}}},()=>{})
  assert.equal(data.status,'coverage')
  assert.equal(data.rows.invalid,5)
  for (const lang of ['en','zh-CN'] as const) {
    const html = renderToStaticMarkup(createElement(Coverage,{data,lang}))
    assert.doesNotMatch(html,/损坏行|Damaged/)
    for (const label of lang === 'en'
      ? ['JSON syntax','Unparsed last line','Duplicate keys','Incompatible fields','Line size limit','Metadata']
      : ['JSON 语法错误','末行未解析','键名重复','字段结构不兼容','单行超限','元数据']) {
      assert.ok(html.includes(label + ' 1'),label)
    }
    assert.ok(!html.includes(marker))
  }
})
