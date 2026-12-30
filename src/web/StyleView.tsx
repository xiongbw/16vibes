import type { StyleReport } from '../analysis/style.js'
import type { Language } from '../report/copy.js'
import { dimensions } from '../scoring/style.js'
import { Character, stylePortrait } from './Character.js'
import { diagnosticLabels, observations, prompts, reading, styleAxes, styleLines, styleNames, styleText } from './styleCopy.js'
import { ShareCard } from './ShareCard.js'
import { words } from './words.js'

const totals = ['candidates','participating','eligible','used','pairs','short','opaque','incomplete','sparse'] as const
const coverageKeys = [...totals,
  'distributionShort','distributionLength','distributionRatio','distributionOther',
  'missingCall','missingResult','windowPair','ambiguousPair',
  'opaqueSearch','opaqueCompletion','opaqueBlock','opaqueUndated'] as const

type StyleProps = {
  data: StyleReport
  lang: Language
  live?: boolean
  edit?: () => void
  rescan?: () => void
  portraits?: Partial<Record<keyof typeof styleNames,string>>
}

export function styleCandidates(data: StyleReport) {
  const i = data.code.indexOf('?')
  if (data.blocked || i < 0 || i !== data.code.lastIndexOf('?')) return []
  const axis = data.axes[i]!
  // An unresolved vote with sufficient coverage and no veto is a split.
  if (axis.conflict || axis.left + axis.right < data.minimumClear) return []
  return dimensions[i]!.map(pole => data.code.replace('?',pole) as keyof typeof styleNames)
}

