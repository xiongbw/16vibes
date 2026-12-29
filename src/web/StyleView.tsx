import type { StyleReport } from '../analysis/style.js'
import type { Language } from '../report/copy.js'
import { dimensions } from '../scoring/style.js'
import { Character, roles } from './Character.js'
import { observations, reading, styleAxes, styleLines, styleNames, styleText } from './styleCopy.js'
import { words } from './words.js'

export function StyleView({ data, lang, edit }: { data: StyleReport; lang: Language; edit?: () => void }) {
  const t = styleText[lang], copy = reading[lang]
  const { code, sessions, sources, blocked } = data
  const clients = (['claude','codex'] as const).filter(key => sources[key].selected)
  const labels = { claude:'Claude Code', codex:'Codex' }
  const withheld = sources.claude.withheld + sources.codex.withheld
  const key = code as keyof typeof styleNames
  const language = lang === 'en' ? 0 : 1
  const name = styleNames[key]?.[language]
  const portrait = roles[Object.keys(styleNames).indexOf(code)]
  const single = sessions > 0 && sources.claude.single + sources.codex.single === sessions
  const cards = data.axes.map(({pole,left,right,conflict},i) => {
    const [title,a,b,rule] = styleAxes[lang][i]!
    const [x,y] = dimensions[i]!
    const fact = observations[pole as keyof typeof observations]
    const votes = pole === x ? left : right
    const reason = conflict ? t.conflict : left+right < data.minimumClear
      ? t.required+' · '+data.minimumClear : t.split
    return { title,a,b,rule,pole,left,right,reason,votes,i,
      tag:fact?.[2*language], detail:fact?.[2*language+1],
      label:pole === x ? a : pole === y ? b : t.unknown }
  })
  const known = cards.filter(c => c.tag)
  const tags = name ? known : known.slice(1)
  const tip = code.includes('T') ? copy.tools : code.includes('B') ? copy.back :
    code.includes('F') ? copy.front : code.includes('L') ? copy.long :
    code.includes('S') ? copy.short : code.includes('D') ? copy.dialogue : undefined
  return <main id="report" className="style-report">
    {!edit && <div className="ribbon">{words(lang).sample}</div>}
    <section className={name ? 'reveal full' : 'reveal'}>
      <div>
        <div className="eyebrow">{t.title}</div>
        {blocked ? <p role="alert">{t.blocked}</p> : <>
          <h1>{!!sessions && <span>{code}<br/></span>}{name ?? (sessions ? known[0]?.tag ?? copy.partial : t.empty)}</h1>
          {!!sessions && <p className="style-line">{name ? styleLines[key][language] :
            single ? copy.one : known[0] ? copy.support(known[0].votes,sessions)+' · '+known[0].detail : copy.noTrend(sessions,cards[0]!.left,cards[0]!.right)}</p>}
          {!!tags.length && <div className="tags">{tags.map(c =>
            <span className={'color'+c.i} key={c.pole}>{c.tag}</span>)}</div>}
          <small>{t.sessions} · {sessions}
            {clients.map(k => <span key={k}>　{labels[k]} · {sources[k].contributing}</span>)}
          </small>
          <details key={sessions ? 'result' : 'empty'} open={!sessions}>
            <summary>{t.details}{!!withheld && <> · {t.withheld} {withheld}</>}</summary>
            {clients.map(k => {
              const c = sources[k]
              return <p key={k}><strong>{labels[k]}</strong> · {t.selected} {c.selected}<br/>
                {t.sessions} {c.contributing}
                {!!c.single && <> · {t.single} {c.single}</>}
                {!!c.withheld && <><br/>{t.withheld} {c.withheld}</>}
                {!!c.duplicate && <><br/>{t.duplicate} {c.duplicate}</>}
                {!!c.empty && <><br/>{t.emptyFile} {c.empty}</>}
                {!!c.outside && <small>{t.outside} · {c.outside}</small>}
                {!!c.subagent && <small>{t.subagent} · {c.subagent}</small>}
              </p>
            })}
            {!!withheld && <small>{t.note}</small>}
          </details>
          <small>{t.caveat}</small>
        </>}
        {edit && <button onClick={() => edit()}>{words(lang).adjust}</button>}
      </div>
      {portrait && <div className="portrait"><Character code={portrait}/></div>}
    </section>
    {!!sessions && <section><h2>{copy.basis}</h2>
      <div className="grid">{cards.map(({title,a,b,rule,pole,label,detail,left,right,reason,votes},i) =>
        <article key={title} className={'color'+i}>
          <div className="eyebrow">{title}</div>
          <h3>{pole} · {label}</h3>
          {detail ? <><strong>{copy.support(votes,sessions)}</strong><p>{detail}</p></> : <p className="notice">{reason}</p>}
          <details>
            <summary>{copy.evidence}</summary>
            <div className="style-votes" aria-hidden="true">
              <i style={{flex:left}}/><i style={{flex:right}}/><i style={{flex:sessions-left-right}}/>
            </div>
            <div className="split" aria-label={t.votes}><span>{a} · {left}</span><span>{b} · {right}</span>
              <span>{t.unknown} · {sessions-left-right}</span></div>
            <small>{rule}</small>
          </details>
        </article>
      )}</div>
      {tip && <aside className="style-tip"><strong>{copy.tip}</strong><p>{tip}</p></aside>}
      <details><summary>{copy.rules}</summary><p>{t.rules}</p></details>
    </section>}
  </main>
}
