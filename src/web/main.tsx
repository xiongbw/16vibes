import { Highlights } from './Highlights.js'
import { flushSync } from 'react-dom'
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { Language } from '../report/copy.js'
import { demo, samples } from '../analysis/demo.js'
import { scoreSample } from '../report/example.js'
import type { Action, Reply } from '../local/session.js'
import { SampleReport, Coverage } from './Report.js'
import { StyleView } from './StyleView.js'
import { styleAxes } from './styleCopy.js'
import { words } from './words.js'
import { Character } from './Character.js'
import { CheckProgress } from './CheckProgress.js'
import { Scope } from './Scope.js'
import { clipboard, standalone } from './export.js'
import css from './style.css?inline'

const style = document.createElement('style')
style.textContent = css
document.head.append(style)
let key = location.hash.slice(1)
history.replaceState(null, '', '/')
// Reopening the launch link in the same tab can be a fragment-only navigation.
window.addEventListener('hashchange', () => {
  if (!/^#[a-f0-9]{64}$/.test(location.hash)) return
  if (!key) location.reload()
  else history.replaceState(null, '', '/')
})
const initialLang = navigator.language.startsWith('zh') ? 'zh-CN' : 'en'
clipboard()
type View = 'home' | 'demo' | 'scope' | 'job' | 'result' | 'lost' | 'done'

function App() {
  const [lang, language] = useState<Language>(initialLang)
  const [view, show] = useState<View>('home')
  const [mode, setMode] = useState<'style'|'highlights'|'coverage'>('coverage')
  const highlights = mode === 'highlights'
  const [reply, set] = useState<Reply>({})
  const [index, choose] = useState(0)
  const [sample, finish] = useState<ReturnType<typeof scoreSample> | null>(null)
  const [phase, step] = useState<'sampleEvidence' | 'scoring' | 'sampleFailed'>('sampleEvidence')
  const [warn, warning] = useState(false)
  const t = words(lang)
  function analyzeSample(id: number) {
    if (view === 'demo' && id === index && sample) return
    choose(id)
    finish(null)
    step('sampleEvidence')
    move('demo')
  }
  useEffect(() => {
    if (view !== 'demo') return
    const input = samples[index]!
    // Yield to painting between the actual stages. Leaving cancels pending work.
    let frame = requestAnimationFrame(() => {
      try {
        const resolved = demo(input)
        step('scoring')
        frame = requestAnimationFrame(() => {
          try { finish(scoreSample(resolved)) }
          catch { step('sampleFailed') }
        })
      } catch { step('sampleFailed') }
    })
    return () => cancelAnimationFrame(frame)
  }, [view,index])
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
    if (next !== 'demo') finish(null)
    if (next === 'home') setMode('coverage')
    if (result.report) setMode(result.report.status === 'style' || result.report.status === 'highlights' ? result.report.status : 'coverage')
    set(result); show(next); window.scrollTo(0,0)
  }
  async function exit() {
    const reply = await request({ action:'exit' })
    if (reply.error) return
    key = ''
    move('done')
  }
  async function reset(next: View) {
    const r = await request({action:'home'})
    if (!r.error) move(next)
  }
  async function edit(focusDates = false) {
    const r = await request({action:'edit'})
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
    reply.report?.status === 'style' ? <StyleView data={reply.report} lang={lang} edit={edit}/> :
    reply.report?.status === 'highlights' ? <Highlights data={reply.report} lang={lang} edit={edit}/> :
    reply.report ? <Coverage data={reply.report} lang={lang} edit={edit}/> : null
  function changeLanguage() {
    const anchor = [...document.querySelectorAll('#report section, #report article, #report .audit')].reverse()
      .find(el => el.getBoundingClientRect().top < 90)
    const offset = anchor?.getBoundingClientRect().top
    flushSync(() => language(lang === 'en' ? 'zh-CN' : 'en'))
    if (anchor && offset !== undefined) window.scrollBy(0,anchor.getBoundingClientRect().top - offset)
  }
  async function save() {
    if (!sample || !report || !window.confirm(t.confirm)) return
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
    {view === 'scope' && <Scope styleMode={mode === 'style'} highlights={highlights} lang={lang} initial={reply} request={request} advance={r => move('job',r)}/>}
    {view === 'job' && p && <CheckProgress highlights={highlights} progress={p} lang={lang} cancel={() => request({action:'cancel'})}/>}
    {view === 'demo' && !sample && <main className="working">
      <div className="eyebrow">{t.sample} {index+1} / {samples.length}</div>
      <h2 role={phase === 'sampleFailed' ? 'alert' : 'status'}>{t[phase]}</h2>
      {phase !== 'sampleFailed' && <progress aria-label={t[phase]}/>}
    </main>}
    {sample && <><div className="toolbar">
      <label>{t.sample} <select value={index} onChange={e => analyzeSample(Number(e.target.value))}>
        {samples.map((_,i) => <option value={i} key={i}>{i+1} / {samples.length}</option>)}</select></label>
      <button onClick={() => analyzeSample((index+1) % samples.length)}>{t.another} →</button>
      <button className="primary" onClick={save}>{t.save} ↓</button>
    </div>{report}</>}
    {view === 'result' && (report ?? <><p role="alert">{t.failed}</p>
      <div className="toolbar"><button onClick={() => edit()}>{t.adjust}</button></div></>)}
  </>
}
createRoot(document.getElementById('root')!).render(<App/>)
