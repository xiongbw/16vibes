import { useEffect, useState } from 'react'
import { cardDomain, drawComic } from './comic.js'
import type { Language } from '../report/copy.js'
import { styleNames } from './styleCopy.js'
import { captions, jokes, shareText, type StyleCode } from './shareCopy.js'

type Card = { code: StyleCode; lang: Language; sample: boolean }

async function draw({code,lang,sample}: Card) {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const c = canvas.getContext('2d')!
  await drawComic(c,code,lang,sample)
  const url = canvas.toDataURL('image/png')
  return url.startsWith('data:image/png;base64,') ? url : ''
}

function Preview({code,lang,sample}: Card) {
  const [png,setPng] = useState<string>()
  const t = shareText[lang]
  useEffect(() => {
    let active = true
    const timer = setTimeout(() => {
      draw({code,lang,sample}).catch(() => '').then(url => { if (active) setPng(url) })
    },0)
    return () => { active = false; clearTimeout(timer) }
  },[code,lang,sample])
  if (png === undefined) return <p role="status">…</p>
  if (!png) return <p role="alert">{t.failed}</p>
  return <div className="share-preview">
    <img src={png} alt={[sample ? t.sample : '',code,styleNames[code][lang==='en'?0:1],
      ...jokes[code][lang==='en'?0:1],
      ...captions[code][lang==='en'?0:1].slice(0,2),t.scope,cardDomain].join(' ')}/>
    <a href={png} download={'16Vibes-'+(sample?'sample-':'')+code+'.png'}>{t.save}</a>
  </div>
}

export function ShareCard(props: Card) {
  const [open,setOpen] = useState(false)
  return <details onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>{shareText[props.lang].preview}</summary>
    {open && <Preview key={props.lang} {...props}/>}
  </details>
}
