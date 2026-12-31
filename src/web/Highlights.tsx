import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { Highlight, HighlightsReport } from '../highlights/index.js'
import type { Language } from '../report/copy.js'
import { isDaily, reelWords, story } from './highlightCopy.js'
import { words } from './words.js'

function Illustration({ card, lang }: { card: Highlight; lang: Language }) {
  if ('pattern' in card) {
    const p = card.pattern
    return <div className="motif">{[p,[card.peak,...p.slice(1)],p].map((row,i) =>
      <div key={i}>{row.map((n,j) => <span key={j}>{n}</span>)}</div>)}</div>
  }
  if ('counts' in card || card.kind === 'reverse' || card.kind === 'balance') return null
  if (card.kind === 'catch') return <div className="beat practice" aria-hidden="true">
    {[1,2,3,4].map(i => <span key={i}><i className="U"/><i className="A"/></span>)}
  </div>
  if ('trace' in card || 'count' in card) {
    const beats = 'trace' in card ? [...card.trace] : Array<string>(Math.min(card.count,32)).fill('bar')
    return <div className="beat" aria-hidden="true">{beats.map((k,i) => <i key={i} className={k}/>)}</div>
  }
  if (isDaily(card)) return null
  const label = reelWords[lang].input
  return <div className={'strip '+card.kind} aria-hidden="true"><div>{label}</div><div>AI</div><div>{label}</div></div>
}

function Take({ card, lang, number }: { card: Highlight; lang: Language; number: number }) {
  const en = lang === 'en', t = reelWords[lang]
  const [title,...lines] = story(card,en)
  const why = lines.pop()
  return <article>
    <div className="eyebrow">{t.take}0{number}{!en && ' 幕'}</div>
    <h2>{title}</h2>
    <Illustration card={card} lang={lang}/>
    {lines.map((line,i) => {
      const n = 'counts' in card ? card.counts[i] : undefined
      return <div key={i}>
        {i === lines.length-1 ? <b>{line}</b> : <p>{line}</p>}
        {n !== undefined && <div className="trips">{n}{en ? n === 1 ? ' trip' : ' trips' : ' 趟'}
          <span aria-hidden="true">{Array.from({length:n},(_,j) => <i key={j}/>)}</span>
        </div>}
      </div>
    })}
    <details><summary>{t.evidence}</summary><p>{why}</p><small>{t.note}</small></details>
  </article>
}

export function Highlights({ data, lang, edit }: {
  data: HighlightsReport; lang: Language; edit: (dates?: boolean) => void
}) {
  const [extra, change] = useState(false)
  const section = useRef<HTMLElement>(null)
  const t = reelWords[lang], cards = extra ? data.more : data.cards
  const { state, gap } = data
  return <main id="report" className="highlights">
    <div className="eyebrow">{t.label}</div>
    <h1>{t.title}</h1>
    {state === 'partial' && <p className="notice" role="status">
      {t[gap ?? 'history']} {cards.length ? t.partial : t[data.quietReason ?? 'none']}
    </p>}
    {state === 'empty' && <p role="status">{t.empty}</p>}
    {(state === 'limit' || state === 'incomplete') && <p role="alert">{t[state]}</p>}
    <section ref={section} tabIndex={-1}>
      {state === 'complete' && !cards.length && <article><h2>{t.quiet}</h2><p>{t.quietNote}</p></article>}
      {cards.map((card,i) => <Take key={card.kind} card={card} lang={lang} number={i+1}/>)}
    </section>
    <div className="actions">
      {!!data.more.length && <button className="primary" onClick={() => {
        flushSync(() => change(!extra))
        section.current?.focus()
        section.current?.scrollIntoView()
      }}>{extra ? t.back : t.more}</button>}
      <button onClick={() => edit(state === 'empty')}>{state === 'empty' ? t.dates : words(lang).adjust}</button>
    </div>
  </main>
}
