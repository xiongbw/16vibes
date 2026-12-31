// Run after building the local product. Never start a session service.
import { cpSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { resolve, dirname, join } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const site = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const source = resolve(process.argv[2] || '.')
const appRequire = createRequire(join(source, 'package.json'))
const { build } = await import(pathToFileURL(appRequire.resolve('vite')))
const { chromium } = await import(process.argv[3]
  ? pathToFileURL(resolve(process.argv[3])) : 'playwright-core')
const { styleSamples } = await import(pathToFileURL(join(source, 'dist/tests/fixtures/style-samples.js')))
const sample = styleSamples().find(s => s.code === 'LFET')
if (!sample || sample.sessions !== 5) throw Error('Review the conductor sample before updating the site')

// Refresh only reviewed public artwork and bilingual display text.
const media = join(site,'media')
const samples = join(media,'samples')
mkdirSync(samples, { recursive:true })
mkdirSync(join(media,'art'), { recursive:true })
const web = join(source,'src/web')
const { styleNames, styleLines, styleAxes } = await import(pathToFileURL(join(web,'styleCopy.ts')))
const { jokes } = await import(pathToFileURL(join(web,'shareCopy.ts')))
const { dimensions } = await import(pathToFileURL(join(source,'src/scoring/style.ts')))
const catalog = { styleNames, styleLines, styleAxes, dimensions, conductor:jokes.LFET }
writeFileSync(join(media,'catalog.json'), JSON.stringify(catalog,null,2)+'\n')
cpSync(join(web,'favicon.svg'), join(media,'favicon.svg'))
for (const code of Object.keys(styleNames)) {
  const file = code.toLowerCase() + '.webp'
  cpSync(join(web,code === 'LFET' ? file : 'art/' + file), join(media,'art',file))
}

const browser = await chromium.launch({channel:'chrome',chromiumSandbox:true})
const temp = mkdtempSync(join(source,'.local-site-'))
try {
  writeFileSync(join(temp,'index.html'), '<!doctype html><meta charset="utf-8"><div id="app"></div><script type="module" src="./entry.tsx"></script>')
  writeFileSync(join(temp,'entry.tsx'), `
    import React from 'react'
    import {createRoot} from 'react-dom/client'
    import {StyleView} from '../src/web/StyleView'
    import {loadPortrait} from '../src/web/artwork'
    import '../src/web/style.css'
    const lang = location.search.slice(1)
    document.documentElement.lang = lang
    loadPortrait('LFET').then(portraits => createRoot(document.querySelector('#app')).render(
      <StyleView data={${JSON.stringify(sample)}} lang={lang} live portraits={portraits}/>
    ))
  `)
  await build({ root:temp, base:'./', configFile:false, esbuild:{jsx:'automatic'}, logLevel:'error' })
  const page = await browser.newPage({viewport:{width:1080,height:900}})
  const files = join(temp,'dist')
  // Only fulfill local static requests from the two build directories.
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin !== 'http://localhost') return route.abort()
    const root = url.pathname.startsWith('/fixture/') ? files : join(site,'dist')
    const file = join(root, url.pathname.replace(/^\/fixture\//,'/'))
    if (!file.startsWith(root + '/')) return route.abort()
    return route.fulfill({path:file})
  })
  page.setDefaultTimeout(10000)
  for (const lang of ['zh-CN','en']) {
    const out = join(samples,lang)
    await page.goto('http://localhost/fixture/index.html?'+lang)
    await page.locator('.portrait img').evaluate(img => img.decode())
    if (await page.locator('html').getAttribute('lang') !== lang) throw Error('Wrong sample locale')
    const toggle = page.locator('.style-meta summary').first()
    await toggle.click()
    const image = page.locator('.share-preview img')
    await image.evaluate(img=>img.decode())
    const alt = await image.getAttribute('alt')
    if (!alt.includes('16vibes.com')) throw Error('Missing public address')
    if (!alt.includes(lang === 'en' ? 'SAMPLE' : '示例')) throw Error('Unlabeled card')
    const card = await image.getAttribute('src')
    writeFileSync(out+'-card.png', Buffer.from(card.split(',')[1],'base64'))
    await toggle.click()
    await page.screenshot({fullPage:true,path:out+'-report.png'})
  }

  // Generate localized social previews from the same heading and lineup.
  delete process.env.SITE_PRODUCTION
  delete process.env.SITE_RELEASE
  await import('../build.mjs')
  await page.setViewportSize({width:1200,height:630})
  for (const [lang,path] of [['en','en'],['zh-CN','zh']]) {
    await page.goto('http://localhost/'+path+'/index.html')
    await page.addStyleTag({content:`
      header {justify-content:center; min-height:72px}
      header > :not(.brand), .hero > :not(h1,.intro,.lineup), .lineup strong, .lineup .code {display:none}
      .hero {padding:0 0 100px}
      .lineup .art {height:303px}
      h1, :lang(zh-CN) h1 {margin:14px auto 24px}
    `})
    await page.locator('.hero img').evaluateAll(list => Promise.all(list.map(i=>i.decode())))
    const screenshot = await page.screenshot()
    for (const folder of [samples, join(site,'dist/samples')]) {
      writeFileSync(join(folder,lang+'-social.png'),screenshot)
    }
  }
} finally {
  await browser.close()
  rmSync(temp,{recursive:true,force:true})
}
