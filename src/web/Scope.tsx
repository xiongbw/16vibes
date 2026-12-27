import { useRef, useState } from 'react'
import type { Source } from '../contracts/index.js'
import type { Language } from '../report/copy.js'
import type { Candidate } from '../local/discovery.js'
import type { Action, Reply } from '../local/session.js'
import { periods, resolveDates, type Dates } from '../local/scope.js'
import { coverageLimits, maxSelectionBytes } from '../reader/limits.js'
import { words } from './words.js'

type Props = { lang: Language; initial: Reply; request: (a: Action) => Promise<Reply>; advance: (r: Reply) => void }
type Find = Extract<Action, { action: 'find' }>
const tool = (s: Source) => s === 'claude' ? 'Claude Code' : 'Codex'
const zones = Intl.supportedValuesOf?.('timeZone') ?? []
function span(d: Dates) {
  try { return resolveDates(d, Date.now()) } catch { return null }
}

export function Scope({ lang, initial, request, advance }: Props) {
  const t = words(lang)
  const [files,setFiles] = useState<Candidate[]>(initial.files ?? [])
  const [source, select] = useState<Source>()
  const [recursive, include] = useState(false)
  const [finding, wait] = useState(false)
  const [fallback, offer] = useState<Find>()
  const [warning, notify] = useState<keyof typeof t>()
  const [skipped, count] = useState(0)
  const [dates, update] = useState<Dates>(initial.dates ?? { period: '90', zone: Intl.DateTimeFormat().resolvedOptions().timeZone, from: '', through: '' })
  const [largest, sortBySize] = useState(false)
  const [starting, lock] = useState(false)
  const limitAlert = useRef<HTMLDivElement>(null)
  const advanced = useRef<HTMLDetailsElement>(null)
  const range = span(dates)
  const checked = files.filter(f => f.checked)
  const bytes = checked.reduce((a,f) => a + f.bytes,0)
  const extraBytes = bytes - maxSelectionBytes
  const extraFiles = checked.length - coverageLimits.files
  const overLimit = extraFiles > 0 || extraBytes > 0
  const blocked = !checked.length || overLimit || !range
  const numbers = new Intl.NumberFormat(lang, { maximumFractionDigits: 2 })
  function size(n: number) {
    if (n === 1024 ** 3) return '1 GiB'
    if (n < 1024) return n + ' B'
    if (n < 1024 ** 2) return numbers.format(n / 1024) + ' KiB'
    const rounded = numbers.format(n / 1024 ** 2)
    // Do not round a nearby selection onto the exact limit.
    if (n !== maxSelectionBytes && rounded === numbers.format(maxSelectionBytes / 1024 ** 2)) {
      return numbers.format(n) + ' B'
    }
    return rounded + ' MiB'
  }
  const excess = [
    extraBytes > 0 && t.oversize + ' ' + size(extraBytes),
    extraFiles > 0 && t.tooMany + ' ' + extraFiles + ' ' + (extraFiles === 1 ? t.file : t.filesMax)
  ].filter(Boolean).join(' · ')
  function toggle(rows: Candidate[], checked: boolean) {
    const selected = new Set(rows)
    setFiles(files.map(f => selected.has(f) ? { ...f, checked } : f))
  }
  async function find(kind: Find['kind'], terminal = false) {
    if (!source) return
    const a: Find = { action: 'find', source, kind, recursive: kind === 'folder' && recursive, terminal }
    wait(true); notify(undefined); offer(undefined); count(0)
    const reply = await request(a)
    wait(false)
    if (reply.error === 'unavailable') { offer(a); notify('unavailablePicker') }
    else if (reply.error && reply.error !== 'cancelled') notify(reply.error)
    if (reply.files) {
      count(reply.skipped ?? 0)
      const previous = new Map(files.map(f => [f.id,f]))
      if (reply.files.length === files.length && !reply.selected?.length) notify('empty')
      setFiles(reply.files.map(f => reply.selected?.includes(f.id) ? f : previous.get(f.id) ?? f))
    }
  }
  async function run() {
    if (blocked || !range || starting) return
    lock(true)
    const review = await request({ action: 'review', ids: checked.map(f => f.id), dates: { ...dates, from: range.from, through: range.through } })
    const reply = review.grant ? await request({ action: 'start', grant: review.grant }) : review
    lock(false)
    if (reply.progress) advance(reply)
    else notify(reply.error === 'oversize' ? 'reduce' : reply.error === 'changed' ? 'changed' : 'invalid')
  }
  return <main className="scope"><section><div className="eyebrow">01 · JSONL</div>
    <h2>{t.source}</h2><p>{t.metadata}</p><p className="notice">{t.experiment}</p>
    <fieldset disabled={finding || starting}>
      <div className="actions">{(['claude','codex'] as const).map(s =>
        <button key={s} aria-pressed={s === source} onClick={() => { select(s); offer(undefined); notify(undefined) }}>{tool(s)}</button>)}</div>
      {source && <><div className="actions">
        <button className="primary" onClick={() => find('standard')}>{t.lookup}</button>
        <button onClick={() => find('files')}>{t.addFiles}</button>
        <button onClick={() => find('folder')}>{t.addFolder}</button>
      </div><label><input type="checkbox" checked={recursive} onChange={e => { include(e.target.checked); offer(undefined) }}/>{t.recursive}</label></>}
      {fallback && <p><button onClick={() => find(fallback.kind,true)}>{t.fallback}</button></p>}
    </fieldset>
    {finding && <p role="status">{t.loading} <button onClick={() => request({ action: 'cancel' })}>{t.cancel}</button></p>}
    {warning && <p className="notice" role="alert">{t[warning]}</p>}
    {skipped > 0 && <small>{t.skippedFiles} {skipped}</small>}
    {files.length > 0 && <fieldset disabled={starting || finding}>
      <div className="eyebrow">02 · {t.periodTitle}</div>
      <div className="actions">
        <label>{t.dateLabel}<select value={dates.period} onChange={e => update({ ...dates, period: e.target.value as Dates['period'],
          from: range?.from === 'all' ? '' : range?.from ?? dates.from, through: range?.through ?? dates.through })}>
          {periods.map(k => <option key={k} value={k}>{t[k]}</option>)}</select></label>
        <label>{t.zone}<input value={dates.zone} list="zones" onChange={e => update({ ...dates, zone: e.target.value })}/></label>
        <datalist id="zones">{['UTC',...zones].map(z => <option key={z}>{z}</option>)}</datalist>
      </div>
      {dates.period === 'custom' && <div className="actions">{(['from','through'] as const).map(k =>
        <label key={k}>{k === 'from' ? t.start : t.end}<input type="date" value={dates[k]} onChange={e => update({ ...dates, [k]: e.target.value })}/></label>)}</div>}
      <p aria-live="polite"><b>{range ? (range.from === 'all' ? t.all : range.from) + ' — ' + range.through : t.invalid}</b></p>
      <small>{t.periodHint}</small>
      <div className="eyebrow">03 · {t.scope}</div>
      <div className="selection">
        <strong aria-live="polite">{t.eligible} {checked.length} / {files.length} · {size(bytes)}</strong>
        <small>{(['claude','codex'] as const).filter(s => files.some(f => f.source === s))
          .map(s => tool(s) + ' × ' + checked.filter(f => f.source === s).length).join(' · ')}</small>
      </div>
      <small>{t.perRun} {coverageLimits.files} {t.filesMax} · {size(maxSelectionBytes)}　{t.budgetNote}</small>
      {!checked.length && <p role="status">{t.chooseOne}</p>}
      {overLimit && <div className="scope-limit" role="alert" ref={limitAlert} tabIndex={-1}>
        <span aria-hidden="true">!</span>
        <div><strong>{excess}</strong>{t.reduce}</div>
      </div>}
      <details className="advanced" ref={advanced}>
        <summary>{t.advanced}</summary>
        <div className="actions">
          <button onClick={() => sortBySize(!largest)}>{largest ? t.original : t.largest}</button>
          <button disabled={!checked.length} onClick={() => toggle(files,false)}>{t.deselect}</button>
        </div>
        {(['claude','codex'] as const).flatMap(s => [true,false].map(standard => {
          const rows = files.filter(f => f.source === s && f.standard === standard)
          if (!rows.length) return null
          const position = new Map(rows.map((f,i) => [f.id, i + 1]))
          if (largest) rows.sort((a,b) => b.bytes - a.bytes)
          const n = rows.filter(f => f.checked).length
          return <details key={s+standard}><summary>{tool(s)} · {standard ? t.standard : t.unchecked} · {n}/{rows.length} · {size(rows.reduce((a,f) => a + (f.checked ? f.bytes : 0),0))}</summary>
            <button onClick={() => toggle(rows,n !== rows.length)}>{n === rows.length ? t.uncheck : t.check}</button>
            <div className="list">{rows.map(f => <label key={f.id}>
              <input type="checkbox" checked={f.checked} onChange={e => toggle([f],e.target.checked)}/>
              <span>#{position.get(f.id)}　<bdi>{f.name}</bdi>{f.bytes > maxSelectionBytes && <small>{t.tooLarge}</small>}</span>
              <strong title={f.bytes.toLocaleString(lang) + ' B'}>{size(f.bytes)}</strong>
            </label>)}</div></details>
        }))}
      </details>
      <p>{t.safe} {t.scopeNote}</p><p className="notice">{t.experiment}</p>
      {warning && <p role="alert">{t[warning]}</p>}
      {overLimit && <div className="scope-blocked">
        <strong id="scope-limit-reason">{t.cannotStart} · {excess}</strong>
        <button onClick={() => {
          if (advanced.current) advanced.current.open = true
          limitAlert.current?.focus({ preventScroll: true })
          limitAlert.current?.scrollIntoView({ block: 'center' })
        }}>{t.adjustFiles} ↑</button>
      </div>}
      <div className="actions"><button disabled={blocked} className="primary"
        aria-describedby={overLimit ? 'scope-limit-reason' : undefined} onClick={run}>{t.run}</button>
        <button onClick={async () => { await request({action:'home'}); setFiles([]); sortBySize(false); count(0); notify(undefined) }}>{t.reset}</button></div>
    </fieldset>}
  </section></main>
}
