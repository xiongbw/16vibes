import type { Source } from '../contracts/index.js'
import type { Reply } from '../local/session.js'
import type { Dates } from '../local/scope.js'
import type { Language } from '../report/copy.js'

// Only transient UI choices. Never put a Candidate, report or grant here.
export type Draft = {
  mode: NonNullable<Reply['mode']>
  sources: Source[]
  checks: [string, boolean][]
  dates: Dates
}
export type Preferences = { language?: Language; draft?: Draft }

export function restoreSelection(reply: Reply, draft: Draft): Reply {
  const checks = new Map(draft.checks)
  return {
    mode: draft.mode, dates: draft.dates,
    files: (reply.files ?? []).map(file => ({
      ...file, checked: !file.stale && (checks.get(file.id) ?? file.checked)
    }))
  }
}

// Safari can reject an in-flight fetch before firing pagehide on reload.
// Give the outgoing document time to hand off its key. Never replay the request.
export function watchDeparture(page: EventTarget) {
  let leaving = false
  page.addEventListener('pagehide', event => {
    if (!(event as PageTransitionEvent).persisted) leaving = true
  })
  return async function confirmDisconnect() {
    await new Promise(resolve => setTimeout(resolve, 500))
    return !leaving
  }
}
