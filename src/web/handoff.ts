import type { Preferences } from './reload.js'

// Worker memory only. A departing document can hand off once to its
// replacement. Never retain the launch secret for the lifetime of a tab.
const pending = new Map<string, { key: string, preferences: Preferences, expires: number, recipient?: MessagePort }>()
const lifetime = 8000
function deliver(port: MessagePort | undefined, data: { entry?: string, key?: string, preferences?: Preferences, received?: boolean }) {
  const { entry, key } = data
  if (typeof entry !== 'string' || !entry) return
  // A second reload may destroy the recipient before delivery. Only the
  // latest recipient can acknowledge this handoff, never a later deposit.
  if (data.received === true) {
    if (port && pending.get(entry)?.recipient === port) pending.delete(entry)
    return
  }
  if (typeof key === 'string' && /^[a-f0-9]{64}$/.test(key)) {
    const item = { key, preferences: data.preferences ?? {}, expires: Date.now() + lifetime }
    pending.set(entry, item)
    setTimeout(() => {
      if (pending.get(entry) === item) pending.delete(entry)
    }, lifetime)
  } else if (port) {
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

self.addEventListener('connect', event => {
  const port = (event as MessageEvent).ports[0]!
  port.onmessage = ({ data }) => deliver(port, data)
})

// The fallback has no fetch handler and never controls the application.
if ('registration' in self) {
  self.addEventListener('message', event => {
    const message = event as unknown as MessageEvent & { waitUntil(value: Promise<void>): void }
    const port = message.ports[0]
    if (message.origin !== self.location.origin || !message.data) return
    if (port) {
      deliver(port, { entry: message.data.entry })
      port.onmessage = ({ data }) => {
        if (data?.received === true) deliver(port, { entry: data.entry, received: true })
      }
    } else if (message.data.key) {
      deliver(undefined, message.data)
      // Keep this worker alive across the gap between documents.
      message.waitUntil(new Promise(resolve => setTimeout(resolve, lifetime)))
    }
  })
}
