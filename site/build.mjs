import { readFileSync, cpSync, rmSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { en, zh } from './copy.mjs'

const root = dirname(fileURLToPath(import.meta.url))
const media = join(root, 'media')
const out = join(root, 'dist')
const { styleNames, styleLines, styleAxes, dimensions, conductor } =
  JSON.parse(readFileSync(join(media,'catalog.json'),'utf8'))
const codes = Object.keys(styleNames)
const lineup = ['SFED', 'SFET', 'LFET', 'LFVD']
const released = process.env.SITE_RELEASE !== 'prerelease'
const origin = 'https://16vibes.com'
const production = process.env.SITE_PRODUCTION === '1'

// Start clean so a previous build or an unrelated file cannot enter the upload.
rmSync(out, {recursive:true, force:true})
mkdirSync(join(out,'art'), {recursive:true})
mkdirSync(join(out,'samples'))
for (const file of ['style.css','site.js']) cpSync(join(root,file),join(out,file))
cpSync(join(media,'favicon.svg'),join(out,'favicon.svg'))
for (const code of codes) {
  const file = code.toLowerCase() + '.webp'
  cpSync(join(media,'art',file),join(out,'art',file))
}

const paths = {
  arrow: 'M4 12h16m-7-7 7 7-7 7', down:'M5 9l7 7 7-7',
  lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
  menu:'M3 6h18M3 12h18M3 18h18', close:'M5 5l14 14M19 5 5 19',
  copy:'M9 9h12v12H9zM15 5V3H3v12h2', external:'M5 19 19 5M6 5h13v13',
  github:'M9 22v-4c-4 1-4-2-6-2m12 6v-4a3 3 0 0 0-1-2c3-.4 6-1.5 6-6a5 5 0 0 0-1.5-3.5 5 5 0 0 0-.1-3.5 8 8 0 0 0-4 1 12 12 0 0 0-5 0 8 8 0 0 0-4-1 5 5 0 0 0-.1 3.5A5 5 0 0 0 4 10c0 4.5 3 5.6 6 6a3 3 0 0 0-1 2'
}
const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[key]}"/></svg>`
const mark = readFileSync(join(media,'favicon.svg'),'utf8').replace('<svg ', '<svg aria-hidden="true" ')
const brand = `<a class="brand" href="#top">${mark}16Vibes</a>`
const repo = `<a class="git" target="_blank" rel="noopener noreferrer" href="https://github.com/xiongbw/16vibes">${icon('github')}GitHub ${icon('external')}</a>`
const routes = { en:'/en/', 'zh-CN':'/zh/' }

