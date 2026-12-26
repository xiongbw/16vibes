import { createHash } from 'node:crypto'
import type { Source } from '../contracts/index.js'
import { Token, type Fields, type Value } from './json.js'

// Only supported envelope fields participate. Nested arrays are ordered. Keep
// opaque strings as byte slices so even comparisons never read a withdrawn body
// into a JS string. A difference in string escapes is conservatively disputed.
const envelope = {
  claude: ['type', 'sessionId', 'uuid', 'parentUuid', 'logicalParentUuid', 'timestamp',
    'isMeta', 'isSidechain', 'isCompactSummary', 'teamName', 'agentId', 'forkedFrom', 'message'],
  codex: ['type', 'timestamp', 'payload', 'metadata']
}

export function identity(source: Source, record: Fields, bytes: Buffer) {
  const hash = createHash('sha256')
  function visit(v: Value) {
    if (v instanceof Token) {
      hash.update('s' + (v.end - v.start) + ':').update(bytes.subarray(v.start,v.end))
    } else if (Array.isArray(v)) {
      hash.update('[')
      for (const item of v) visit(item)
      hash.update(']')
    } else if (v !== null && typeof v === 'object') {
      hash.update('{')
      for (const key of Object.keys(v).sort()) {
        hash.update(JSON.stringify(key))
        visit(v[key]!)
      }
      hash.update('}')
    } else hash.update(String(v) + ',')
  }
  for (const name of envelope[source]) {
    if (record[name] !== undefined) {
      hash.update(name)
      visit(record[name])
    }
  }
  return hash.digest('hex')
}
