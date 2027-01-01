import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const temp = mkdtempSync(join(tmpdir(),'classic-site-'))
const origin = 'https://16vibes.com'
try {
  for (const file of ['build.mjs','copy.mjs','style.css','site.js','media']) {
    cpSync(join(root,file),join(temp,file),{recursive:true})
  }
  const out = join(temp,'dist')
  const read = file => readFileSync(join(out,file),'utf8')
  const png = file => readFileSync(join(out,file)).subarray(16,24)
  const art = Object.keys(JSON.parse(readFileSync(join(temp,'media/catalog.json'))).styleNames)
  assert.equal(art.length,16)
  const samples = ['en','zh-CN'].flatMap(lang =>
    ['report','card','social'].map(kind => 'samples/'+lang+'-'+kind+'.png'))
  const assets = ['index.html','zh/index.html','en/index.html','404.html','robots.txt',
    'style.css','site.js','favicon.svg',...art.map(code=>'art/'+code.toLowerCase()+'.webp'),...samples]
  writeFileSync(join(temp,'media','unrelated.txt'),'must stay private')
  // A new Pages project starts with a working command and indexing disabled.
  execFileSync(process.execPath,['build.mjs'],{cwd:temp,env:{}})
  for (const folder of ['','en','zh']) {
    const html = read(join(folder,'index.html'))
    assert.match(html,/noindex/)
    assert.match(html,/<code>npx 16vibes<\/code>/)
    assert.doesNotMatch(html,/not yet released|not available yet|尚未发布|发布后/i)
  }
  for (const production of [true,false]) for (const published of [true,false]) {
    const env = { SITE_RELEASE:published ? 'published':'prerelease', SITE_PRODUCTION:production ? '1':'' }
    execFileSync(process.execPath,['build.mjs'],{cwd:temp,env})
    const files = readdirSync(out,{recursive:true,withFileTypes:true})
      .filter(entry=>!entry.isDirectory()).map(entry=>relative(out,join(entry.parentPath,entry.name)).split(sep).join('/'))
    assert.deepEqual(files.sort(),[...assets,production ? 'sitemap.xml':'_headers'].sort())
    assert.match(read('404.html'),/noindex/)
    if (production) {
      assert.equal(read('robots.txt'),'User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n')
      assert.deepEqual([...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]),
        [origin+'/en/',origin+'/zh/'])
    } else {
      assert.match(read('robots.txt'),/Disallow: \//)
      assert.match(read('_headers'),/X-Robots-Tag: noindex/)
    }
    for (const [folder,lang] of [['','en'],['en','en'],['zh','zh-CN']]) {
      const html = read(join(folder,'index.html'))
      assert.deepEqual([...html.matchAll(/href="(https:\/\/github[.]com\/[^"]+)"/g)].map(m=>m[1]),
        ['https://github.com/xiongbw/16vibes', 'https://github.com/xiongbw/16vibes'])
      assert.ok(html.includes('<html lang="'+lang+'">'))
      assert.doesNotMatch(html,/undefined|localhost|127\.0\.0\.1|file:\/\/|\/Users\//)
      assert.equal(html.match(/<details>/g).length,5)
      assert.equal(new Set([...html.matchAll(/data-code="([A-Z]{4})"/g)].map(m=>m[1])).size,16)
      assert.equal(html.includes('noindex'),!production)
      assert.equal(html.match(/class="copy"/g).length,2)
      assert.equal(html.includes('class="availability"'),!published)
      assert.ok(!html.includes('<footer>'))
      const url = origin+(lang==='en' ? '/en/':'/zh/')
      const image = '/samples/'+lang+'-social.png'
      assert.ok(html.includes('<link rel="canonical" href="'+url+'">'))
      for (const [locale,path] of [['en','/en/'],['zh-CN','/zh/'],['x-default','/en/']]) {
        assert.ok(html.includes('hreflang="'+locale+'" href="'+origin+path+'"'))
      }
      assert.ok(html.includes('property="og:url" content="'+url+'"'))
      assert.ok(html.includes('property="og:image" content="'+origin+image+'"'))
      assert.ok(html.includes('name="twitter:image" content="'+origin+image+'"'))
      assert.ok(html.includes('name="twitter:card" content="summary_large_image"'))
      assert.equal(png(image).readUInt32BE(0),1200)
      assert.equal(png(image).readUInt32BE(4),630)
      assert.equal(/not yet released|尚未发布/i.test(html),!published)
      for (const [,path] of html.matchAll(/(?:href|src)="(\/[^"]+)"/g)) {
        assert.ok(existsSync(join(out,path)),path)
      }
    }
  }
  console.log('Isolated static builds, asset allowlist, SEO and all release states passed')
} finally {
  rmSync(temp,{recursive:true,force:true})
}