function page(lang, t) {
  const english = lang === 'en'
  const index = english ? 0 : 1
  const name = code => styleNames[code][index]
  const portrait = (code, hero) => `<img src="/art/${code.toLowerCase()}.webp" alt="" ${hero ? 'fetchpriority="high"' : 'loading="lazy"'}>`
  function figure(code, hero) {
    return `<button class="role" data-code="${code}" aria-haspopup="dialog">
      <span class="art">${portrait(code,hero)}</span>
      <strong>${name(code)}</strong><span class="code">${code}</span></button>`
  }
  const steps = t.steps.map(([title,body],i)=>[title, released && i===0 ? t.run : body])
  const command = `<div class="terminal"><span aria-hidden="true">$</span><code>npx 16vibes</code>
    <button class="copy" type="button" aria-live="polite">${icon('copy')}<span>${t.copy}</span><span>${t.copied}</span></button></div>`
  const demo = `<a href="#demo" class="cta">${t.try} ${icon('arrow')}</a>`
  const hero = `<p class="kicker">${t.eyebrow}</p>
    <h1>${t.titleStart} <em>${t.emphasis}<svg aria-hidden="true" viewBox="0 0 240 26" preserveAspectRatio="none"><path d="M4 21Q81 -1 183 6Q155 10 116 20Q171 9 236 16"/></svg></em></h1>`
  const axes = code => [...code].map((letter,i) => {
    const axis = styleAxes[lang][i]
    return `<span class="pole">${letter} · ${axis[dimensions[i][0] === letter ? 1 : 2]}</span>`
  }).join('')
  const url = origin + routes[lang]
  const image = origin + '/samples/' + lang + '-social.png'
  const alt = lineup.map(name).join(' · ')
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t.title}</title>
<meta name="description" content="${t.description}">
<meta name="theme-color" content="#fff9ef">
<meta property="og:type" content="website">
<meta property="og:site_name" content="16Vibes">
<meta property="og:locale" content="${english ? 'en_US':'zh_CN'}">
<meta property="og:title" content="${t.title}">
<meta property="og:description" content="${t.description}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${t.title}">
<meta name="twitter:description" content="${t.description}">
<meta name="twitter:image" content="${image}">
<meta name="twitter:image:alt" content="${alt}">
<meta property="og:locale:alternate" content="${english ? 'zh_CN':'en_US'}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${image}">
<meta property="og:image:type" content="image/png">
<link rel="canonical" href="${url}">
${Object.entries(routes).map(([key,path])=>`<link rel="alternate" hreflang="${key}" href="${origin}${path}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${origin}/en/">
${production ? '' : '<meta name="robots" content="noindex, nofollow">'}
<link rel="icon" href="/favicon.svg">
<link rel="stylesheet" href="/style.css">
<script defer src="/site.js"></script>
</head>
<body id="top" tabindex="-1">
<a class="skip" href="#content">${t.skip}</a>
<header>
  ${brand}
  <nav id="nav" aria-label="${t.nav}">
    <a href="#characters">${t.characters}</a><a href="#how">${t.how}</a>
    <a href="#demo">${t.demo}</a><a href="#faq">${t.faq}</a>
    ${repo}
  </nav>
  <div class="tools">
    <label class="locale-picker">${icon('globe')}
      <select class="language" aria-label="${t.language}">
        <option lang="en" value="${routes.en}"${english ? ' selected' : ''}>English</option>
        <option lang="zh-CN" value="${routes['zh-CN']}"${english ? '' : ' selected'}>简体中文</option>
      </select>
    </label>
    ${repo}
    <button class="menu" aria-controls="nav" aria-expanded="false" aria-label="${t.menu}">${icon('menu')}</button>
  </div>
</header>
<main id="content">
  <section class="hero">
    ${hero}
    <p class="intro">${t.intro}</p>
    <div class="actions">${command}${demo}</div>
    ${released ? '' : `<p class="availability">${t.soon}</p>`}
    <div class="lineup">${lineup.map(code=>figure(code,true)).join('')}</div>
    <a class="next" href="#characters">${t.next} ${icon('down')}</a>
  </section>
  <section id="characters" class="band">
    <div class="wrap">
      <p class="kicker">${t.cast}</p><h2>${t.gallery}</h2><p>${t.galleryIntro}</p>
      <div class="gallery">${codes.map(code=>figure(code,false)).join('')}</div>
    </div>
  </section>
  <section class="wrap" id="how">
    <p class="kicker">${t.start}</p><h2>${t.stepsTitle}</h2>
    <ol>${steps.map(([title,body],i)=>`<li><b>0${i+1}</b><h3>${title}</h3><p>${body}</p></li>`).join('')}</ol>
    <div class="launch">${command}<span>${released?t.live:t.ready}</span></div>
    <p class="mobile">${t.mobile}</p>
  </section>
  <section id="axes" class="wrap">
    <p class="kicker">${t.dimensions}</p><h2>${t.axesTitle}</h2>
    <div class="axes-grid">
      ${t.axes.map(([label,question,a,b],i)=>`<div class="axis">
        <div><h3>${label}</h3><p>${question}</p></div>
        <div class="ends"><span><b>${dimensions[i][0]}</b>${a}</span><i></i><span><b>${dimensions[i][1]}</b>${b}</span></div>
      </div>`).join('')}
    </div>
  </section>
  <section class="band" id="demo">
    <div class="wrap showcase">
      <div>
        <p class="kicker">${t.sample}</p><h2>${t.result}</h2><p>${t.story}</p>
        <div class="actions"><a class="cta" data-preview href="/samples/${lang}-report.png">${t.report} ${icon('arrow')}</a>
        <a data-preview href="/samples/${lang}-card.png">${t.card}</a></div>
      </div>
      <div class="prints">
        <a data-preview href="/samples/${lang}-report.png"><img loading="lazy" width="1080" height="${english ? 2204 : 2072}" src="/samples/${lang}-report.png" alt="${t.reportAlt}"></a>
        <a data-preview href="/samples/${lang}-card.png"><img loading="lazy" width="1080" height="1350" src="/samples/${lang}-card.png" alt="${conductor[index].join(' ')} 16vibes.com"></a>
      </div>
    </div>
  </section>
  <section class="wrap privacy">
    <div>${icon('lock')}</div><div><h2>${t.privacy}</h2><p>${t.local}</p><p>${t.share}</p></div>
  </section>
  <section class="wrap" id="faq">
    <h2>${t.faq}</h2>
    ${t.questions.map(([q,a],i)=>`<details><summary>${q}</summary><p>${released && i===0 ? t.phone : a}</p></details>`).join('')}
  </section>
</main>
<a class="to-top" href="#top" aria-label="${t.back}" title="${t.back}">${icon('arrow')}<span>${t.back}</span></a>
<dialog id="character" aria-labelledby="role-name">
  <button class="x" aria-label="${t.close}">${icon('close')}</button>
  <div aria-live="polite"></div>
  <div class="controls"><button aria-label="${t.prev}">${icon('arrow')}</button>
  <a href="#axes">${t.dimensions}</a><button aria-label="${t.more}">${icon('arrow')}</button></div>
</dialog>
${codes.map(code=>`<template id="${code}"><img alt="" src="/art/${code.toLowerCase()}.webp">
  <p class="code">${code}</p><h2 id="role-name">${name(code)}</h2><p>${styleLines[code][index]}</p>
  <div class="poles">${axes(code)}</div></template>`).join('')}
<dialog id="preview" aria-labelledby="preview-title">
  <div><h2 id="preview-title"></h2><button class="x" aria-label="${t.close}">${icon('close')}</button></div>
  <img alt=""><a download href="/samples/${lang}-card.png">${t.save}</a>
</dialog>
<div role="status" data-failure="${t.failed}"></div>
</body>
</html>`
}

for (const [lang,copy] of [['en',en],['zh-CN',zh]]) {
  for (const kind of ['report','card','social']) {
    const file = lang + '-' + kind + '.png'
    cpSync(join(media,'samples',file),join(out,'samples',file))
  }
  const folder = join(out,routes[lang])
  mkdirSync(folder,{recursive:true})
  const html = page(lang,copy)
  writeFileSync(join(folder,'index.html'),html)
  if (lang === 'en') {
    // Only the neutral entry point negotiates. Shared locale URLs always win.
    const detect = `<script>
const locale = new Intl.Locale(navigator.language)
if (locale.language === 'zh' && locale.maximize().script === 'Hans') {
  location.replace('/zh/' + location.search + location.hash)
}
</script>`
    writeFileSync(join(out,'index.html'),html.replace('</head>',detect+'\n</head>'))
  }
}

writeFileSync(join(out,'404.html'), `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex">
<title>404 · 16Vibes</title><h1>404</h1>
<a href="/en/">16Vibes · English</a> · <a href="/zh/" lang="zh-CN">简体中文</a></html>`)

if (production) {
  const locations = Object.values(routes).map(path => `  <url><loc>${origin}${path}</loc></url>`)
  writeFileSync(join(out,'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${locations.join('\n')}
</urlset>
`)
  writeFileSync(join(out,'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`)
} else {
  writeFileSync(join(out,'robots.txt'), 'User-agent: *\nDisallow: /\n')
  writeFileSync(join(out,'_headers'), '/*\n  X-Robots-Tag: noindex, nofollow\n')
}
