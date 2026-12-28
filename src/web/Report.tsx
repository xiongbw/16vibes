import type { Language } from '../report/copy.js'
import { label, startSummary } from '../report/copy.js'
import type { demoReport } from '../report/example.js'
import type { CoverageReport } from '../local/coverage.js'
import type { Fraction } from '../scoring/fraction.js'
import { Character } from './Character.js'
import { axesCopy, balanceTips, habits, headlines, issueSummary, words } from './words.js'

type Example = ReturnType<typeof demoReport>
type Result = Example['score']['results'][number]
type Pole = keyof typeof habits.en
type L = { lang: Language }
export const copyVersion = '1.3'

export function percent(q: Fraction, compact = false) {
  // Round complementary shares symmetrically, including exact half ties.
  let unit = compact ? 1n : 100n
  for (;;) {
    const scaled = q.n * 100n * unit
    const half = q.n * 2n > q.d ? (q.d - 1n) / 2n : q.d / 2n
    const value = (scaled + half) / q.d
    if (![0n,45n,50n,55n,100n].some(k => value === k * unit && q.n * 100n !== q.d * k)) {
      if (unit === 1n) return value + '%'
      return value / unit + '.' + String(value % unit).padStart(String(unit).length - 1,'0') + '%'
    }
    unit *= 10n
  }
}

function limits(r: Result, lang: Language) {
  const t = words(lang)
  if (!r.dates.length) return t.no
  if (r.failed.length) return r.failed.map(k => t[k]).join(' · ')
  return ''
}

function observation(r: Result, lang: Language) {
  if (r.state === 'INSUFFICIENT') return ''
  return [...r.axis].filter((_, i) => i ? r.right.n : r.left.n)
    .map(p => habits[lang][p as Pole][1]).join(' ')
}

function SampleReveal({ data, lang }: L & { data: Example }) {
  const t = words(lang)
  const { code, group, kind, results, neighbors } = data.score
  const complete = kind === 'complete'
  const directed = results.filter(r => r.pole !== '?')
  const balanced = results.filter(r => r.state === 'BALANCED')
  const summary = complete ? headlines[code]![lang === 'en' ? 0 : 1] : neighbors.length ? t.caveat :
    balanced.length === 4 ? t.even : directed.length || balanced.length ? t.several : t.insufficient
  const limited = directed.some(r => r.sensitivity?.goal?.outcomes.insufficient)
  const mixed = directed.find(r => r.left.n && r.right.n)
  const exception = mixed && (mixed.pole === mixed.axis[0] ? mixed.axis[1] : mixed.axis[0]) as Pole
  return <section className={'reveal ' + (complete ? 'full' : '')}>
    {complete && <div className="portrait"><Character code={code}/></div>}
    <div>
      <div className="eyebrow">{t[kind]} {group && <> · {label(group,lang)} {lang !== 'en' && label(group,'en')}</>}</div>
      <h1>{complete && label(code,lang)} <span>{code}</span></h1>
      {complete && lang !== 'en' && <b>{label(code,'en')}</b>}
      {neighbors.length > 0 && <div className="neighbors">{neighbors.map(c =>
        <div key={c}><Character code={c}/><strong>{c} · {label(c,lang)}</strong></div>)}</div>}
      <h3 className="headline">{summary}</h3>
      {exception && complete && <p>{t.varied}{habits[lang][exception][1]}</p>}
      {!!directed.length && <div className="tags">{directed.map(r =>
        <span key={r.axis}>{habits[lang][r.pole as Pole][0]}</span>)}</div>}
      {data.missingReview?.sensitive ? <p className="notice">{t.reviewGap}</p>
        : limited && <small>{t.limited}</small>}
      <a href="#scales">↓ {t.question}</a>
    </div>
  </section>
}

