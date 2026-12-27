import { rolloutName, versionCounts } from '../adapters/codex/filename.js'
import { useRef, useState } from 'react'
import type { Source } from '../contracts/index.js'
import type { Language } from '../report/copy.js'
import type { Candidate } from '../local/discovery.js'
import type { Action, Reply } from '../local/session.js'
import { periods, resolveDates, type Dates } from '../local/scope.js'
import { coverageLimits, maxSelectionBytes } from '../reader/limits.js'
import { DateRange } from './DateRange.js'
import { words } from './words.js'

type Props = { lang: Language; initial: Reply; request: (a: Action) => Promise<Reply>; advance: (r: Reply) => void }
type Find = Extract<Action, { action: 'find' }>
const tool = (s: Source) => s === 'claude' ? 'Claude Code' : 'Codex'
function span(d: Dates) {
  try { return resolveDates(d, Date.now()) } catch { return null }
}

const tools = ['claude','codex'] as const
const compactLimit = 8

function FileGroup({ rows, lang, size, toggle, versions }: {
  versions: boolean
  rows: Candidate[]; lang: Language; size: (n: number) => string
  toggle: (rows: Candidate[], checked: boolean) => void
}) {
  const t = words(lang)
  const first = rows[0]!
  const title = tool(first.source) + ' · ' + (versions ? t.versions : first.standard ? t.standard : t.unchecked)
  const large = rows.length > compactLimit
  const [expanded, expand] = useState(false)
  const [largest, sort] = useState(false)
  const selected = rows.filter(f => f.checked)
  const all = selected.length === rows.length
  const ordered = rows.map((file,i) => ({ file, number: i + 1 }))
  if (large && largest) ordered.sort((a,b) => b.file.bytes - a.file.bytes)
  return <div className="file-group">
    <div className="group-head">
      <input type="checkbox" checked={all} aria-label={title}
        ref={el => { if (el) el.indeterminate = !all && selected.length > 0 }}
        onChange={e => toggle(rows,e.target.checked)}/>
      <button aria-expanded={expanded} onClick={() => expand(!expanded)}>
        <span>{title} ({selected.length}/{rows.length})</span>
        <small>{size(selected.reduce((total,f) => total + f.bytes,0))}</small>
        <span aria-hidden="true">{expanded ? '▾' : '▸'}</span>
      </button>
    </div>
    {expanded && <>
      {large && <button onClick={() => sort(!largest)}>{largest ? t.original : t.largest}</button>}
      <div className="list">{ordered.map(({file:f,number}) => <label key={f.id}>
        <input type="checkbox" checked={f.checked} onChange={e => toggle([f],e.target.checked)}/>
        <span>#{number}　<bdi>{f.name}</bdi>{f.bytes > maxSelectionBytes && <small>{t.tooLarge}</small>}</span>
        <strong title={f.bytes.toLocaleString(lang) + ' B'}>{size(f.bytes)}</strong>
      </label>)}</div>
    </>}
  </div>
}

