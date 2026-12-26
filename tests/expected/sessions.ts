// Independently annotated. No fixture or implementation imports.
// Each row lists disposition, block kinds, clock basis, row gaps, links to physical rows.
export const ordinaryExpected = {
  'claude-project': [
    ['candidate', ['text'], 'candidate', ['date_unresolved', 'unknown_origin'], []],
    ['context', ['assistant', 'call'], 'candidate', ['date_unresolved'], ['parent:1']],
    ['context', ['result'], 'candidate', ['date_unresolved'], ['parent:2', 'call:2']],
    ['candidate', ['text'], 'candidate', ['date_unresolved', 'unknown_origin'], ['parent:3']]
  ],
  legacy: [
    ['context', [], 'write', [], []],
    ['candidate', ['text'], 'write', ['unknown_origin', 'write_fallback'], []],
    ['context', ['generated'], 'write', ['unlinked_view'], ['view:?']],
    ['candidate', ['text'], 'write', ['unknown_origin', 'write_fallback'], []]
  ],
  paginated: [
    ['context', [], 'write', [], []],
    ['candidate', ['text'], 'event', ['unknown_origin'], ['turn:2']],
    ['context', ['generated'], 'write', ['unlinked_view'], ['view:?']],
    ['candidate', ['text'], 'event', ['unknown_origin'], ['turn:4']]
  ]
}
export const counts = {
  'claude-project': { fragments: 5, links: 4, reasons: { date_unresolved: 4, unknown_origin: 2 } },
  legacy: { fragments: 3, links: 1, reasons: { unlinked_view: 1, unknown_origin: 2, write_fallback: 2 } },
  paginated: { fragments: 3, links: 3, reasons: { unlinked_view: 1, unknown_origin: 2 } }
}
export const paired = [
  { mirror: false, loss: 'none', retained: 16, mask: 'PTDS' },
  { mirror: false, loss: 'opening', retained: 14, mask: '?T?S' },
  { mirror: false, loss: 'answer', retained: 14, mask: 'P?D?' },
  { mirror: false, loss: 'options', retained: 15, mask: 'P?DS' },
  { mirror: true, loss: 'none', retained: 16, mask: 'VCBA' },
  { mirror: true, loss: 'opening', retained: 14, mask: '?C?A' },
  { mirror: true, loss: 'answer', retained: 14, mask: 'V?B?' },
  { mirror: true, loss: 'options', retained: 15, mask: 'V?BA' }
] as const
