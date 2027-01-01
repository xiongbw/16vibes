import relayURL from './handoff.ts?worker&url'
import { watchDeparture, restoreSelection, type Draft, type Preferences } from './reload.js'
import { flushSync } from 'react-dom'
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { Language } from '../report/copy.js'
import type { Action, Reply } from '../local/session.js'
import { StyleView, styleCandidates } from './StyleView.js'
import { styleAxes } from './styleCopy.js'
import { words } from './words.js'
import { Character } from './Character.js'
import { CheckProgress } from './CheckProgress.js'
import { Scope } from './Scope.js'
import { clipboard } from './export.js'
import { loadPortrait } from './artwork.js'
import css from './style.css?inline'

const style = document.createElement('style')
style.textContent = css
document.head.append(style)
let key = /^#[a-f0-9]{64}$/.test(location.hash) ? location.hash.slice(1) : ''
const confirmDisconnect = watchDeparture(window)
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
const locale = new Intl.Locale(navigator.language)
const initialLang = locale.language === 'zh' && locale.maximize().script === 'Hans' ? 'zh-CN' : 'en'
clipboard()
type View = 'resetting' | 'restoring' | 'home' | 'scope' | 'job' | 'result' | 'lost'

async function reportPortraits(data: Parameters<typeof styleCandidates>[0] | undefined) {
  if (!data) return {}
  const pair = styleCandidates(data)
  if (!pair.length) return loadPortrait(data.code)
  return Object.assign({}, ...await Promise.all(pair.map(loadPortrait)))
}

function App() {
  const [lang, language] = useState<Language>(preferences.language ?? initialLang)
  const [view, show] = useState<View>(key ? 'restoring' : 'lost')
  const [reply, set] = useState<Reply>({})
  const [warn, warning] = useState(false)
  const t = words(lang)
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
      if (await confirmDisconnect() && key) {
        key = ''
        void relayRegistration?.unregister().catch(() => undefined)
        move('lost')
      }
      return { error:'failed' }
    }
  }
  function move(next: View, result: Reply = {}) {
    if (!key && next !== 'lost') return
    if (next !== 'scope') delete preferences.draft
    set(result); show(next); window.scrollTo(0,0)
  }
  async function home() {
    move('resetting')
    const r = await request({ action:'home' })
    move(r.error ? 'restoring' : 'home')
  }
  async function edit(rescan = false) {
    const r = await request({action:rescan ? 'rescan' : 'edit'})
    if (r.error) { move('restoring'); return }
    move('scope',r)
  }
  useEffect(() => {
    if (view === 'lost' || view === 'resetting') return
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
        if (r.error === 'busy' && view === 'restoring') set(r)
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
    if (view === 'lost') return
    let last = 0
    const touch = () => {
      if (key && Date.now() - last > 30000) { last = Date.now(); void request({action:'touch'}) }
    }
    for (const e of ['keydown','pointerdown','scroll']) window.addEventListener(e,touch)
    return () => { for (const e of ['keydown','pointerdown','scroll']) window.removeEventListener(e,touch) }
  }, [lang,view])
  const style = reply.report?.status === 'style' ? reply.report : undefined
  const [portraits,setPortraits] = useState({})
  useEffect(() => {
    let active = true
    // The vector fallback remains available if a local asset fails to load.
    void reportPortraits(style).then(images => { if (active) setPortraits(images) }).catch(() => {})
    return () => { active = false }
  },[style])
  const report = style && <StyleView portraits={portraits} live data={style} lang={lang} edit={edit} rescan={() => edit(true)}/>
  function changeLanguage(next: Language) {
    const anchor = [...document.querySelectorAll('#report section, #report article, #report .audit')].reverse()
      .find(el => el.getBoundingClientRect().top < 90)
    const offset = anchor?.getBoundingClientRect().top
    preferences.language = next
    flushSync(() => language(next))
    if (anchor && offset !== undefined) window.scrollBy(0,anchor.getBoundingClientRect().top - offset)
  }
  const picker = <label className="locale-picker">
    <svg aria-hidden="true" viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.4" ry="10"/><path d="M2 12h20"/>
    </svg>
    <select aria-label={lang === 'en' ? 'Language' : '语言'} value={lang}
      onChange={event => changeLanguage(event.target.value as Language)}>
      <option lang="en" value="en">English</option>
      <option lang="zh-CN" value="zh-CN">简体中文</option>
    </select>
  </label>
  if (view === 'restoring' || view === 'resetting') return <main className="check-progress" aria-busy="true">
    <i className="brand-mark" aria-hidden="true"/>
    {reply.error === 'busy' && <><p role="status">{t.loading}</p>
      <button onClick={() => request({action:'cancel'})}>{t.cancel}</button></>}
  </main>

  if (view === 'lost') return <main className="scope"><section>
    <div className="eyebrow">16Vibes</div>
    <h2>{missingKey ? t.missingKey : t.lost}</h2>
    <p>{t.restart}</p>
    <details><summary>{t.recoveryHelp}</summary><p>{t.reconnect}</p></details>
    {picker}
  </section></main>
  const p = reply.progress
  return <>
    <header><button className="brand" onClick={home}><i className="brand-mark" aria-hidden="true"/>16Vibes</button>
      <nav>{view !== 'home' && <button onClick={home}>{t.home}</button>}
        {picker}</nav>
    </header>
    {warn && <button className="warn" onClick={() => request({action:'touch'})}>{t.idle}</button>}
    {view === 'home' && <main><div className="hero">
      <div className="pitch"><div className="eyebrow"><i className="dot"/>{t.local}</div>
        <h1>{t.title}<br/><em>{t.subtitle}</em></h1><p>{t.intro}</p>
        <div className="actions"><button className="primary" onClick={() => move('scope')}>{t.styleTitle} →</button></div>
      </div><div className="cast"><Character code="PCDS"/><Character code="VTBA"/><Character code="PTDS"/></div>
    </div>
    <div className="steps">{styleAxes[lang].map((a,i) => <div className={'color'+i} key={i}><b>0{i+1}</b><h3>{a[1]} / {a[2]}</h3><small>{a[0]}</small></div>)}</div>
    <footer>{t.safe}</footer></main>}
    {view === 'scope' && <Scope remember={remember} restoredSources={preferences.draft?.sources} styleMode lang={lang} initial={reply} request={request} advance={r => move('job',r)}/>}
    {view === 'job' && p && <CheckProgress progress={p} lang={lang} cancel={() => request({action:'cancel'})}/>}
    {view === 'result' && (report ?? <><p role="alert">{t.failed}</p>
      <div className="toolbar"><button onClick={() => edit()}>{t.adjust}</button></div></>)}
  </>
}
void prepareConnection().catch(() => undefined).then(() => {
  createRoot(document.getElementById('root')!).render(<App/>)
})
