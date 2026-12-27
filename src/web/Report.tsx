import type { Language } from '../report/copy.js'
import { label } from '../report/copy.js'
import type { demoReport } from '../report/example.js'
import type { CoverageReport } from '../local/coverage.js'
import type { Fraction } from '../scoring/fraction.js'
import { Character, roles } from './Character.js'
import { axesCopy, balanceTips, habits, lines, words } from './words.js'

type Example = ReturnType<typeof demoReport>
type Result = Example['score']['results'][number]
type Pole = keyof typeof habits.en
type L = { lang: Language }
export const copyVersion = '1.0'

export function percent(q: Fraction) {
  let unit = 100n
  // Keep cases close to the open balance interval on the correct side.
  for (;;) {
    const value = (q.n * 100n * unit + q.d / 2n) / q.d
    if (![45n,55n].some(k => value === k * unit && q.n * 100n !== q.d * k)) {
      return value / unit + '.' + String(value % unit).padStart(String(unit).length - 1,'0') + '%'
    }
    unit *= 10n
  }
}

function limits(r: Result, lang: Language) {
  const t = words(lang)
  if (!r.dates.length) return t.no
  if (r.failed.length) return r.failed.map(k => t[k]).join(' · ')
  const outcomes = r.sensitivity?.goal?.outcomes
  return [outcomes?.insufficient && t.unstable, (outcomes?.balanced || outcomes?.opposite) && t.shift].filter(Boolean).join(' ')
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
  const summary = complete ? lines[lang][roles.indexOf(code)] : neighbors.length ? t.caveat :
    balanced.length === 4 ? t.even : directed.length || balanced.length ? t.several : t.insufficient
  const notes = [...new Set(results.map(r => limits(r,lang)).filter(Boolean))]
  return <section className={'reveal ' + (complete ? 'full' : '')}>
    {complete && <div className="portrait"><Character code={code}/></div>}
    <div>
      <div className="eyebrow">{t[kind]} {group && <> · {label(group,lang)} {lang !== 'en' && label(group,'en')}</>}</div>
      <h1>{complete && label(code,lang)} <span>{code}</span></h1>
      {complete && lang !== 'en' && <b>{label(code,'en')}</b>}
      {neighbors.length > 0 && <div className="neighbors">{neighbors.map(c =>
        <div key={c}><Character code={c}/><strong>{c} · {label(c,lang)}</strong></div>)}</div>}
      <h3>{summary}</h3>
      <p>{results.map(r => observation(r,lang)).join(' ')}</p>
      <div className="tags">{directed.map(r => <span key={r.axis}>{r.axis} · {r.left.n && r.right.n
        ? t[r.axis] : habits[lang][r.pole as Pole][0]}</span>)}</div>
      {notes.length > 0 && <p className="notice">{notes.join(' ')}</p>}
      {data.missingReview?.sensitive && <p className="notice">{t.sensitive}</p>}
      <a href="#scales">↓ {t.question}</a>
    </div>
  </section>
}

function Scale({ r, i, lang, gap }: L & { r: Result; i: number; gap: boolean }) {
  const t = words(lang)
  const [q, left, right] = axesCopy[lang][i]!
  const eligible = r.state !== 'INSUFFICIENT'
  const state = r.state === 'LEFT' ? left : r.state === 'RIGHT' ? right : t[r.state]
  return <article className={'axis color' + i}>
    <h3>{q}</h3>
    <div className="split"><b>{r.axis[0]} · {left} {eligible && percent(r.share!)}</b>
      <b>{eligible && percent(r.opposite!)} {right} · {r.axis[1]}</b></div>
    {r.share && <div className={'track' + (eligible ? '' : ' empty')}>
      {eligible && <i style={{ left: percent(r.opposite!) }}/>}</div>}
    <p>{r.share && <strong>{state}　</strong>}{observation(r,lang)}</p>
    <small>{t.independent} {r.independent} · {t.dateCount} {r.dates.length} · {t.evidence} {String(r.weight)}</small>
    <p className="notice">{limits(r,lang)} {gap && t.sensitive}</p>
    <a href={'#' + r.axis}>{t.link} ↓</a>
  </article>
}

