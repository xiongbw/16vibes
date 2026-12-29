import type { StyleReport } from '../analysis/style.js'
import type { Language } from '../report/copy.js'
import { dimensions } from '../scoring/style.js'
import { Character, roles } from './Character.js'
import { styleAxes, styleNames, styleText } from './styleCopy.js'
import { words } from './words.js'

export function StyleView({ data, lang, edit }: { data: StyleReport; lang: Language; edit?: () => void }) {
  const t = styleText[lang]
  const { code, sessions, sources, blocked } = data
  const clients = (['claude','codex'] as const).filter(key => sources[key].selected)
  const labels = { claude:'Claude Code', codex:'Codex' }
  const withheld = sources.claude.withheld + sources.codex.withheld
  const name = styleNames[code as keyof typeof styleNames]?.[lang === 'en' ? 0 : 1]
  const portrait = roles[Object.keys(styleNames).indexOf(code)]
  return <main id="report">
    {!edit && <div className="ribbon">{words(lang).sample}</div>}
    <section className={name ? 'reveal full' : 'reveal'}>
      <div>
        <div className="eyebrow">{t.title}</div>
        {blocked ? <p role="alert">{t.blocked}</p> : <>
          <h1>{!!sessions && <span>{code}<br/></span>}{name ?? (sessions ? t.open : t.empty)}</h1>
          {!!sessions && data.axes.map(({pole,left,right,conflict},i) => {
            if (pole !== '?') return null
            const [title,a,b] = styleAxes[lang][i]!
            return <p key={title}>{title} · {a} {left} / {b} {right} / {t.unknown} {sessions-left-right}
              <br/>{conflict ? t.conflict : left+right < data.minimumClear
                ? t.required+' · '+data.minimumClear : t.split}</p>
          })}
          <div className="tags"><span>{t.sessions} · {sessions}</span>
            {clients.map(key => <span key={key}>{labels[key]} · {sources[key].contributing}</span>)}
          </div>
          {clients.map(key => {
            const c = sources[key]
            if (!c.outside && !c.subagent && !c.single) return null
            return <p key={key}><small><strong>{labels[key]}</strong>
              {!!c.outside && <><br/>{t.outside} · {c.outside}</>}
              {!!c.subagent && <><br/>{t.subagent} · {c.subagent}</>}
              {!!c.single && <><br/>{t.single} · {c.single}</>}
            </small></p>
          })}
          <details>
            <summary>{t.details}{!!withheld && <> · {t.withheld} {withheld}</>}</summary>
            {clients.map(key => {
              const c = sources[key]
              return <p key={key}><strong>{labels[key]}</strong> · {t.selected} {c.selected}<br/>
                {t.sessions} {c.contributing} · {t.withheld} {c.withheld} · {t.emptyFile} {c.empty} · {t.duplicate} {c.duplicate}</p>
            })}
            <small>{t.note}</small>
          </details>
          <p>{t.caveat}</p>
        </>}
        {edit && <button onClick={() => edit()}>{words(lang).adjust}</button>}
      </div>
      {portrait && <div className="portrait"><Character code={portrait}/></div>}
    </section>
    {!!sessions && <section><h2>{t.basis}</h2><p>{t.rules}</p>
      <div className="grid">{data.axes.map(({ pole,left,right,conflict },i) => {
        const [title,a,b,rule] = styleAxes[lang][i]!
        const [x,y] = dimensions[i]!
        return <article key={title} className={'color'+i}>
          <div className="eyebrow">{title}</div>
          <h3>{pole} · {pole === x ? a : pole === y ? b : t.unknown}</h3>
          <div className="tags" aria-label={t.votes}><span>{a} · {left}</span><span>{b} · {right}</span>
            <span>{t.unknown} · {sessions-left-right}</span></div>
          {conflict && <p className="notice">{t.conflict}</p>}
          <small>{rule}</small>
        </article>
      })}</div>
    </section>}
  </main>
}
