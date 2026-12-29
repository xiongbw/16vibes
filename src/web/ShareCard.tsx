import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import type { Language } from '../report/copy.js'
import { Character, stylePortrait } from './Character.js'
import { styleNames } from './styleCopy.js'
import { conductorCopy, jokes, shareText, type StyleCode } from './shareCopy.js'

type Card = { code: StyleCode; lang: Language; sample: boolean }

// Render a fresh, bundled character. Never serialize the visible report or its DOM.
async function artwork(code: StyleCode) {
  const role = stylePortrait(code)
  if (!role) throw new Error('Unknown character')
  const host = document.createElement('div')
  host.hidden = true
  document.body.append(host)
  const root = createRoot(host)
  const image = new Image()
  try {
    flushSync(() => root.render(<Character code={role}/>))
    const svg = host.querySelector('svg')!
    svg.setAttribute('width','680')
    svg.setAttribute('height','840')
    const palette = getComputedStyle(svg)
    for (const key of ['accent','deep','tint']) {
      svg.style.setProperty('--'+key,palette.getPropertyValue('--'+key))
    }
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg))
  } finally { root.unmount(); host.remove() }
  await image.decode()
  return image
}

async function draw({code,lang,sample}: Card) {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const c = canvas.getContext('2d')!
  if (code === 'LFET') {
    const { drawConductor } = await import('./conductor.js')
    await drawConductor(c,lang,sample)
  } else {
    drawClassic(c,await artwork(code),{code,lang,sample})
  }
  const url = canvas.toDataURL('image/png')
  return url.startsWith('data:image/png;base64,') ? url : ''
}

function drawClassic(c: CanvasRenderingContext2D,image: HTMLImageElement,{code,lang,sample}: Card) {
  const ink = '#191524', red = '#cc2317', yellow = '#ffed73'
  const t = shareText[lang], i = lang === 'en' ? 0 : 1
  const [lead,punch] = jokes[code][i]
  function text(value: string,x: number,y: number,size: number,width: number,color = ink) {
    c.fillStyle = color
    c.font = '900 '+size+'px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif'
    c.fillText(value,x,y,width)
  }
  c.fillStyle = yellow
  c.fillRect(0,0,1080,1350)
  for (let y=0;y<1120;y+=20) {
    for (let x=0;x<=1080;x+=20) {
      const r = 7-Math.min(Math.hypot(x,y-900),Math.hypot(1080-x,y-430))/60
      if (r<=0) continue
      c.fillStyle = '#ffad36'
      c.beginPath()
      c.arc(x,y,r,0,2*Math.PI)
      c.fill()
    }
  }
  text('16Vibes',54,84,62,280)
  c.textAlign = 'right'
  text(sample ? t.sample+'  /  ROAST' : 'ROAST',1026,80,40,520)
  c.save()
  c.translate(540,240)
  c.rotate(-0.044)
  c.textAlign = 'center'
  text(lead,0,0,122,980)
  text(punch,0,143,134,980,red)
  c.restore()
  c.fillStyle = '#fff9d6'
  c.beginPath()
  c.arc(540,790,325,0,2*Math.PI)
  c.fill()
  c.drawImage(image,242,402,596,736)
  c.save()
  c.translate(872,950)
  c.rotate(-0.18)
  c.fillStyle = '#fffdf0'
  c.fillRect(-145,-64,290,128)
  c.strokeStyle = red
  c.lineWidth = 8
  c.strokeRect(-136,-55,272,110)
  c.textAlign = 'center'
  text(code,0,30,84,239,red)
  c.restore()
  c.fillStyle = ink
  c.fillRect(0,1130,1080,220)
  c.textAlign = 'center'
  text(styleNames[code][i],540,1245,96,985,yellow)
  text(t.scope,540,1311,36,990,'#fffdf0')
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
      ...(code==='LFET' ? [conductorCopy[lang].cue,conductorCopy[lang].stamp] : []),t.scope].join(' ')}/>
    <a href={png} download={'16Vibes-'+(sample?'sample-':'')+code+'.png'}>{t.save}</a>
  </div>
}

export function ShareCard(props: Card) {
  const [open,setOpen] = useState(false)
  return <details onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>{shareText[props.lang].preview}</summary>
    {open && <Preview {...props}/>}
  </details>
}
