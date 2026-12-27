import { flushSync } from 'react-dom'
import { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { Language } from '../report/copy.js'
import { demos, type Demo } from '../analysis/demo.js'
import { demoReport } from '../report/example.js'
import type { Action, Reply } from '../local/session.js'
import { SampleReport, Coverage } from './Report.js'
import { axesCopy, words } from './words.js'
import { Character } from './Character.js'
import { Scope } from './Scope.js'
import { clipboard, standalone } from './export.js'
import css from './style.css?inline'

const style = document.createElement('style')
style.textContent = css
document.head.append(style)
let key = location.hash.slice(1)
history.replaceState(null, '', '/')
const initialLang = navigator.language.startsWith('zh') ? 'zh-CN' : 'en'
clipboard()
type View = 'home' | 'demo' | 'scope' | 'job' | 'result' | 'lost' | 'done'

function App() {
  const [lang, language] = useState<Language>(initialLang)
  const [view, show] = useState<View>('home')
  const [reply, set] = useState<Reply>({})
  const [demo, choose] = useState<Demo>('complete')
  const [warn, warning] = useState(false)
  const t = words(lang)
  const sample = useMemo(() => view === 'demo' ? demoReport(demo) : null, [view,demo])
  async function request(a: Action): Promise<Reply> {
    try {
      const res = await fetch('/api', { method:'POST', credentials:'omit', cache:'no-store',
        headers: { Authorization:'Bearer ' + key, 'Content-Type':'application/json' }, body:JSON.stringify(a) })
      if (!res.ok) throw Error()
      const r = await res.json() as Reply
      warning(!!r.warn)
      return r
    } catch {
      if (key) { key = ''; move('lost') }
      return { error:'failed' }
    }
  }
  function move(next: View, result: Reply = {}) {
    if (next === 'home') choose('complete')
    set(result); show(next); window.scrollTo(0,0)
  }
  async function reset(next: View) {
    const r = await request({action:'home'})
    if (!r.error) move(next)
  }
  async function edit() {
    const r = await request({action:'edit'})
    if (!r.error) move('scope',r)
  }
  useEffect(() => {
    if (view === 'done' || view === 'lost') return
    if (!key) { show('lost'); return }
    let stopped = false, timer: number
    async function poll() {
      const r = await request({action:view === 'job' || view === 'home' ? 'status' : 'ping'})
      if (stopped) return
      if (view === 'job') {
        if (r.progress) set(r)
        else if (r.report || r.error === 'failed') { move('result',r); return }
        else if (!r.error) { move('scope',r); return }
      } else if (view === 'home') {
        if (r.report) { move('result',r); return }
        if (r.progress) { move('job',r); return }
        if (r.files?.length) { move('scope',r); return }
      }
      timer = window.setTimeout(poll, view === 'job' ? 160 : 12000)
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
  const report = sample ? <SampleReport data={sample} lang={lang}/> :
    reply.report ? <Coverage data={reply.report} lang={lang}/> : null
  function changeLanguage() {
    const anchor = [...document.querySelectorAll('#report section, #report article, #report .audit')].reverse()
      .find(el => el.getBoundingClientRect().top < 90)
    const offset = anchor?.getBoundingClientRect().top
    flushSync(() => language(lang === 'en' ? 'zh-CN' : 'en'))
    if (anchor && offset !== undefined) window.scrollBy(0,anchor.getBoundingClientRect().top - offset)
  }
  async function save() {
    if (!report || !window.confirm(t.confirm)) return
    // Render a clean snapshot, excluding page mutations and transient clipboard state.
    const container = document.createElement('div')
    const root = createRoot(container)
    try {
      flushSync(() => root.render(report))
      const html = await standalone(container.innerHTML,css,lang)
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([html],{type:'text/html'}))
      link.download = '16Vibes-' + lang + '.html'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href),30000)
    } catch { window.alert(t.failed) } finally { root.unmount() }
  }
  if (view === 'done' || view === 'lost') return <main><section><h2>16Vibes</h2><p>{t[view]}</p></section></main>
  const p = reply.progress
  const canSave = sample || reply.report?.status === 'coverage'
  return <>
    <header><button className="brand" onClick={() => reset('home')}><i/>16Vibes</button>
      <nav>{view !== 'home' && <button onClick={() => reset('home')}>{t.home}</button>}
        <button onClick={changeLanguage}>{lang === 'en' ? '简体中文' : 'English'}</button>
        <button onClick={async () => { await request({ action:'exit' }); key = ''; move('done') }}>{t.exit} ↗</button></nav>
    </header>
    {warn && <button className="warn" onClick={() => request({action:'touch'})}>{t.idle}</button>}
    {view === 'home' && <main><div className="hero">
      <div className="pitch"><div className="eyebrow"><i className="dot"/>{t.local}</div>
        <h1>{t.title}<br/><em>{t.subtitle}</em></h1><p>{t.intro}</p>
        <div className="actions"><button className="primary" onClick={() => move('demo')}>{t.demo} →</button>
          <button onClick={() => move('scope')}>{t.personal}</button></div>
        <small>{t.experiment}</small>
      </div><div className="cast"><Character code="PCDS"/><Character code="VTBA"/><Character code="PTDS"/></div>
    </div>
    <div className="steps">{axesCopy[lang].map((a,i) => <div className={'color'+i} key={i}><b>0{i+1}</b><h3>{a[1]} / {a[2]}</h3><small>{a[0]}</small></div>)}</div>
    <footer>{t.safe}</footer></main>}
    {view === 'scope' && <Scope lang={lang} initial={reply} request={request} advance={r => move('job',r)}/>}
    {view === 'job' && p && <main className="working"><Character code="PCDS"/><h2 role="status">{t[p.stage]} {'file' in p && p.file + ' / ' + p.total}</h2>
      <button onClick={() => request({action:'cancel'})}>{t.cancel}</button></main>}
    {(view === 'result' || sample) && <><div className="toolbar">
      {sample ? <><label>{t.sample}<select value={demo} onChange={e => { choose(e.target.value as Demo); window.scrollTo(0,0) }}>
        {demos.map(d => <option value={d} key={d}>{d === 'gap' ? t.gapCase : t[d]}</option>)}</select></label>
        <button onClick={() => reset('scope')}>{t.personal}</button></> : <>
        <button onClick={edit}>{t.adjust}</button><button onClick={edit}>{t.rerun}</button>
        <button onClick={() => reset('demo')}>{t.demo}</button></>}
      {canSave && <button className="primary" onClick={save}>{t.save} ↓</button>}
    </div>
    {report ?? <p role="alert">{t.failed}</p>}</>}
  </>
}
createRoot(document.getElementById('root')!).render(<App/>)
