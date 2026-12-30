import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(process.argv[3]
  ? pathToFileURL(resolve(process.argv[3])) : 'playwright-core')
const origin = new URL(process.argv[2]).origin
if (!origin.startsWith('http://127.0.0.1:')) throw Error('Pass a local preview URL')
const browser = await chromium.launch({channel:'chrome', chromiumSandbox:true})
const failures = []
try {
  const page = await browser.newPage({reducedMotion:'reduce'})
  // Test the write without touching the operator's clipboard.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {value:{
      writeText: async text => { window.copiedCommand = text }
    }})
  })
  await page.route('**/*', route => {
    const url = route.request().url()
    if (url.startsWith(origin+'/')) return route.continue()
    failures.push(url)
    return route.abort()
  })
  page.on('pageerror', error => failures.push(error.message))
  page.on('response', response => {
    if (response.status() >= 400) failures.push(response.url())
  })
  page.setDefaultTimeout(5000)
  for (const [path,lang] of [['zh','zh-CN'],['en','en']]) {
    for (const width of [320,360,390,661,768,860,1024,1280,1440]) {
      await page.setViewportSize({width,height:width===1440 ? 960 : 844})
      await page.goto(origin+'/'+path+'/')
      assert.equal(await page.locator('html').getAttribute('lang'),lang)
      assert.equal(await page.locator('details[open],footer').count(),0)
      assert.equal(await page.locator('.copy').count(),2)
      assert.equal(await page.locator('.brand svg path').count(),4)
      assert.equal(await page.locator('.git[target="_blank"][rel~="noopener"]:visible').count(),width <= 850 ? 0 : 1)
      if (lang==='zh-CN') assert.ok((await page.locator('.hero .kicker').innerText()).startsWith('16个角色'))
      if (width===390 || width===1440) {
        for (const copy of await page.locator('.copy').all()) {
          await page.evaluate(()=>{ window.copiedCommand = null })
          await copy.click()
          assert.equal(await page.evaluate(()=>window.copiedCommand),'npx 16vibes')
        }
        const top = page.locator('.to-top')
        await top.click()
        await page.waitForFunction(()=>scrollY===0)
      }
      assert.equal(await page.locator('.gallery .role').count(),16)
      assert.equal(await page.locator('.lineup .role').count(),4)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth))
      assert.ok(await page.evaluate(()=>[...document.links].every(link =>
        !link.hash || document.getElementById(link.hash.slice(1)))))
      if (width !== 390 && width !== 1440) continue
      await page.evaluate(async()=>{
        const images = [...document.querySelectorAll('img[src]')]
        for (const image of images) image.loading = 'eager'
        await new Promise(resolve => requestAnimationFrame(resolve))
        for (const image of images) {
          await image.decode().catch(error => {
            throw Error(image.src + ' ' + error.message)
          })
        }
      })
      for (const role of await page.locator('.gallery button').all()) {
        await role.click()
        const code = await role.getAttribute('data-code')
        assert.equal(await page.locator('dialog[open] .code').innerText(),code)
        assert.equal(await page.locator('dialog[open] .pole').count(),4)
        await page.keyboard.press('ArrowRight')
        assert.notEqual(await page.locator('dialog[open] .code').innerText(),code)
        await page.keyboard.press('Escape')
      }
      for (const link of await page.locator('[data-preview]').all()) {
        await link.click()
        await page.locator('dialog[open] img').evaluate(i=>i.decode())
        assert.ok((await page.locator('dialog[open] img').getAttribute('src')).includes('/'+lang+'-'))
        await page.locator('dialog[open] .x').click()
      }
      await page.locator('summary').first().click()
      assert.equal(await page.locator('details[open]').count(),1)
      if (width===390) {
        await page.locator('.menu').click()
        assert.equal(await page.locator('nav .git[target="_blank"]:visible').count(),1)
      }
      await page.locator('nav a').first().click()
      await page.locator('.language').click()
      assert.ok(page.url().endsWith('/#characters'))
    }
    console.log(lang,'passed')
  }
  assert.deepEqual(failures,[])
} finally {
  await browser.close()
}
