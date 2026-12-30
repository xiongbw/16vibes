import type { Preferences } from './reload.js'

// SharedWorker memory only. A departing document can hand off once to its
// replacement. Never retain the launch secret for the lifetime of a tab.
const pending = new Map<string, { key: string, preferences: Preferences, expires: number, recipient?: MessagePort }>()
self.addEventListener('connect', event => {
  const port = (event as MessageEvent).ports[0]!
  port.onmessage = ({ data }) => {
    const { entry, key } = data
    if (typeof entry !== 'string' || !entry) return
    // A second reload may destroy the recipient before delivery. Only the
    // latest recipient can acknowledge this handoff, never a later deposit.
    if (data.received === true) {
      if (pending.get(entry)?.recipient === port) pending.delete(entry)
      return
    }
    if (typeof key === 'string' && /^[a-f0-9]{64}$/.test(key)) {
      const item = { key, preferences: data.preferences, expires: Date.now() + 8000 }
      pending.set(entry, item)
      setTimeout(() => {
        if (pending.get(entry) === item) pending.delete(entry)
      }, 8000)
    } else {
      const item = pending.get(entry)
      if (item && Date.now() < item.expires) {
        item.recipient = port
        port.postMessage({ key: item.key, preferences: item.preferences })
      } else {
        pending.delete(entry)
        port.postMessage('')
      }
    }
  }
})
