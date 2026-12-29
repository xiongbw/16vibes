import type { StyleReport } from '../analysis/style.js'
import type { Language } from '../report/copy.js'
import { dimensions } from '../scoring/style.js'
import { Character, stylePortrait } from './Character.js'
import { observations, prompts, reading, styleAxes, styleLines, styleNames, styleText } from './styleCopy.js'
import { ShareCard } from './ShareCard.js'
import { words } from './words.js'

type StyleProps = {
  data: StyleReport
  lang: Language
  live?: boolean
  edit?: () => void
  portraits?: Partial<Record<keyof typeof styleNames,string>>
}

export function StyleView({ data, lang, edit, live = false, portraits }: StyleProps) {
  const t = styleText[lang], copy = reading[lang]
  const ui = words(lang)
  const { code, sessions, sources, blocked } = data
  const clients = (['claude','codex'] as const).filter(key => sources[key].selected)
  const labels = { claude:'Claude Code', codex:'Codex' }
  const withheld = sources.claude.withheld + sources.codex.withheld
  const key = code as keyof typeof styleNames
  const language = lang === 'en' ? 0 : 1
  const name = styleNames[key]?.[language]
  const portrait = stylePortrait(code)
  const illustration = portraits?.[key]
  const single = sessions > 0 && sources.claude.single + sources.codex.single === sessions
  const cards = data.axes.map(({pole,left,right,conflict},i) => {
    const [title,a,b,rule] = styleAxes[lang][i]!
    const [x,y] = dimensions[i]!
    const fact = observations[pole as keyof typeof observations]
    const reason = conflict ? t.conflict : left+right < data.minimumClear
      ? t.required+' · '+data.minimumClear : t.split
    return { title,a,b,rule,pole,left,right,reason,i,
      tag:fact?.[2*language], detail:fact?.[2*language+1],
      label:pole === x ? a : pole === y ? b : t.unknown }
  })
  const known = cards.filter(c => c.tag)
  const tags = name ? known : known.slice(1)
  const tips = (['T','B','F','L','S','D','E','V'] as const)
    .filter(pole => code.includes(pole)).slice(0,2)
  return <main id="report" className="style-report">
    {!edit && <div className="ribbon">{ui.sample}</div>}
    <section className={name ? 'reveal full' : 'reveal'}>
      <div>
        <div className="eyebrow">{t.title}</div>
        {blocked ? <p role="alert">{data.changed ? t.changed : t.blocked}</p> : <>
          <h1>{!!sessions && <span>{code}<br/></span>}{name ?? (sessions ? known[0]?.tag ?? copy.partial : t.empty)}</h1>
          {!!sessions && <p className="style-line">{name ? styleLines[key][language] :
            single ? copy.one : known[0]?.detail ?? copy.noTrend}</p>}
          {!!tags.length && <div className="tags">{tags.map(c =>
            <span className={'color'+c.i} key={c.pole}>{c.tag}</span>)}</div>}
        </>}
      </div>
      {portrait && <div className="portrait">
        {illustration
          ? <img className="character" data-role={code.toLowerCase()} src={illustration} alt=""/>
          : <Character code={portrait}/>}
      </div>}
    </section>
    {!!sessions && <section><h2>{copy.basis}</h2>
      <div className="grid">{cards.map(({title,a,b,rule,pole,label,detail,left,right,reason},i) =>
        <article key={title} className={'color'+i}>
          <div className="eyebrow">{title}</div>
          <h3>{pole} · {label}</h3>
          <div className="split"><b>{a}</b><b>{b}</b></div>
          <div className={detail ? 'track' : 'track empty'} aria-hidden="true">
            {detail && <i style={{left:100*right/(left+right)+'%'}}/>}
          </div>
          <p className={detail ? undefined : 'notice'}>{detail ?? reason}</p>
          <details>
            <summary>{copy.evidence}</summary>
            <div className="split" aria-label={t.votes}><span>{a} · {left}</span><span>{b} · {right}</span>
              <span>{t.unknown} · {sessions-left-right}</span></div>
            <small>{rule}</small>
            {detail && <small>{copy.scale}</small>}
          </details>
        </article>
      )}</div>
    </section>}
    {!!tips.length && <section className="style-tip">
      <h2>{copy.tip}</h2>
      <div className="grid">{tips.map(pole => {
        const [scene,prompt] = prompts[lang][pole]
        return <article key={lang+pole}>
          <h3>{scene}</h3>
          <div className="prompt">
            <p>{prompt}</p>
            <button type="button" data-copy="" data-success={ui.copied} data-failure={ui.manual}>{ui.copyBtn}</button>
          </div>
        </article>
      })}</div>
    </section>}
    <div className="style-meta">
      {live && !blocked && sessions > 0 && name && portrait &&
        <ShareCard key={lang+code+String(!edit)} code={key} lang={lang} sample={!edit}/>}
      {!!sessions && <details><summary>{copy.rules}</summary><p>{t.rules}</p></details>}
      {!blocked && <details key={sessions ? 'result' : 'empty'} open={!sessions}>
        <summary>{t.details}{!!withheld && <> · {t.withheld} {withheld}</>}</summary>
        <small>{t.sessions} · {sessions}
          {clients.map(k => <span key={k}>　{labels[k]} · {sources[k].contributing}</span>)}
        </small>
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
        <small>{t.caveat}</small>
      </details>}
      {edit && <button onClick={() => edit()}>{ui.adjust}</button>}
    </div>
  </main>
}
