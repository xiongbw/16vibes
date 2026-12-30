import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const app = resolve(process.argv[2] || '.')
const temp = mkdtempSync(join(tmpdir(),'classic-site-'))
const origin = 'https://example.invalid'
try {
  for (const file of ['build.mjs','copy.mjs','style.css','site.js','samples']) {
    cpSync(join(root,file),join(temp,file),{recursive:true})
  }
  for (const published of [false,true]) {
    const env = {...process.env, SITE_RELEASE:published ? 'published':'', SITE_ORIGIN:published ? origin:''}
    execFileSync(process.execPath,[join(temp,'build.mjs'),app],{env})
    const out = join(temp,'dist')
    for (const [folder,lang] of [['','en'],['en','en'],['zh','zh-CN']]) {
      const html = readFileSync(join(out,folder,'index.html'),'utf8')
      assert.ok(html.includes('<html lang="'+lang+'">'))
      assert.doesNotMatch(html,/undefined|localhost|127\.0\.0\.1|file:\/\/|\/Users\//)
      assert.equal(html.match(/<details>/g).length,5)
      assert.equal(new Set([...html.matchAll(/data-code="([A-Z]{4})"/g)].map(m=>m[1])).size,16)
      assert.equal(html.includes('noindex'),!published)
      assert.equal(html.match(/class="copy"/g).length,2)
      assert.equal(html.includes('class="availability"'),!published)
      assert.ok(!html.includes('<footer>'))
      assert.equal(html.includes(origin+'/samples/'+lang+'-social.png'),published)
      assert.equal(/not yet released|尚未发布/i.test(html),!published)
      for (const [,path] of html.matchAll(/(?:href|src)="(\/[^"]+)"/g)) {
        assert.ok(existsSync(join(out,path)),path)
      }
    }
  }
  console.log('Static routes, locale assets and both package states passed')
} finally {
  rmSync(temp,{recursive:true,force:true})
}