function Scale({ data, r, i, lang }: L & { data: Example; r: Result; i: number }) {
  const t = words(lang)
  const [q, left, right] = axesCopy[lang][i]!
  const eligible = r.state !== 'INSUFFICIENT'
  const state = r.state === 'LEFT' ? left : r.state === 'RIGHT' ? right : t[r.state]
  const outcomes = r.sensitivity?.goal?.outcomes
  const shifts = !!(outcomes?.balanced || outcomes?.opposite)
  const gap = data.missingReview?.sensitive && data.missingReview.axis === r.axis
  const finalWouldBalance = gap && data.missingReview?.scenarios.some(s =>
    s.side === 'RIGHT' && s.direction === 'BALANCED')
  return <article id={r.axis} className={'axis color' + i}>
    <h3>{q}</h3>
    <div className="split"><b>{r.axis[0]} · {left} {eligible && percent(r.share!, true)}</b>
      <b>{eligible && percent(r.opposite!, true)} {right} · {r.axis[1]}</b></div>
    {r.share && <div className={'track' + (eligible ? '' : ' empty')}>
      {eligible && <i style={{ left: percent(r.opposite!) }}/>}</div>}
    <p>{r.share && <strong>{state}　</strong>}{eligible ? observation(r,lang) : !r.share && t.no}</p>
    {(gap || shifts) && <p className="notice">{finalWouldBalance ? t.reviewCaution : gap ? t.reviewGap : t.shift}</p>}
    <Evidence data={data} r={r} lang={lang}/>
  </article>
}

function Evidence({ data, r, lang }: L & { data: Example; r: Result }) {
  const t = words(lang)
  const events = data.evidence.filter(e => e.direction.axis === r.axis)
  const goals = r.contributions
  const left = goals.filter(g => !g.right.n).length
  const right = goals.filter(g => !g.left.n).length
  if (!events.length) return null
  return <details className="evidence"><summary>{t.link}</summary>
    <p>{[...r.axis].map(p => <span className="stat" key={p}>{t[p as Pole]} × {events.filter(e => e.direction.pole === p).length}</span>)}</p>
    <small>{t.events} {events.length} · {t.onlyL} {left} · {t.onlyR} {right} · {t.mixed} {goals.length-left-right}</small>
    {r.failed.length > 0 && <small>{limits(r,lang)}</small>}
  </details>
}