export function StyleView({ data, lang, edit, rescan, live = false, portraits }: StyleProps) {
  const t = styleText[lang], copy = reading[lang]
  const ui = words(lang)
  const { code, sessions, sources, blocked } = data
  const recheck = blocked && data.changed ? rescan : undefined
  const clients = (['claude','codex'] as const).filter(key => sources[key].selected)
  const labels = { claude:'Claude Code', codex:'Codex' }
  const withheld = sources.claude.withheld + sources.codex.withheld
  const failed = withheld > 0 && !sessions && !clients.some(k => sources[k].empty)
  const low = sessions < data.minimumClear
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
    const reason = conflict ? t.conflict : left+right >= data.minimumClear ? t.split : undefined
    return { title,a,b,rule,pole,left,right,reason,i,
      tag:fact?.[2*language], detail:fact?.[2*language+1],
      label:pole === x ? a : pole === y ? b : t.unknown }
  })
  const known = cards.filter(c => c.tag)
  const candidates = styleCandidates(data)
  const split = candidates.length ? cards[code.indexOf('?')] : undefined
  const headline = split ? t.two : name ?? (sessions ? known[0]?.tag ?? (low ? t.insufficient : t.unresolved)
    : failed ? t.failed : t.empty)
  const tags = name || split ? known : known.slice(1)
  const tips = (['T','B','F','L','S','D','E','V'] as const)
    .filter(pole => code.includes(pole)).slice(0,2)
  return <main id="report" className="style-report">
    {!edit && <div className="ribbon">{ui.sample}</div>}
    <section className={name ? 'reveal full' : 'reveal'}>
      <div>
        <div className="eyebrow">{t.title}</div>
        {blocked ? <>
          <p role="alert">{data.changed ? t.changed.replace('{n}',String(data.changedCount)) : t.blocked}</p>
          {recheck && <button className="primary" onClick={recheck}>{t.rescan}</button>}
        </> : <>
          <h1>{!!known.length && <span>{code}<br/></span>}{headline}</h1>
          {!sessions && <p>{failed ? t.check : t.noInput}</p>}
          {!!sessions && <p className="style-line">{split ? t.between.replace('{axis}',split.title) :
            name ? styleLines[key][language] :
            single ? copy.one : known[0]?.detail ?? copy.noTrend}</p>}
          {!!sessions && !name && !split && <p>{t.sessions} · {sessions}　{t.unlock}
            {cards.some(c => c.left+c.right < data.minimumClear) && <small>{t.expand}</small>}
          </p>}
          {!!tags.length && <div className="tags">{tags.map(c =>
            <span className={'color'+c.i} key={c.pole}>{c.tag}</span>)}</div>}
        </>}
      </div>
      {split && <div className="style-pair">
        {candidates.map((role,index) => {
          const image = portraits?.[role]
          return <article key={role}>
            <div className="portrait">
              {image ? <img className="character" data-role={role.toLowerCase()} src={image} alt=""/>
                : <Character code={stylePortrait(role)!}/>}
            </div>
            <div className="eyebrow">{role} · {index === 0 ? split.a : split.b}</div>
            <h2>{styleNames[role][language]}</h2>
            <p>{styleLines[role][language]}</p>
          </article>
        })}
      </div>}
      {portrait && <div className="portrait">
        {illustration
          ? <img className="character" data-role={code.toLowerCase()} src={illustration} alt=""/>
          : <Character code={portrait}/>}
      </div>}
    </section>
    {!!sessions && <section><h2>{copy.basis}</h2>
      <div className="grid">{cards.map(({title,a,b,rule,pole,label,detail,left,right,reason},i) =>
        <article key={i} className={'color'+i}>
          <div className="eyebrow">{title}</div>
          <h3>{detail ? pole+' · '+label : label}</h3>
          <div className="split"><b>{a}{!detail && ' · '+left}</b><b>{b}{!detail && ' · '+right}</b></div>
          <div className={detail ? 'track' : 'track empty'} aria-hidden="true">
            {detail && <i style={{left:100*right/(left+right)+'%'}}/>}
          </div>
          {!detail && <div className="vote-summary">
            <strong>{t.clear} · {left+right}　{t.unknown} · {sessions-left-right}</strong>
            <small>{t.required} · {data.minimumClear}</small>
            {left+right >= data.minimumClear && <small>{t.agreement} · {Math.ceil(2*(left+right)/3)}</small>}
          </div>}
          {detail ? <p>{detail}</p> : reason && <p className="notice">{reason}</p>}
          <details>
            <summary>{copy.evidence}</summary>
            {detail && <div className="split" aria-label={t.votes}><span>{a} · {left}</span><span>{b} · {right}</span>
              <span>{t.unknown} · {sessions-left-right}</span></div>}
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
        <ShareCard key={code+String(!edit)} code={key} lang={lang} sample={!edit}/>}
      {!!sessions && <details><summary>{copy.rules}</summary><p>{t.rules}</p></details>}
      {!blocked && <details key={sessions ? 'result' : 'empty'}>
        <summary>{t.details}{!!withheld && <> · {t.withheld} {withheld}</>}</summary>
        <small>{t.sessions} · {sessions}
          {clients.map(k => <span key={k}>　{labels[k]} · {sources[k].contributing}</span>)}
        </small>
        {clients.map(k => {
          const c = sources[k]
          const d = data.diagnostics?.[k]
          return <div key={k}><p><strong>{labels[k]}</strong> · {t.selected} {c.selected}<br/>
            {t.sessions} {c.contributing}
            {!!c.single && <> · {t.single} {c.single}</>}
            {!!c.withheld && <><br/>{t.withheld} {c.withheld}</>}
            {(['damaged','unsupported','versions','uncertain','unidentified'] as const).map(reason =>
              c[reason] > 0 && <small key={reason}>{t[reason]} · {c[reason]}</small>)}
            {!!c.duplicate && <><br/>{t.duplicate} {c.duplicate}</>}
            {!!c.empty && <><br/>{t.emptyFile} {c.empty}</>}
            {!!c.outside && <small>{t.outside} · {c.outside}</small>}
            {!!c.subagent && <small>{t.subagent} · {c.subagent}　{diagnosticLabels.subagent[language]}</small>}
          </p>
          {d && <details>
            <summary>{labels[k]} · {diagnosticLabels.details[language]}</summary>
            {coverageKeys.filter(key => d[key] || totals.some(k => k === key))
              .map(key => <small key={key}>{diagnosticLabels[key][language]} · {d[key]}
                {data.impact?.[k][key] && <>　{diagnosticLabels.inputs[language]} · {data.impact[k][key].inputs}</>}
              </small>)}
            <small>{diagnosticLabels.rows[language]}</small>
            {(Object.keys(d) as (keyof typeof d)[])
              .filter(key => !coverageKeys.some(k => k === key) && d[key])
              .sort((a,b) => d[b]-d[a])
              .map(key => {
                const affected = data.impact?.[k][key]
                return <small key={key}>{diagnosticLabels[key][language]} · {d[key]}
                  {affected && <>　{diagnosticLabels.files[language]} · {affected.files}　{diagnosticLabels.inputs[language]} · {affected.inputs}</>}
                </small>
              })}
          </details>}
          </div>
        })}
        {!!withheld && <small>{t.note}</small>}
        <small>{t.caveat}</small>
      </details>}
      {edit && !recheck && <button onClick={() => edit()}>{ui.adjust}</button>}
    </div>
  </main>
}
