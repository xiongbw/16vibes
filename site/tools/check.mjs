import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(process.argv[3]
  ? pathToFileURL(resolve(process.argv[3])) : 'playwright-core')
const origin = new URL(process.argv[2]).origin
if (!origin.startsWith('http://127.0.0.1:')) throw Error('Pass a local preview URL')
const browser = await chromium.launch({channel:'chrome', chromiumSandbox:true})
const failures = []

async function checkMobileMenu(path) {
  const phone = await browser.newPage({
    viewport:{width:390,height:844}, isMobile:true, hasTouch:true, reducedMotion:'reduce'
  })
  phone.setDefaultTimeout(5000)
  const menu = phone.locator('.menu')
  const nav = phone.locator('nav')
  const first = nav.locator('a').first()
  const github = nav.locator('.git')
  const repo = 'https://github.com/xiongbw/16vibes'
  // Intercept the first navigation of the new tab too.
  await phone.context().route('**/*', route => {
    const url = route.request().url()
    if (url.startsWith(origin+'/')) return route.continue()
    if (url === repo) return route.fulfill({contentType:'text/html',body:'GitHub'})
    failures.push(url)
    return route.abort()
  })
  phone.on('pageerror', error => failures.push(error.message))
  async function checkMenu(open) {
    assert.equal(await menu.getAttribute('aria-expanded'), String(open))
    assert.equal(await nav.isVisible(), open)
  }
  try {
    const home = origin+'/'+path+'/'
    for (const hash of ['#demo','#characters','#how','#faq',null]) {
      await phone.goto(home)
      await menu.tap()
      await checkMenu(true)
      assert.ok(await first.evaluate(link => link === document.activeElement))
      const link = hash ? nav.locator('a[href="'+hash+'"]') : github
      // Reproduce Safari moving focus to BODY before the link receives its click.
      await link.evaluate(anchor => {
        anchor.addEventListener('pointerdown', () => document.body.focus(), {once:true})
      })
      if (hash) {
        await link.tap()
        await phone.waitForURL(home+hash)
        await phone.waitForFunction(id => {
          const box = document.getElementById(id).getBoundingClientRect()
          return scrollY > 0 && box.top < innerHeight && box.bottom > 0
        }, hash.slice(1))
      } else {
        const [popup] = await Promise.all([phone.waitForEvent('popup'), link.tap()])
        await popup.waitForURL(repo)
        await popup.close()
        assert.equal(phone.url(),home)
      }
      await checkMenu(false)
    }
    await menu.tap()
    await phone.locator('.hero code').tap()
    await checkMenu(false)
    await menu.focus()
    await phone.keyboard.press('Enter')
    await checkMenu(true)
    await phone.keyboard.press('Tab')
    assert.ok(await nav.locator('a').nth(1).evaluate(link => link === document.activeElement))
    await phone.keyboard.press('Escape')
    await checkMenu(false)
    assert.ok(await menu.evaluate(button => button === document.activeElement))
    await phone.keyboard.press('Space')
    await phone.keyboard.press('Shift+Tab')
    await checkMenu(false)
    assert.ok(await phone.locator('.brand').evaluate(link => link === document.activeElement))
  } finally {
    await phone.close()
  }
}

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
  for (const locale of ['zh-CN','zh-SG','zh-Hans','zh-TW','zh-Hant','zh-HK','en-US','ja-JP']) {
    const probe = await browser.newPage({locale})
    const simplified = ['zh-CN','zh-SG','zh-Hans'].includes(locale)
    await probe.goto(origin+'/?test=1#faq')
    if (simplified) await probe.waitForURL('**/zh/?test=1#faq')
    assert.equal(await probe.locator('html').getAttribute('lang'), simplified ? 'zh-CN' : 'en')
    assert.equal(await probe.locator('.language').inputValue(),simplified ? '/zh/' : '/en/')
    assert.equal(new URL(probe.url()).search + new URL(probe.url()).hash, '?test=1#faq')
    const explicit = simplified ? '/en/' : '/zh/'
    await probe.goto(origin+explicit)
    assert.equal(await probe.locator('.language').inputValue(),explicit)
    await probe.close()
  }
  for (const [path,lang] of [['zh','zh-CN'],['en','en']]) {
    await checkMobileMenu(path)
    for (const width of [320,360,390,661,768,860,1024,1280,1440]) {
      await page.setViewportSize({width,height:width===1440 ? 960 : 844})
      await page.goto(origin+'/'+path+'/')
      assert.equal(await page.locator('html').getAttribute('lang'),lang)
      assert.equal(await page.locator('details[open],footer').count(),0)
      assert.equal(await page.locator('.copy').count(),2)
      for (const side of ['first','last']) {
        const positions = await page.locator('.ends span:'+side+'-child b').evaluateAll(badges =>
          badges.map(badge => badge.getBoundingClientRect().left))
        assert.equal(positions.length,4)
        assert.ok(Math.max(...positions) - Math.min(...positions) < 1)
      }
      assert.equal(await page.locator('.brand svg path').count(),4)
      assert.equal(await page.locator('.git[target="_blank"][rel~="noopener"]:visible').count(),width <= 850 ? 0 : 1)
      if (lang==='zh-CN') assert.ok((await page.locator('.hero .kicker').innerText()).startsWith('16个角色'))
      if (width===390 || width===1440) {
        for (const copy of await page.locator('.copy').all()) {
          await page.evaluate(()=>{ window.copiedCommand = null })
          const before = await copy.boundingBox()
          await copy.click()
          assert.equal(await copy.locator('span:visible').innerText(),lang==='en' ? 'Copied' : '已复制')
          assert.equal((await copy.boundingBox()).width,before.width)
          assert.equal(await page.locator('[role=status]').innerText(),'')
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
      await page.waitForURL('**/#characters')
      await page.evaluate(() => {
        window.samePage = true
        scrollTo(0, 8)
      })
      const originalTitle = await page.title()
      for (const locale of [lang==='en' ? 'zh-CN' : 'en', lang]) {
        await page.locator('.language').selectOption(locale === 'en' ? '/en/' : '/zh/')
        await page.waitForFunction(value => document.documentElement.lang === value, locale)
        assert.ok(await page.evaluate(() => window.samePage && scrollY === 8 && !location.hash))
        assert.equal(await page.locator('details[open]').count(),1)
        assert.equal((await page.title()) === originalTitle,locale === lang)
        const prefix = 'https://16vibes.com'
        assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),prefix+new URL(page.url()).pathname)
        assert.equal(await page.locator('meta[name="twitter:image"]').getAttribute('content'),
          prefix+'/samples/'+locale+'-social.png')
        assert.ok((await page.locator('[data-preview]').first().getAttribute('href')).includes('/'+locale+'-'))
      }
      await page.locator('.hero .role').first().click()
      await page.keyboard.press('Escape')
      await page.locator('.copy').first().click()
      await page.locator('.copy.copied').waitFor({state:'hidden'})
      await page.evaluate(() => {
        navigator.clipboard.writeText = async () => { throw Error('Clipboard blocked') }
      })
      await page.locator('.copy').first().click()
      assert.equal(await page.locator('.copied').count(),0)
      assert.equal(await page.evaluate(() => getSelection().toString()),'npx 16vibes')
      assert.ok(await page.locator('[role=status]').innerText())
    }
    console.log(lang,'passed')
  }
  assert.deepEqual(failures,[])
} finally {
  await browser.close()
}
