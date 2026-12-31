import { rolloutName, versionCounts } from '../adapters/codex/filename.js'
import type { Draft } from './reload.js'
import { useLayoutEffect, useRef, useState } from 'react'
import type { Source } from '../contracts/index.js'
import type { Language } from '../report/copy.js'
import type { Candidate } from '../local/discovery.js'
import type { Action, Reply } from '../local/session.js'
import { periods, resolveDates, type Dates } from '../local/scope.js'
import { coverageLimits, maxSelectionBytes } from '../reader/limits.js'
import { DateRange } from './DateRange.js'
import { SourceLogo } from './SourceLogo.js'
import { words } from './words.js'

type Props = { restoredSources?: Source[] | undefined; remember?: (draft: Draft) => void; styleMode?: boolean; highlights?: boolean; lang: Language; initial: Reply; request: (a: Action) => Promise<Reply>; advance: (r: Reply) => void }
type Find = Extract<Action, { action: 'find' }>
const tool = (s: Source) => s === 'claude' ? 'Claude Code' : 'Codex'
function span(d: Dates) {
  try { return resolveDates(d, Date.now()) } catch { return null }
}

function localDates(dates?: Dates): Dates {
  return { period: '90', from: '', through: '', ...dates, zone: Intl.DateTimeFormat().resolvedOptions().timeZone }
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
  const title = versions ? t.versions : first.standard ? t.standard : t.unchecked
  const label = tool(first.source) + ' · ' + title
  const large = rows.length > compactLimit
  const [expanded, expand] = useState(false)
  const [largest, sort] = useState(false)
  const selected = rows.filter(f => f.checked)
  const available = rows.filter(f => !f.stale)
  const all = available.length > 0 && selected.length === available.length
  const ordered = rows.map((file,i) => ({ file, number: i + 1 }))
  if (large && largest) ordered.sort((a,b) => b.file.bytes - a.file.bytes)
  return <div className="file-group">
    <div className="group-head">
      <input type="checkbox" checked={all} disabled={!available.length} aria-label={label}
        ref={el => { if (el) el.indeterminate = !all && selected.length > 0 }}
        onChange={e => toggle(available,e.target.checked)}/>
      <button aria-expanded={expanded} aria-label={label + ` (${selected.length}/${rows.length})`} onClick={() => expand(!expanded)}>
        <span aria-hidden="true">{expanded ? '▾' : '▸'}</span>
        <span>{title} ({selected.length}/{rows.length})</span>
        <small>{size(selected.reduce((total,f) => total + f.bytes,0))}</small>
      </button>
    </div>
    {expanded && <>
      {large && <button onClick={() => sort(!largest)}>{largest ? t.original : t.largest}</button>}
      <div className="list">{ordered.map(({file:f,number}) => <label key={f.id}>
        <input type="checkbox" checked={f.checked} disabled={f.stale} onChange={e => toggle([f],e.target.checked)}/>
        <span>#{number}　<bdi>{f.name}</bdi>{f.stale && <small>{t.stale}</small>}{f.bytes > maxSelectionBytes && <small>{t.tooLarge}</small>}</span>
        <strong title={f.bytes.toLocaleString(lang) + ' B'}>{size(f.bytes)}</strong>
      </label>)}</div>
    </>}
  </div>
}