function Evidence({ data, r, i, lang }: L & { data: Example; r: Result; i: number }) {
  const t = words(lang)
  const events = data.evidence.filter(e => e.direction.axis === r.axis)
  const goals = r.contributions
  const left = goals.filter(g => !g.right.n).length
  const right = goals.filter(g => !g.left.n).length
  return <article id={r.axis} className={'color' + i}>
    <div className="eyebrow">{t[r.axis]}</div><h3>{axesCopy[lang][i]![3]}</h3>
    <p>{observation(r,lang)}</p>
    <b>{t.events} {events.length} · {t.onlyL} {left} · {t.onlyR} {right} · {t.mixed} {goals.length-left-right}</b>
    {events.length > 0 && <p>{[...r.axis].map(p => <span className="stat" key={p}>{t[p as Pole]} × {events.filter(e => e.direction.pole === p).length}</span>)}</p>}
    <p className="notice">{limits(r,lang)} {data.missingReview?.axis === r.axis && t.gap}</p>
    {events.length > 0 && <details><summary>{t.detail}</summary><p>{t.formula}</p>
      <p>{t.sides} {r.axis[0]} {r.leftSupport} · {r.axis[1]} {r.rightSupport}</p>
      <p>{t.evidence} {r.axis[0]} {String(r.left)} · {r.axis[1]} {String(r.right)}
        {r.state !== 'INSUFFICIENT' && <> · ({String(r.left)} + 1) / ({String(r.weight)} + 2) = {String(r.share)}</>}</p>
      {goals.map(g => <div className="trace" key={g.goal}>
        <strong>G{g.goal} · {String(g.x)} / {String(g.y)} → {String(g.left)} / {String(g.right)}</strong>
        {events.filter(e => e.goals.includes(g.goal)).map(e => <small key={e.choice}>#{e.choice} · {e.day} · {e.direction.pole} · {t[e.grade]} · {e.refs.map(f => 'F' + f.file + '.' + f.row).join(', ')}</small>)}
      </div>)}
    </details>}
  </article>
}

function Guide({ data, lang }: L & { data: Example }) {
  const t = words(lang)
  const directed = data.score.results.filter(r => r.pole !== '?').sort((a,b) =>
    Number(!!(b.left.n && b.right.n)) - Number(!!(a.left.n && a.right.n))).slice(0,3)
  const items = [...directed, ...data.score.results.filter(r => r.state === 'BALANCED')].slice(0,3)
  if (!items.length) return null
  return <section><h2>{t.guide}</h2><div className="grid">
    <article><h3>{t.patterns}</h3>{items.map(r => <p key={r.axis}><a href={'#' + r.axis}>{r.axis}</a>　{observation(r,lang)}</p>)}
      {directed.length > 0 && <h3>{t.friction}</h3>}{directed.slice(0,2).map(r => <p key={r.axis}>{habits[lang][r.pole as Pole][2]}</p>)}</article>
    <article><h3>{t.next}</h3>{items.map(r => <div className="prompt" key={r.axis}>
      <p>{r.state === 'BALANCED' ? balanceTips[lang][r.axis] : habits[lang][r.pole as Pole][3]}</p><button data-copy="" data-success={t.copied} data-failure={t.manual} type="button">{t.copyBtn}</button>
    </div>)}</article>
  </div></section>
}

function Rules({ lang, version }: L & { version: string }) {
  const t = words(lang)
  return <details><summary>{t.privacy}</summary><p>{t.safe}</p><p>{t.gates}</p>
    <p>{t.formula} {t.caution}</p><small>{t.version} {version} · {t.updated} {copyVersion}</small></details>
}

function Reliability({ data, lang }: L & { data: Example }) {
  const t = words(lang)
  const gap = data.missingReview
  return <section><h2>{t.reliable}</h2>
    <article><h3>{t.overview}</h3><p>{t.preset} · {t.activity} {[...new Set(data.evidence.map(e => e.day))].sort().join(' / ')}</p>
      <p>{t.limits}</p><p>{t.gates}</p>
      {data.score.results.map(r => <p key={r.axis}><b>{r.axis}</b>　{t.evidence} {String(r.weight)} · {t.independent} {r.independent} · {t.sides} {r.leftSupport} / {r.rightSupport} · {t.dateCount} {r.dates.length}　{limits(r,lang)}</p>)}
      <h3>{t.sensitivity}</h3>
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
    </article>
  </section>
}

export function SampleReport({ data, lang }: L & { data: Example }) {
  const t = words(lang)
  return <main id="report" className={data.score.group ?? 'PT'}>
    <div className="ribbon">16Vibes　·　{t.synthetic}</div>
    <SampleReveal data={data} lang={lang}/>
    <section id="scales"><h2>{t.question}</h2><p>{t.caution}</p><div className="grid">
      {data.score.results.map((r,i) => <Scale key={r.axis} r={r} i={i} lang={lang} gap={!!data.missingReview?.sensitive && r.axis === 'SA'}/>)}
    </div></section>
    <section><h2>{t.why}</h2><div className="grid">{data.score.results.map((r,i) =>
      <Evidence key={r.axis} r={r} data={data} i={i} lang={lang}/>)}</div></section>
    <Guide data={data} lang={lang}/><Reliability data={data} lang={lang}/>
  </main>
}

export function Coverage({ data, lang }: L & { data: CoverageReport }) {
  const t = words(lang)
  if (data.status === 'interrupted') return <main><section><h2>{t[data.action]}</h2>
    {data.limit && <p className="notice">{t[`${data.limit}Limit`]}</p>}
    <p>{t.attempted} {data.attempted} / {data.selected} · {t.discarded}</p>
  </section></main>
  const omitted = data.files.filter(f => f.status !== 'verified')
  const unknown = data.files.filter(f => f.status === 'verified' && f.profile === 'unknown')
  const changed = omitted.some(f => f.reasons.includes('file_changed'))
  const verification = { matched: t.match, appended: t.appended, failed: t.rejected, not_checked: t.uncheckedFile }
  return <main id="report"><section><div className="eyebrow">16Vibes · {t.noScore}</div>
    <h1>{t.coverage}</h1><p>{t.experiment}</p>
    {(omitted.length > 0 || unknown.length > 0) && <p className="notice">
      {t.omitted} {omitted.length} · {t.unrecognized} {unknown.length} {changed && t.changedFile}
    </p>}
    {data.status === 'coverage' ? <>
      <p>{data.window.from === 'all' ? t.all : data.window.from} — {data.window.through} · {data.window.zone}</p>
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
      <p>{data.candidates ? t.coverageNote : t.noneFound}</p>
      <p className="notice">{t.damaged} {data.rows.invalid} · {t.unsupported} {data.rows.unsupported} · {t.excluded} {data.rows.excluded} · {t.duplicate} {data.rows.duplicate}</p>
      <p>{t.provisional} {t.unknown}</p>
      <details><summary>{t.days}</summary><p>{t.asOf} {data.window.asOf}</p>{data.observations.map(o =>
        <p key={o.file}>F{o.file} · {t.candidates} {o.candidates} · {t.unknownAuthor} {o.unknownAuthor} · {t.unresolvedDay} {o.unresolvedDay} · {t.writeFallback} {o.writeFallback} · {t.answers} {o.unresolvedAnswerFragments}<br/>{o.days.join(', ')}</p>)}</details>
      <Rules lang={lang} version={data.version}/>
    </> : <p>{t.noFiles}</p>}
    <details><summary>{t.issues}</summary><p>{t.reasonsOverlap}</p>{data.files.map(f =>
      <p key={f.file}>F{f.file} · {f.source} · {f.profile === 'unknown' ? t.unknownFormat : f.profile} · {t[f.status]} · {verification[f.verification]} · {f.reasons.join(', ')} {Object.entries(f.issues).map(([k,v]) => k + ' × ' + v).join(', ')}</p>)}</details>
  </section></main>
}
