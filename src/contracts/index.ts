// Run-local references are one-based. Block and UTF-8 span positions are zero-based.
export type Source = 'claude' | 'codex'
export type Profile = 'claude-project' | 'legacy' | 'paginated' | 'unknown'
export type Selection = { source: Source; path: string }
export type Limits = {
  lineBytes: number; depth: number; values: number
  files: number; readBytes: number; units: number
}
export type RunLimit = 'files' | 'readBytes' | 'units'
export type Run = {
  asOf: number
  zone?: string
  from?: string | 'all'
  through?: string
  limits?: Partial<Limits>
}
export type Disposition = 'candidate' | 'context' | 'excluded' | 'duplicate' | 'invalid' | 'unsupported'
export type Reason =
  | 'unreadable' | 'out_of_scope' | 'unused_sibling' | 'unsupported_compression'
  | 'file_changed' | 'verification_failed' | 'empty_file' | 'repeated_selection'
  | 'invalid_json' | 'invalid_utf8' | 'unparsed_tail' | 'duplicate_key' | 'invalid_shape'
  | 'size_limit' | 'depth_limit' | 'structure_limit' | 'unknown_event' | 'unknown_record' | 'unsupported_mode' | 'metadata'
  | 'missing_header' | 'unknown_origin' | 'automation' | 'subagent' | 'generated' | 'summary'
  | 'version_unchecked' | 'version_incomplete' | 'version_header' | 'version_fork'
  | 'version_conflict' | 'version_branch' | 'version_order' | 'version_offset' | 'version_record'
  | 'unlinked_view' | 'inherited' | 'missing_parent' | 'missing_call' | 'order_uncertain'
  | 'identity_conflict' | 'repeated_identity' | 'withdrawn' | 'ambiguous_history' | 'unresolved_version'
  | 'date_unresolved' | 'outside_window' | 'write_fallback' | 'invalid_span'
  | 'isolated_metadata' | 'unknown_block' | 'mixed_origin' | 'run_limit' | 'incomplete_verification'
export type Ref = { file: number; row: number }
export type Link = {
  kind: 'parent' | 'call' | 'turn' | 'duplicate' | 'withdrawal' | 'inheritance' | 'view' | 'answer'
  state: 'confirmed' | 'unresolved' | 'conflicting'
  target?: Ref
  block?: number
}
export type Fragment = {
  position: number
  kind: 'text' | 'answer' | 'assistant' | 'call' | 'result' | 'generated' | 'summary' | 'boundary' | 'unknown'
  origin: 'native' | 'unresolved' | 'machine'
  spans?: [number, number][]
  questions?: { position: number; options: number }[]
  reasons: Reason[]
}
export type Clock = {
  basis: 'event' | 'write' | 'candidate' | 'copy' | 'unknown'
  instant?: number
  day?: string
  write?: number
  start?: number
  completion?: number
}
export type StartSignal = 'exec' | 'heartbeat' | 'missing' | 'unset' | 'other' | 'conflict' | 'unreadable'
export type StartCounts = Record<StartSignal | 'lineage', number>
export type Observation = Ref & {
  type: 'observation'
  source: Source
  profile: Profile
  disposition: Disposition
  clock: Clock
  ordinal?: number
  inputOrder?: number
  codexStart?: { signal: StartSignal; lineage?: boolean }
  channel?: 'cli' | 'vscode' | 'automated' | 'unknown'
  fragments: Fragment[]
  links: Link[]
  reasons: Reason[]
}
export type Coverage = {
  rows: Record<Disposition, number>
  fragments: number
  links: number
  reasons: Partial<Record<Reason, number>>
}
export type FileResult = {
  type: 'file_result'
  file: number
  source: Source
  profile: Profile
  status: 'verified' | 'rejected' | 'skipped'
  verification: 'matched' | 'appended' | 'failed' | 'not_checked'
  coverage: Coverage
  reasons: Reason[]
}
export const axes = ['PV', 'CT', 'DB', 'SA'] as const
export type Axis = typeof axes[number]
export type Direction = { axis: 'PV'; pole: 'P' | 'V' } | { axis: 'CT'; pole: 'C' | 'T' }
  | { axis: 'DB'; pole: 'D' | 'B' } | { axis: 'SA'; pole: 'S' | 'A' }
export type BehaviorEvent = {
  choice: number; refs: Ref[]; goals: number[]; independence: number
  session?: number
  direction: Direction
  grade: 'strong' | 'medium'
  day: string; basis: 'event' | 'write'; attribution: 'direct' | 'presumed'
  reasons: ('reaffirmed' | 'uncertain_group' | 'shared' | 'write_fallback')[]
}
export type BatchResult = {
  type: 'batch_result'
  selected: number
  files: FileResult[]
  coverage: Coverage
} & (
  | { status: 'interrupted'; reason: 'run_limit' | 'incomplete_verification'; limit?: RunLimit; action: 'narrow_selection' | 'retry' }
  | { status: 'complete'; evidence: BehaviorEvent[] }
)
