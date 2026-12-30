import type { Language } from '../report/copy.js'
import { captions, type StyleCode, jokes, shareText } from './shareCopy.js'
import { styleNames } from './styleCopy.js'
import { artwork } from './artwork.js'

export const cardDomain = '16vibes.com'

export async function drawComic(c: CanvasRenderingContext2D, code: StyleCode, lang: Language, sample: boolean) {
  const image = new Image()
  image.src = (await artwork[code].scene()).default
  await image.decode()
  const ink = '#100e16', red = '#d41212'
  const t = shareText[lang], [cue,stamp,highlight] = captions[code][lang==='en'?0:1]
  const [lead,punch] = jokes[code][lang==='en'?0:1]
  const english = lang === 'en'
  function label(value: string,x: number,y: number,size: number,width: number,color=ink,weight=0) {
    c.font = '900 '+size+'px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif'
    c.fillStyle = c.strokeStyle = color
    if (weight && !english) {
      c.lineWidth = weight * 0.55
      c.strokeText(value,x,y,width)
    }
    c.fillText(value,x,y,width)
  }
  const wash = c.createRadialGradient(540,720,90,540,720,895)
  wash.addColorStop(0,'#fffac2')
  wash.addColorStop(1,'#ffed76')
  c.fillStyle = wash
  c.fillRect(0,0,1080,1350)
  c.fillStyle = '#ffaf37'
  for (let y=0;y<1360;y+=12) {
    for (let x=y%24/2;x<=1080;x+=12) {
      const edge = Math.min(x,1080-x)
      const r = Math.max(5-Math.hypot(edge,(y-690)*0.55)/46,
        5-Math.hypot(edge,1350-y)/44,5-Math.hypot(x-740,y*2)/44)
      if (r>0) {
        c.beginPath()
        c.arc(x,y,r,0,Math.PI*2)
        c.fill()
      }
    }
  }
  for (const [i,color] of ['#8442e8','#2466ed','#ff8800','#00b581'].entries()) {
    c.save()
    c.translate(55+i%2*36,38+Math.floor(i/2)*36)
    c.rotate(Math.PI/4)
    c.fillStyle = color
    c.fillRect(-16,-16,32,32)
    c.restore()
  }
  label('16Vibes',119,81,66,306,ink,2)
  label(cardDomain,451,79,35,233,ink,1)
  c.textAlign = 'right'
  label(sample ? t.sample+' / ROAST' : 'ROAST',1040,75,41,500,ink,1)
  c.textAlign = 'center'
  c.save()
  c.translate(540,232)
  c.rotate(-0.036)
  c.transform(1,0,-0.085,1,0,0)
  label(lead,0,0,english?118:135,993,ink,9)
  const prefix = punch.slice(0,-highlight.length).trimEnd()
  const size = english ? 109 : 141
  c.font = '900 '+size+'px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif'
  const left = Math.min(c.measureText(prefix).width,english?568:524)
  const right = Math.min(c.measureText(highlight).width,english?418:471)
  const gap = english ? 22 : 8
  label(prefix,-(right+gap)/2,149,size,left,ink,9)
  label(highlight,(left+gap)/2,149,english?109:146,right,red,9)
  c.fillStyle = red
  c.translate((left+gap)/2-right/2,english?-6:0)
  c.scale(right/467,1)
  c.fill(new Path2D('M40 180 Q259 146 467 175 L460 189 Q250 169 40 199Z'))
  c.restore()
  c.fillStyle = '#eaa43c'
  c.beginPath()
  c.ellipse(code === 'LFET' ? 522 : 443,1104,code === 'LFET' ? 484 : 398,23,0,0,Math.PI*2)
  c.fill()
  c.fillStyle = ink
  c.fill(new Path2D('M56 629L194 709L50 651Z M90 583L204 687L105 584Z M171 604L219 672L184 602Z M943 851L1041 793L1046 811Z M951 861L1033 850L1031 865Z'))
  c.save()
  if (code === 'LFET') {
    c.drawImage(image,21,414,1080,720)
  } else {
    // Leave the right column clear for dialogue, including tall props.
    const scale = Math.min(710/image.naturalWidth,680/image.naturalHeight)
    const w = scale*image.naturalWidth, h = scale*image.naturalHeight
    c.drawImage(image,443-w/2,1112-h,w,h)
    c.translate(229,96)
    c.scale(0.79,0.84)
  }
  const bubble = new Path2D('M670 567 C560 463 729 408 898 435 C1116 465 1083 617 853 609 Q761 609 708 591 L602 627Z')
  c.fillStyle = '#fffefa'
  c.fill(bubble)
  c.strokeStyle = ink
  c.lineWidth = 7
  c.stroke(bubble)
  label(cue,836,544,63,351,ink,4)
  c.save()
  c.translate(code === 'LFET' ? 927 : 876,693)
  c.scale(0.84,0.91)
  c.rotate(-0.24)
  c.strokeStyle = red
  c.lineWidth = 8
  c.strokeRect(-144,-50,288,100)
  c.setLineDash([7,5])
  c.lineWidth = 2
  c.strokeRect(-136,-42,272,84)
  c.setLineDash([])
  label(stamp,0,22,58,244,red,3)
  c.restore()
  c.restore()
  const [en,zh] = styleNames[code]
  label(code+' · '+(lang==='en'?en:zh+' / '+en),540,1220,english?79:67,992,ink,3)
  label(t.scope,540,1300,39,710,ink,1)
  c.fillStyle = ink
  c.fillRect(72,1283,94,5)
  c.fillRect(914,1283,94,5)
}