export function Scope({ lang, initial, request, advance }: Props) {
  const t = words(lang)
  const [files,setFiles] = useState<Candidate[]>(initial.files ?? [])
  const versions = versionCounts(files)
  const versioned = files.filter(f => f.source === 'codex' && versions.has(rolloutName(f.name)?.thread ?? ''))
  const versionSet = new Set(versioned)
  const active = tools.filter(s => files.some(f => f.source === s))
  const [mode, setMode] = useState<'add' | 'replace'>()
  const choices = mode ? tools.filter(s => !active.includes(s)) : active.length ? active : tools
  const [manual, showManual] = useState(false)
  const [source, select] = useState<Source>()
  const [folder, showFolder] = useState(false)
  const [recursive, include] = useState(false)
  const [finding, wait] = useState(false)
  const [fallback, offer] = useState<Find>()
  const [warning, notify] = useState<keyof typeof t>()
  const [skipped, count] = useState(0)
  const [dates, update] = useState<Dates>(() => ({
    period: '90', from: '', through: '', ...initial.dates, zone: Intl.DateTimeFormat().resolvedOptions().timeZone
  }))
  const [starting, lock] = useState(false)
  const limitAlert = useRef<HTMLDivElement>(null)
  const range = span(dates)
  const today = dates.period === 'custom' ? span({ ...dates, period:'all' })?.through : undefined
  const checked = files.filter(f => f.checked)
  const bytes = checked.reduce((a,f) => a + f.bytes,0)
  const extraBytes = bytes - maxSelectionBytes
  const extraFiles = checked.length - coverageLimits.files
  const overLimit = extraFiles > 0 || extraBytes > 0
  const blocked = !!mode || !checked.length || overLimit || !range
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
  function resetPicker(next?: typeof mode, target?: Source, open = false) {
    setMode(next); select(target); showManual(open); showFolder(false); include(false)
    offer(undefined); notify(undefined); count(0)
  }
  async function remove(source: Source) {
    wait(true)
    const reply = await request({ action: 'remove', source })
    wait(false)
    if (!reply.files) return notify('failed')
    setFiles(files.filter(f => f.source !== source))
    resetPicker()
  }
  async function find(target: Source, kind: Find['kind'], terminal = false) {
    const a: Find = { action: 'find', source: target, kind, recursive: kind === 'folder' && recursive, terminal, replace: mode === 'replace' }
    wait(true); notify(undefined); offer(undefined); count(0)
    const reply = await request(a)
    wait(false)
    if (reply.error === 'unavailable') { offer(a); notify('unavailablePicker') }
    else if (reply.error && reply.error !== 'cancelled') notify(reply.error)
    if (reply.files) {
      const previous = new Map(files.map(f => [f.id,f]))
      if (!reply.files.some(f => !previous.has(f.id)) && !reply.selected?.length) {
        resetPicker(mode,target,true)
        notify(reply.repeated ? 'repeated' : 'empty')
      } else {
        setFiles(reply.files.map(f => reply.selected?.includes(f.id) ? f : previous.get(f.id) ?? f))
        resetPicker()
      }
      count(reply.skipped ?? 0)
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
  return <main className="scope"><section><div className="eyebrow">{t.diagnostics} · 01</div>
    <h2>{active.length ? t.currentSources : t.firstSource}</h2>
    <fieldset disabled={finding || starting}>
      <div aria-live="polite">{active.map(s => {
        const rows = files.filter(f => f.source === s)
        return <div className="actions" key={s}>
          <strong>{(rows.length === 1 ? t.foundOne : t.found).replace('{tool}',tool(s)).replace('{n}',String(rows.length))}
            {' · '}{size(rows.reduce((sum,f) => sum + f.bytes,0))}</strong>
          {active.length > 1 && <button onClick={() => remove(s)}>{t.removeSource.replace('{tool}',tool(s))}</button>}
        </div>
      })}</div>
      {active.length === 1 && !mode && <div className="actions">
        <button onClick={() => resetPicker('replace')}>{t.replaceSource}</button>
        <button onClick={() => resetPicker('add')}>{t.addSource}</button>
      </div>}
      {mode && <p>{mode === 'replace' ? t.replaceHint : t.addHint}</p>}
      {(!active.length || mode) && <div className="actions">
        {choices.map(s => <button key={s} className="primary" onClick={() => find(s,'standard')}>
          {t.lookup.replace('{tool}',tool(s))}</button>)}
        {mode && <button onClick={() => resetPicker()}>{t.cancel}</button>}
      </div>}
      <button aria-expanded={manual} onClick={() => resetPicker(mode,choices.length === 1 ? choices[0] : undefined,!manual)}>
        {manual ? '▾ ' : '▸ '}{t.manualFiles}</button>
      {manual && <>
        {choices.length > 1 && <div className="actions">{t.manualTool}
          {choices.map(s => <button key={s} aria-pressed={source === s} onClick={() => resetPicker(mode,s,true)}>{tool(s)}</button>)}
        </div>}
        {source && <>
          <p>{t.manualHint} · {tool(source)} <code dir="ltr">{source === 'claude'
            ? '~/.claude/projects/…/….jsonl' : '~/.codex/sessions/…/rollout-….jsonl'}</code></p>
          <div className="actions">
            <button onClick={() => find(source,'files')}>{t.addFiles}</button>
            <button aria-expanded={folder} onClick={() => {
              showFolder(!folder); include(false); offer(undefined); notify(undefined)
            }}>{t.addFolder}</button>
          </div>
          {folder && <div className="actions">
            <label><input type="checkbox" checked={recursive} onChange={e => { include(e.target.checked); offer(undefined); notify(undefined) }}/>{t.recursive}</label>
            <button onClick={() => find(source,'folder')}>{t.browse}</button>
          </div>}
        </>}
      </>}
      {fallback && <p><button onClick={() => find(fallback.source,fallback.kind,true)}>{t.fallback}</button></p>}
    </fieldset>
    {!files.length && <p className="notice">{t.experiment}</p>}
    {finding && <p role="status">{t.loading} <button onClick={() => request({ action: 'cancel' })}>{t.cancel}</button></p>}
    {warning && <p className={warning === 'repeated' ? '' : 'notice'} role="status">{t[warning]}</p>}
    {skipped > 0 && <small>{t.skippedFiles} {skipped}</small>}
    {files.length > 0 && <fieldset disabled={starting || finding}>
      <div className="eyebrow">02 · {t.scope}</div>
      <div className="selection">
        <strong aria-live="polite">{t.eligible.replace('{n}',String(checked.length)).replace('{total}',String(files.length))} · {size(bytes)}</strong>
        <small>{(['claude','codex'] as const).filter(s => files.some(f => f.source === s))
          .map(s => tool(s) + ' × ' + checked.filter(f => f.source === s).length).join(' · ')}</small>
      </div>
      <small>{t.perRun} {coverageLimits.files} {t.filesMax} · {size(maxSelectionBytes)}</small>
      {!checked.length && <p role="status">{t.chooseOne}</p>}
      {overLimit && <div className="scope-limit" role="alert" ref={limitAlert} tabIndex={-1}>
        <span aria-hidden="true">!</span>
        <div><strong>{excess}</strong>{t.reduce}</div>
      </div>}
      {(['claude','codex'] as const).flatMap(s => [true,false].map(standard => {
        const rows = files.filter(f => f.source === s && f.standard === standard && !versionSet.has(f))
        return rows.length ? <FileGroup versions={false} key={s+standard} rows={rows} lang={lang} size={size} toggle={toggle}/> : null
      }))}
      {!!versioned.length && <FileGroup versions rows={versioned} lang={lang} size={size} toggle={toggle}/>}
      <div className="eyebrow">03 · {t.periodTitle}</div>
      <small id="period-hint">{t.periodHint}</small>
      <div className="actions">
        <label>{t.dateLabel}<select id="record-period" aria-describedby="period-hint" value={dates.period}
          onChange={e => update({ ...dates, period:e.target.value as Dates['period'], from:'', through:'' })}>
          {periods.map(k => <option key={k} value={k}>{t[k]}</option>)}</select></label>
        {dates.period === 'custom' && today
          ? <DateRange lang={lang} today={today} dates={dates} update={update}/>
          : dates.period !== 'all' && <strong aria-live="polite">{range ? range.from + ' — ' + range.through : t.invalidRange}</strong>}
      </div>
      <p>{t.consent}</p>
      <details className="read-details"><summary>{t.readDetails}</summary><p>{t.metadata} {t.safe} {t.scopeNote}</p></details>
      <p className="notice">{t.experiment}</p>
      {warning && ['reduce','changed','invalid'].includes(warning) && <p role="alert">{t[warning]}</p>}
      {overLimit && <div className="scope-blocked">
        <strong id="scope-limit-reason">{t.cannotStart} · {excess}</strong>
        <button onClick={() => {
          limitAlert.current?.focus({ preventScroll: true })
          limitAlert.current?.scrollIntoView({ block: 'center' })
        }}>{t.adjustFiles} ↑</button>
      </div>}
      {mode && <p role="status">{t.finishSource}</p>}
      <div className="actions"><button disabled={blocked} className="primary"
        aria-describedby={overLimit ? 'scope-limit-reason' : undefined} onClick={run}>{checked.length ? (checked.length === 1 ? t.runOne : t.runMany).replace('{n}',String(checked.length)) : t.run}</button>
        <button onClick={async () => { await request({action:'home'}); setFiles([]); resetPicker() }}>{t.reset}</button></div>
    </fieldset>}
  </section></main>
}
