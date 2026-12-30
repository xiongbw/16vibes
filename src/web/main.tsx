import relayURL from './handoff.ts?worker&url'
import { restoreSelection, type Draft, type Preferences } from './reload.js'
import { Highlights } from './Highlights.js'
import { flushSync } from 'react-dom'
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { Language } from '../report/copy.js'
import type { StyleReport } from '../analysis/style.js'
import type { Action, Reply } from '../local/session.js'
import { Coverage } from './Report.js'
import { StyleView, styleCandidates } from './StyleView.js'
import { styleAxes } from './styleCopy.js'
import { words } from './words.js'
import { Character } from './Character.js'
import { CheckProgress } from './CheckProgress.js'
import { Scope } from './Scope.js'
import { clipboard, standalone } from './export.js'
import { loadPortrait } from './artwork.js'
import css from './style.css?inline'

declare const __STYLE_SAMPLES__: StyleReport[]
const samples = __STYLE_SAMPLES__
const style = document.createElement('style')
style.textContent = css
document.head.append(style)
let key = /^#[a-f0-9]{64}$/.test(location.hash) ? location.hash.slice(1) : ''
let missingKey = !key
let preferences: Preferences = {}
function remember(draft: Draft) { preferences.draft = draft }
if (key) history.replaceState(null, '', '/')

