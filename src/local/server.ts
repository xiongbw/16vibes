import { randomBytes } from 'node:crypto'
import { createServer } from 'node:http'
import { readdirSync, readFileSync } from 'node:fs'
import { Session, type Action, type Reply } from './session.js'

function assets() {
  const root = new URL('../../web/', import.meta.url)
  const files = new Map([['/', readFileSync(new URL('index.html', root))]])
  for (const file of readdirSync(new URL('assets/', root))) {
    if (/^[\w-]+\.js$/.test(file)) files.set('/assets/' + file, readFileSync(new URL('assets/' + file, root)))
  }
  return files
}
export async function serve(session = new Session(), lifetime = { disconnect: 90000, idle: 1800000 }) {
  const files = assets()
  const secret = randomBytes(32).toString('hex')
  let origin = '', lastSeen = Date.now(), activity = lastSeen, ended = false
  const server = createServer({ requestTimeout: 15000, headersTimeout: 10000 }, async (req, res) => {
    const headers = req.headers
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; worker-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
    const reject = () => { res.writeHead(403).end() }
    if (ended || req.socket.remoteAddress !== '127.0.0.1' || 'http://' + headers.host !== origin ||
        headers.origin !== undefined && headers.origin !== origin) return reject()
    const asset = files.get(req.url ?? '')
    if (asset && req.method === 'GET') {
      res.setHeader('Content-Type', req.url === '/' ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8')
      return res.end(asset)
    }
    if (req.method !== 'POST' || req.url !== '/api' || headers.origin !== origin ||
        headers.authorization !== 'Bearer ' + secret || headers['content-type'] !== 'application/json' ||
        !headers['content-length'] || Number(headers['content-length']) > 16384) return reject()
    res.setHeader('Content-Type', 'application/json')
    try {
      const chunks = []
      for await (const chunk of req) chunks.push(chunk)
      if (ended) return reject()
      const a = JSON.parse(Buffer.concat(chunks).toString()) as Action
      if (!a || typeof a.action !== 'string' || Object.keys(a).some(k =>
        !['action','mode','source','kind','recursive','replace','terminal','ids','dates','grant'].includes(k))) return reject()
      lastSeen = Date.now()
      if (a.action !== 'status' && a.action !== 'ping') activity = lastSeen
      const reply: Reply = await session.handle(a)
      if (Date.now() - activity >= lifetime.idle - 60000) reply.warn = true
      if (a.action === 'exit') res.once('finish', close)
      res.end(JSON.stringify(reply))
    } catch { res.end('{"error":"invalid"}') }
  })
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  const addr = server.address()
  if (!addr || typeof addr === 'string') throw Error()
  origin = 'http://127.0.0.1:' + addr.port
  function close() {
    if (ended) return
    ended = true
    clearInterval(timer)
    session.clear()
    server.close()
    server.closeAllConnections()
  }
  const timer = setInterval(() => {
    const now = Date.now()
    if (now - lastSeen >= lifetime.disconnect || now - activity >= lifetime.idle) close()
  }, Math.min(1000, lifetime.disconnect, lifetime.idle))
  return { url: origin + '/#' + secret, close }
}