export function Scope({ restoredSources, remember, styleMode, highlights, lang, initial, request, advance }: Props) {
  const base = words(lang)
  const t = styleMode ? { ...base, diagnostics:base.styleTitle, consent:base.styleConsent,
    experiment:base.styleNote, run:base.makeStyle, periodTitle:base.highlightDates } : highlights ? { ...base, diagnostics:base.highlights, consent:base.highlightConsent,
    experiment:base.highlightNote, run:base.makeHighlights, periodTitle:base.highlightDates } : base
  const [files,setFiles] = useState<Candidate[]>(initial.files ?? [])
  const versions = versionCounts(files)
  const versioned = files.filter(f => f.source === 'codex' && versions.has(rolloutName(f.name)?.thread ?? ''))
  const versionSet = new Set(versioned)
  // An empty standard location still needs a place for manual selection.
  type Discovery = { warning?: keyof typeof t; skipped?: number }
  const [sources,setSources] = useState<Partial<Record<Source, Discovery>>>(() =>
    Object.fromEntries([...(restoredSources ?? []), ...files.map(f => f.source)].map(source => [source, {}])))
  const active = tools.filter(s => sources[s])
  const [manual, showManual] = useState<Source>()
  const [recursive, include] = useState(false)
  const [finding, wait] = useState<{ source: Source; picker?: boolean; terminal?: boolean }>()
  const [warning, notify] = useState<keyof typeof t>()
  const [rescanned, setRescanned] = useState(initial.rescanned)
  const [dates, update] = useState(() => localDates(initial.dates))
  useLayoutEffect(() => {
    remember?.({
      mode: styleMode ? 'style' : highlights ? 'highlights' : 'coverage',
      sources: tools.filter(source => sources[source]),
      checks: files.map(file => [file.id, file.checked]),
      dates
    })
  }, [remember, styleMode, highlights, sources, files, dates])
  const [starting, lock] = useState(false)
  const limitAlert = useRef<HTMLDivElement>(null)
  const range = span(dates)
  const today = dates.period === 'custom' ? span({ ...dates, period:'all' })?.through : undefined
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
    notify(undefined)
    setFiles(files.map(f => selected.has(f) ? { ...f, checked } : f))
  }
  function resetPicker(target?: Source) {
    showManual(target); include(false); notify(undefined)
  }
  async function remove(source: Source) {
    wait({ source })
    const reply = await request({ action: 'remove', source })
    wait(undefined)
    if (!reply.files) return notify('failed')
    const next = { ...sources }
    delete next[source]
    setSources(next)
    setFiles(files.filter(f => f.source !== source))
    notify(undefined)
    resetPicker()
  }
  async function find(source: Source, kind: Find['kind'], terminal = false) {
    const a: Find = { action: 'find', mode:styleMode ? 'style' : highlights ? 'highlights' : 'coverage', source, kind, recursive: kind === 'folder' && recursive, terminal }
    wait({ source, terminal, picker: kind !== 'standard' && !terminal }); notify(undefined)
    const reply = await request(a)
    wait(undefined)
    if (reply.error === 'cancelled') {
      if (kind !== 'standard') notify('pickerCancelled')
      return
    }
    const status: Discovery = {}
    if (reply.error === 'unavailable') return notify('unavailablePicker')
    if (reply.error === 'pickerTimeout' || reply.error === 'terminal') return notify(reply.error)
    if (reply.error) status.warning = reply.error
    else if (reply.files) {
      const previous = new Map(files.map(f => [f.id,f]))
      if (!reply.files.some(f => !previous.has(f.id)) && !reply.selected?.length) {
        if (reply.repeated) status.warning = 'repeated'
        else if (kind !== 'standard') status.warning = 'empty'
      } else {
        const selected = new Set(reply.selected)
        setFiles(reply.files.map(f => selected.has(f.id) ? f : previous.get(f.id) ?? f))
        resetPicker()
      }
      if (reply.skipped && !status.warning && reply.files.some(f => f.source === source)) status.skipped = reply.skipped
    }
    setSources({ ...sources, [source]: status })
  }
  async function run() {
    if (blocked || !range || starting) return
    notify(undefined)
    lock(true)
    const review = await request({ action: styleMode ? 'reviewStyle' : highlights ? 'reviewHighlights' : 'review', ids: checked.map(f => f.id), dates: { ...dates, from: range.from, through: range.through } })
    const reply = review.grant ? await request({ action: styleMode ? 'startStyle' : highlights ? 'startHighlights' : 'start', grant: review.grant }) : review
    lock(false)
    if (reply.progress) advance(reply)
    else notify(reply.error === 'oversize' ? 'reduce' : reply.error === 'changed' ? 'changed' : 'invalid')
  }
  return <main className="scope"><section><div className="eyebrow">01 · {t.diagnostics}</div>
    {rescanned && <p role="status">{t.rescanned.replace('{grown}',String(rescanned.grown))
      .replace('{skipped}',String(rescanned.skipped))}</p>}
    <h2 id="sources-title">{t.source}</h2>
    {styleMode && <small>{t.sourceHint}</small>}
    <fieldset className="source-cards" aria-labelledby="sources-title" disabled={starting}>
      {tools.map(s => <button key={s} aria-pressed={!!sources[s]} aria-disabled={!!finding}
        onClick={() => !finding && (sources[s] ? remove(s) : find(s,'standard'))}>
        <SourceLogo source={s}/>{tool(s)}
        <span aria-hidden="true">{sources[s] && '✓'}</span>
      </button>)}
    </fieldset>
    {warning && <p role="alert">{t[warning]}</p>}
    {finding && <p role="status">{tool(finding.source)} · {finding.terminal ? t.terminalHint : finding.picker ? t.pickerHint : t.loading} <button onClick={() => request({ action: 'cancel' })}>{t.cancel}</button></p>}
    {active.length > 0 && <fieldset disabled={starting || !!finding}>
      <div className="eyebrow">02 · {t.scope}</div>
      {files.length > 0 && <>
        <div className="selection">
          <strong aria-live="polite">{(files.length === 1 ? t.oneFile : t.eligible)
            .replace('{total}',String(files.length)).replace('{n}',String(checked.length))} · {size(bytes)}</strong>
        </div>
        <small>{t.perRun} {coverageLimits.files} {t.filesMax} · {size(maxSelectionBytes)}</small>
        {!checked.length && <p role="status">{t.chooseOne}</p>}
        {overLimit && <div className="scope-limit" role="alert" ref={limitAlert} tabIndex={-1}>
          <span aria-hidden="true">!</span>
          <div><strong>{excess}</strong>{t.reduce}</div>
        </div>}
      </>}
      {active.map(source => {
        const rows = files.filter(f => f.source === source && !versionSet.has(f))
        const groups = [
          { id:'standard', rows:rows.filter(f => f.standard) },
          { id:'versions', rows:source === 'codex' ? versioned : [] },
          { id:'other', rows:rows.filter(f => !f.standard) }
        ]
        const { warning, skipped } = sources[source]!
        const open = manual === source
        return <div className="source-files" role="group" aria-labelledby={source} key={source}>
          <div className="source-head">
            <h3 id={source}><SourceLogo source={source}/>{tool(source)}</h3>
            <button aria-expanded={open} aria-label={t.addLocal + ' · ' + tool(source)}
              onClick={() => resetPicker(open ? undefined : source)}>
              <span aria-hidden="true">{open ? '−' : '+'}</span> {t.addLocal}
            </button>
          </div>
          {groups.some(g => g.rows.some(f => f.stale)) && <p role="status">{t.staleHint}</p>}
          {open && <div className="picker">
            <p>{t.manualHint} · <code dir="ltr">{source === 'claude'
              ? '~/.claude/projects/…/….jsonl' : '~/.codex/sessions/…/rollout-….jsonl'}</code></p>
            <div className="actions">
              <button onClick={() => find(source,'files')}>{t.addFiles}</button>
              <div className="folder-choice">
                <button onClick={() => find(source,'folder')}>{t.addFolder}</button>
                <label><input type="checkbox" checked={recursive} onChange={e => { include(e.target.checked) }}/>{t.recursive}</label>
              </div>
            </div>
            <details>
              <summary>{t.pastePath}</summary>
              <p>{t.pathHint}</p>
              <div className="actions">
                <button onClick={() => find(source,'files',true)}>{t.filePath}</button>
                <button onClick={() => find(source,'folder',true)}>{t.folderPath}</button>
              </div>
            </details>
          </div>}
          {warning && <p role="status">{t[warning]}</p>}
          {!warning && !open && groups.every(g => !g.rows.length) && <p role="status">{t.noSessions}</p>}
          {!!skipped && <small>{t.skippedFiles} {skipped}</small>}
          {groups.map(group => group.rows.length > 0 && <FileGroup key={group.id} versions={group.id === 'versions'}
            rows={group.rows} lang={lang} size={size} toggle={toggle}/>)}
        </div>
      })}
    </fieldset>}
    {!styleMode && !files.length && <p className="notice">{t.experiment}</p>}
    {files.length > 0 && <fieldset disabled={starting || !!finding}>
      <div className="eyebrow" id="period-title">03 · {t.periodTitle}</div>
      <div className="actions">
        <label>{t.dateLabel}<select id="record-period" aria-describedby="period-title" value={dates.period}
          onChange={e => {
            notify(undefined)
            update({ ...dates, period:e.target.value as Dates['period'], from:'', through:'' })
          }}>
          {periods.map(k => <option key={k} value={k}>{t[k]}</option>)}</select></label>
        {dates.period === 'custom' && today
          ? <DateRange lang={lang} today={today} dates={dates} update={update}/>
          : dates.period !== 'all' && <strong aria-live="polite">{range ? range.from + ' — ' + range.through : t.invalidRange}</strong>}
      </div>
      <p>{t.consent}</p>
      <details className="read-details"><summary>{t.readDetails}</summary><p>{t.metadata} {t.safe} {t.scopeNote}</p>{styleMode && <p>{t.styleNote}</p>}</details>
      {!styleMode && <p className="notice">{t.experiment}</p>}
      {overLimit && <div className="scope-blocked">
        <strong id="scope-limit-reason">{t.cannotStart} · {excess}</strong>
        <button onClick={() => {
          limitAlert.current?.focus({ preventScroll: true })
          limitAlert.current?.scrollIntoView({ block: 'center' })
        }}>{t.adjustFiles} ↑</button>
      </div>}
      <div className="actions"><button disabled={blocked} className="primary"
        aria-describedby={overLimit ? 'scope-limit-reason' : undefined} onClick={run}>{t.run}</button>
        <button onClick={async () => {
          lock(true)
          const reply = await request({action:'home'})
          lock(false)
          if (reply.error) return notify('failed')
          setFiles([]); setSources({}); notify(undefined); resetPicker(); update(localDates())
          setRescanned(undefined)
          window.scrollTo(0,0)
        }}>{t.reset}</button></div>
    </fieldset>}
  </section></main>
}