// Scope the in-memory handoff to a reload of this exact history entry.
// A bare address, new tab or history traversal cannot request recovery.
let relayRegistration: ServiceWorkerRegistration | undefined
async function prepareConnection() {
  const entry = (window as Window & { navigation?: { currentEntry?: { key: string } } }).navigation?.currentEntry?.key
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  if (!entry || (!key && (nav?.type !== 'reload' || location.hash))) return
  // Some browsers accept the options object but ignore extendedLifetime.
  let extended = false
  const worker = new SharedWorker(relayURL, {
    get extendedLifetime() { extended = true; return true }
  } as WorkerOptions)
  let relay: ServiceWorker | undefined
  if (!extended && navigator.serviceWorker) {
    try {
      const registration = await navigator.serviceWorker.register(relayURL, { scope: '/assets/relay/' })
      const target = registration.active ?? registration.installing ?? registration.waiting
      if (target && target.scriptURL === new URL(relayURL, location.href).href) {
        relayRegistration = registration
        relay = target
        worker.port.close()
      }
    } catch { /* Private browsing can disable registration. Keep the shared port. */ }
  }
  const channel = relay ? new MessageChannel() : undefined
  const port = channel?.port1 ?? worker.port
  if (!key) {
    key = await new Promise<string>(resolve => {
      const timeout = setTimeout(() => resolve(''), 8000)
      if (!relay) worker.onerror = () => {
        clearTimeout(timeout)
        resolve('')
      }
      port.onmessage = ({ data }) => {
        clearTimeout(timeout)
        if (typeof data?.key !== 'string' || !/^[a-f0-9]{64}$/.test(data.key)) return resolve('')
        preferences = data.preferences ?? {}
        resolve(data.key)
      }
      if (relay && channel) relay.postMessage({ entry }, [channel.port2])
      else port.postMessage({ entry })
    })
  }
  if (!key) { port.close(); return }
  window.addEventListener('pagehide', event => {
    if (!key || event.persisted) return
    const deposit = { entry, key, preferences }
    if (relay) relay.postMessage(deposit)
    else port.postMessage(deposit)
  })
  if (missingKey) port.postMessage({ entry, received: true })
  missingKey = false
}
// Reopening the launch link in the same tab can be a fragment-only navigation.
window.addEventListener('hashchange', () => {
  if (!/^#[a-f0-9]{64}$/.test(location.hash)) return
  if (!key) location.reload()
  else history.replaceState(null, '', '/')
})
const initialLang = navigator.language.startsWith('zh') ? 'zh-CN' : 'en'
clipboard()
type View = 'restoring' | 'home' | 'demo' | 'scope' | 'job' | 'result' | 'lost' | 'done'

async function reportPortraits(data: Parameters<typeof styleCandidates>[0] | undefined) {
  if (!data) return {}
  const pair = styleCandidates(data)
  if (!pair.length) return loadPortrait(data.code)
  return Object.assign({}, ...await Promise.all(pair.map(loadPortrait)))
}

function App() {
  const [lang, language] = useState<Language>(preferences.language ?? initialLang)
  const [view, show] = useState<View>(key ? 'restoring' : 'lost')
  const [mode, setMode] = useState<'style'|'highlights'|'coverage'>('coverage')
  const highlights = mode === 'highlights'
  const [reply, set] = useState<Reply>({})
  const [index, choose] = useState(0)
  const sample = view === 'demo' ? samples[index] : undefined
  const [warn, warning] = useState(false)
  const t = words(lang)
  function analyzeSample(id: number) {
    choose(id)
    move('demo')
  }
  async function request(a: Action): Promise<Reply> {
    if (!key) return { error:'failed' }
    try {
      const res = await fetch('/api', { method:'POST', credentials:'omit', cache:'no-store',
        headers: { Authorization:'Bearer ' + key, 'Content-Type':'application/json' }, body:JSON.stringify(a) })
      if (!res.ok) throw Error()
      const r = await res.json() as Reply
      if (!key) return { error:'failed' }
      warning(!!r.warn)
      return r
    } catch {
      if (key) { key = ''; move('lost') }
      return { error:'failed' }
    }
  }
  function move(next: View, result: Reply = {}) {
    if (!key && next !== 'lost' && next !== 'done') return
    if (next !== 'scope') delete preferences.draft
    if (next === 'home') setMode('coverage')
    if (result.mode) setMode(result.mode)
    if (result.report) setMode(result.report.status === 'style' || result.report.status === 'highlights' ? result.report.status : 'coverage')
    set(result); show(next); window.scrollTo(0,0)
  }
  async function exit() {
    const reply = await request({ action:'exit' })
    if (reply.error) return
    key = ''
    void relayRegistration?.unregister().catch(() => undefined)
    move('done')
  }
  async function reset(next: View) {
    const r = await request({action:'home'})
    if (!r.error) move(next)
  }
  async function edit(focusDates = false, rescan = false) {
    const r = await request({action:rescan ? 'rescan' : 'edit'})
    if (r.error) return
    flushSync(() => move('scope',r))
    if (focusDates) {
      const period = document.getElementById('record-period')
      period?.focus({ preventScroll: true })
      period?.scrollIntoView({ block: 'center' })
    }
  }
  useEffect(() => {
    if (view === 'done' || view === 'lost') return
    if (!key) { show('lost'); return }
    let stopped = false, timer: number
    async function poll() {
      const r = await request({action:view === 'job' || view === 'restoring' || view === 'home' ? 'status' : 'ping'})
      if (stopped) return
      if (view === 'job') {
        if (r.progress) set(r)
        else if (r.report || r.error === 'failed') { move('result',r); return }
        else if (!r.error) { move('scope',r); return }
      } else if (view === 'home' || view === 'restoring') {
        if (r.report || r.error === 'failed') { move('result',r); return }
        if (r.progress) { move('job',r); return }
        if (!r.error && preferences.draft) {
          move('scope',restoreSelection(r, preferences.draft)); return
        }
        if (r.files?.length || r.mode) { move('scope',r); return }
        if (view === 'restoring' && r.error !== 'busy') { move('home'); return }
      }
      timer = window.setTimeout(poll, view === 'job' || view === 'restoring' ? 160 : 12000)
    }
    void poll()
    return () => { stopped = true; clearTimeout(timer) }
  },[view])
  useEffect(() => {
    document.documentElement.lang = lang
    if (view === 'done' || view === 'lost') return
    let last = 0
    const touch = () => {
      if (key && Date.now() - last > 30000) { last = Date.now(); void request({action:'touch'}) }
    }
    for (const e of ['keydown','pointerdown','scroll']) window.addEventListener(e,touch)
    return () => { for (const e of ['keydown','pointerdown','scroll']) window.removeEventListener(e,touch) }
  }, [lang,view])
  const style = sample ?? (reply.report?.status === 'style' ? reply.report : undefined)
  const [portraits,setPortraits] = useState({})
  useEffect(() => {
    let active = true
    // The vector fallback remains available if a local asset fails to load.
    void reportPortraits(style).then(images => { if (active) setPortraits(images) }).catch(() => {})
    return () => { active = false }
  },[style])
  const report = sample ? <StyleView portraits={portraits} live data={sample} lang={lang}/> :
    reply.report?.status === 'style' ? <StyleView portraits={portraits} live data={reply.report} lang={lang} edit={edit} rescan={() => edit(false,true)}/> :
    reply.report?.status === 'highlights' ? <Highlights data={reply.report} lang={lang} edit={edit}/> :
    reply.report ? <Coverage data={reply.report} lang={lang} edit={edit}/> : null
  function changeLanguage() {
    const anchor = [...document.querySelectorAll('#report section, #report article, #report .audit')].reverse()
      .find(el => el.getBoundingClientRect().top < 90)
    const offset = anchor?.getBoundingClientRect().top
    const next = lang === 'en' ? 'zh-CN' : 'en'
    preferences.language = next
    flushSync(() => language(next))
    if (anchor && offset !== undefined) window.scrollBy(0,anchor.getBoundingClientRect().top - offset)
  }
  async function save() {
    if (!sample || !report || !window.confirm(t.confirm)) return
    // Render a clean snapshot, excluding page mutations and transient clipboard state.
    const container = document.createElement('div')
    const root = createRoot(container)
    try {
      const images = await reportPortraits(sample)
      flushSync(() => root.render(<StyleView portraits={images} data={sample} lang={lang}/>))
      const html = await standalone(container.innerHTML,css,lang)
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([html],{type:'text/html'}))
      link.download = '16Vibes-' + lang + '.html'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href),30000)
    } catch { window.alert(t.failed) } finally { root.unmount() }
  }
  if (view === 'restoring') return <main className="check-progress" aria-busy="true"><i className="brand-mark" aria-hidden="true"/></main>
  if (view === 'done') return <main><section><h2>16Vibes</h2><p>{t.done}</p></section></main>
  if (view === 'lost') return <main className="scope"><section>
    <div className="eyebrow">16Vibes</div>
    <h2>{missingKey ? t.missingKey : t.lost}</h2>
    <p>{t.restart}</p>
    <details><summary>{t.recoveryHelp}</summary><p>{t.reconnect}</p></details>
    <button onClick={changeLanguage}>{lang === 'en' ? '简体中文' : 'English'}</button>
  </section></main>
  const p = reply.progress
  return <>
    <header><button className="brand" onClick={() => reset('home')}><i className="brand-mark" aria-hidden="true"/>16Vibes</button>
      <nav>{view !== 'home' && <button onClick={() => reset('home')}>{t.home}</button>}
        <button onClick={changeLanguage}>{lang === 'en' ? '简体中文' : 'English'}</button>
        <button onClick={exit}>{t.exit} ↗</button></nav>
    </header>
    {warn && <button className="warn" onClick={() => request({action:'touch'})}>{t.idle}</button>}
    {view === 'home' && <main><div className="hero">
      <div className="pitch"><div className="eyebrow"><i className="dot"/>{t.local}</div>
        <h1>{t.title}<br/><em>{t.subtitle}</em></h1><p>{t.intro}</p>
        <div className="actions"><button className="primary" onClick={() => { setMode('style'); move('scope') }}>{t.styleTitle} →</button>
          <button onClick={() => analyzeSample(0)}>{t.demo} →</button>
          <button onClick={() => { setMode('highlights'); move('scope') }}>{t.highlights}</button>
        </div>
        <small>{t.preview}</small>
      </div><div className="cast"><Character code="PCDS"/><Character code="VTBA"/><Character code="PTDS"/></div>
    </div>
    <div className="steps">{styleAxes[lang].map((a,i) => <div className={'color'+i} key={i}><b>0{i+1}</b><h3>{a[1]} / {a[2]}</h3><small>{a[0]}</small></div>)}</div>
    <footer>{t.safe}
      <details><summary>{t.developer}</summary><p>{t.experiment}</p>
        <button onClick={() => move('scope')}>{t.diagnostics}</button>
      </details>
    </footer></main>}
    {view === 'scope' && <Scope remember={remember} restoredSources={preferences.draft?.sources} styleMode={mode === 'style'} highlights={highlights} lang={lang} initial={reply} request={request} advance={r => move('job',r)}/>}
    {view === 'job' && p && <CheckProgress highlights={highlights} progress={p} lang={lang} cancel={() => request({action:'cancel'})}/>}
    {sample && <><div className="toolbar">
      <label>{t.sample} <select value={index} onChange={e => analyzeSample(Number(e.target.value))}>
        {samples.map((_,i) => <option value={i} key={i}>{i+1} / {samples.length}</option>)}</select></label>
      <button onClick={() => analyzeSample((index+1) % samples.length)}>{t.another} →</button>
      <button className="primary" onClick={() => { setMode('style'); move('scope') }}>{t.styleTitle} →</button>
      <button onClick={save}>{t.save} ↓</button>
    </div>{report}</>}
    {view === 'result' && (report ?? <><p role="alert">{t.failed}</p>
      <div className="toolbar"><button onClick={() => edit()}>{t.adjust}</button></div></>)}
  </>
}
void prepareConnection().catch(() => undefined).then(() => {
  createRoot(document.getElementById('root')!).render(<App/>)
})