function Calculations({ data, lang }: L & { data: Example }) {
  const t = words(lang)
  if (!data.evidence.length) return null
  return <details className="calculations"><summary>{t.calculations}</summary><p>{t.formula}</p>
    {data.score.results.map(r => {
      const events = data.evidence.filter(e => e.direction.axis === r.axis)
      if (!events.length) return null
      const goals = r.contributions
      return <div key={r.axis}><h3>{r.axis} · {t[r.axis]}</h3>
        <p>{t.sides} {r.axis[0]} {r.leftSupport} · {r.axis[1]} {r.rightSupport}</p>
        <p>{t.evidence} {r.axis[0]} {String(r.left)} · {r.axis[1]} {String(r.right)}
          {r.state !== 'INSUFFICIENT' && <> · ({String(r.left)} + 1) / ({String(r.weight)} + 2) = {String(r.share)}</>}</p>
        {goals.map(g => <div className="trace" key={g.goal}>
          <strong>G{g.goal} · {String(g.x)} / {String(g.y)} → {String(g.left)} / {String(g.right)}</strong>
          {events.filter(e => e.goals.includes(g.goal)).map(e => <small key={e.choice}>#{e.choice} · {e.day} · {e.direction.pole} · {t[e.grade]} · {e.refs.map(f => 'F' + f.file + '.' + f.row).join(', ')}</small>)}
        </div>)}
      </div>
    })}
  </details>
}

function Guide({ data, lang }: L & { data: Example }) {
  const t = words(lang)
  const items = data.score.results.map((r,i) => ({ r, i }))
    .filter(({r}) => r.state !== 'INSUFFICIENT')
    .sort(({r:a},{r:b}) => Number(!!(b.left.n && b.right.n)) - Number(!!(a.left.n && a.right.n)))
    .slice(0,2)
  if (!items.length) return null
  return <section><h2>{t.guide}</h2><div className="grid">
    {items.map(({r,i}) => <article key={r.axis}>
      <h3>{axesCopy[lang][i]![3]}</h3>
      {r.pole !== '?' && <p>{habits[lang][r.pole as Pole][2]}</p>}
      <div className="prompt">
        <p>{r.left.n && r.right.n ? balanceTips[lang][r.axis] : habits[lang][r.pole as Pole][3]}</p>
        <button data-copy="" data-success={t.copied} data-failure={t.manual} type="button">{t.copyBtn}</button>
      </div>
    </article>)}
  </div></section>
}

function Rules({ lang, version }: L & { version: string }) {
  const t = words(lang)
  return <details><summary>{t.privacy}</summary><p>{t.safe}</p><p>{t.gates}</p>
    <p>{t.formula} {t.caution}</p><small>{t.version} {version} · {t.updated} {copyVersion}</small></details>
}

function Methods({ data, lang }: L & { data: Example }) {
  const t = words(lang)
  const gap = data.missingReview
  return <details className="methods"><summary>{t.methods}</summary>
    <article><h3>{t.overview}</h3><p>{t.preset} · {t.activity} {[...new Set(data.evidence.map(e => e.day))].sort().join(' / ')}</p>
      <p>{t.limits}</p><p>{t.gates}</p>
      {data.score.results.map(r => <p key={r.axis}><b>{r.axis}</b>　{t.evidence} {String(r.weight)} · {t.independent} {r.independent} · {t.sides} {r.leftSupport} / {r.rightSupport} · {t.dateCount} {r.dates.length}　{limits(r,lang)}</p>)}
      <h3>{t.sensitivity}</h3>
      {data.score.results.some(r => r.sensitivity?.goal?.outcomes.insufficient) && <p>{t.unstable}</p>}
      {data.score.results.map(r => <div className="audit" key={r.axis}>
        <b>{t[r.axis]}</b>{!r.sensitivity ? <p>{t.noTest}</p> : (['goal','session'] as const).map(key => {
          const v = r.sensitivity![key]
          if (!v) return <p key={key}>{t[key]} · {t.unavailable}</p>
          const o = v.outcomes
          return <div key={key}><p>{t[key]} × {v.total}　{t.same} {o.same} · {t.balanced} {o.balanced} · {t.opposite} {o.opposite} · {t.INSUFFICIENT} {o.insufficient}</p>
            <details><summary>{t.detail}</summary>{t.raw} {v.retained}/{v.total} · {t.lostGate} {v.lostEligibility}/{v.total}</details></div>
        })}
        {r.broad && <p>{t.broad} · D {r.broad.detailed} / B {r.broad.brief} → {r.broad.comparison.state === 'LEFT' ? 'D' : r.broad.comparison.state === 'RIGHT' ? 'B' : t[r.broad.comparison.state]}</p>}
      </div>)}
      {gap && <div className="notice"><p>{t.gap} · G{gap.goal}</p>{gap.scenarios.map(s =>
        <p key={s.side}>+1 {s.side === 'LEFT' ? 'S' : 'A'} → {s.direction === 'BALANCED' ? t.BALANCED : s.direction === 'LEFT' ? 'S' : 'A'} · S {percent(s.share!)} ({String(s.share)})</p>)}
        {gap.sensitive && t.sensitive}</div>}
      <Rules lang={lang} version={data.version}/>
      <Calculations data={data} lang={lang}/>
    </article>
  </details>
}

export function SampleReport({ data, lang }: L & { data: Example }) {
  const t = words(lang)
  return <main id="report" className={data.score.group ?? 'PT'}>
    <div className="ribbon">16Vibes　·　{t.synthetic}</div>
    <SampleReveal data={data} lang={lang}/>
    <section id="scales"><h2>{t.question}</h2><p>{t.caution}</p><div className="grid">
      {data.score.results.map((r,i) => <Scale key={r.axis} r={r} i={i} lang={lang} data={data}/>)}
    </div></section>
    <Guide data={data} lang={lang}/><Methods data={data} lang={lang}/>
  </main>
}

export function Coverage({ data, lang, edit }: L & { data: CoverageReport; edit?: (focusDates?: boolean) => void }) {
  const t = words(lang)
  const adjust = edit && <div className="actions"><button onClick={() => edit()}>{t.adjust}</button></div>
  if (data.status === 'interrupted') return <main><section><h2>{t[data.action]}</h2>
    {data.limit && <p className="notice">{t[`${data.limit}Limit`]}</p>}
    <p>{t.attempted} {data.attempted} / {data.selected} · {t.discarded}</p>
    {adjust}
  </section></main>
  const omitted = data.files.filter(f => f.status !== 'verified')
  const unknown = data.files.filter(f => f.status === 'verified' && f.profile === 'unknown')
  const changed = omitted.some(f => f.reasons.includes('file_changed'))
  const verification = { matched: t.match, appended: t.appended, failed: t.rejected, not_checked: t.uncheckedFile }
  const checked = data.status === 'coverage' ? data : null
  // A date hint is conclusive only if every row was excluded for this reason.
  const outside = checked && !omitted.length && !unknown.length && checked.rows.excluded > 0 &&
    checked.issues.outside_window === Object.values(checked.rows).reduce((sum,n) => sum + n,0)
  const offerDates = outside && checked.window.from !== 'all'
  const versionGap = !!checked?.issues.unresolved_version
  const rowIssues = checked && issueSummary(lang,checked.issues,false)
  const title = !checked ? t.noFiles : versionGap && !checked.candidates ? t.versionTitle : outside ? t.outside : checked.candidates ? t.recordsFound : t.noInput
  const hint = !checked ? t.checkFiles : outside ? (offerDates ? t.changeDates : t.cutoff) : checked.candidates
    ? t.detected.replace('{n}',String(checked.candidates)) : versionGap ? t.versionGap : t.reviewDetails
  return <main id="diagnostics"><section><div className="eyebrow">{t.developer} · {t.noScore}</div>
    <h2>{title}</h2><p>{hint}</p>
    {checked && <small>{checked.window.from === 'all' ? t.all : checked.window.from} — {checked.window.through} · {checked.window.zone}</small>}
    {(omitted.length > 0 || unknown.length > 0) && <p className="notice">
      {t.omitted} {omitted.length} · {t.unrecognized} {unknown.length} {changed && t.changedFile}
    </p>}
    {versionGap && !!checked?.candidates && <p className="notice">{t.versionGap}</p>}
    {checked?.issues.version_unchecked && <p>{t.versionSelection}</p>}
    {offerDates && edit ? <div className="actions">
      <button className="primary" onClick={() => edit(true)}>{t.adjustDates}</button>
      <button onClick={() => edit()}>{t.adjustFiles}</button>
    </div> : adjust}
    <details><summary>{t.technical}</summary>
    {data.status === 'coverage' && <>
      <div className="grid">{(['claude','codex'] as const).map(source => {
        const files = data.files.filter(f => f.source === source)
        const verified = files.filter(f => f.status === 'verified')
        const recognized = verified.filter(f => f.profile !== 'unknown')
        return files.length ? <article key={source}><h3>{source === 'claude' ? 'Claude Code' : 'Codex'}</h3>
          <b>{t.consistency} {verified.length} / {files.length}</b>
          <p>{t.recognized} {recognized.length} / {files.length}</p><small>{t.unavailableEvidence}</small>
        </article> : null
      })}</div>
      <h3>{t.candidates} {data.candidates} · {t.days} {data.days.length}</h3>
      <p>{t.coverageNote}</p>
      <p>{t.context} {data.rows.context} · {t.excluded} {data.rows.excluded} · {t.duplicate} {data.rows.duplicate} · {t.unsupported} {data.rows.unsupported} · {t.unprocessed} {data.rows.invalid}</p>
      {versionGap && <p className="notice"><b>{t.affectedFiles}</b><br/>{issueSummary(lang,data.issues,true)}</p>}
      {rowIssues && <p><b>{t.rowIssues}</b><br/>{rowIssues}</p>}
      <p>{t.provisional} {t.unknown}</p>
      <details><summary>{t.days}</summary><p>{t.asOf} {data.window.asOf}</p>{data.observations.map(o => {
        const summary = startSummary(o.starts, lang)
        return <p key={o.file}>F{o.file} · {t.candidates} {o.candidates} · {t.unknownAuthor} {o.unknownAuthor} · {t.unresolvedDay} {o.unresolvedDay} · {t.writeFallback} {o.writeFallback} · {t.answers} {o.unresolvedAnswerFragments}<br/>{o.days.join(', ')}
          {summary && <><br/>{summary}</>}
        </p>
      })}</details>
      <Rules lang={lang} version={data.version}/>
    </>}
    <details><summary>{t.issues}</summary><p>{t.reasonsOverlap}</p>{data.files.map(f =>
      <p key={f.file}>F{f.file} · {f.source} · {f.profile === 'unknown' ? t.unknownFormat : f.profile} · {t[f.status]} · {verification[f.verification]} · {f.reasons.join(', ')} {Object.entries(f.issues).map(([k,v]) => k + ' × ' + v).join(', ')}</p>)}</details>
    </details>
  </section></main>
}
