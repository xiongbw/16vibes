import type { Observation } from '../contracts/index.js'
import { fields, label, Token, type Fields, type Value } from './json.js'

// Only fixed counters cross the reader boundary. Never key a report by a log value.
export function counters() {
  return {
    incompleteTail:0, missingCall:0, missingResult:0, windowPair:0, ambiguousPair:0,
    candidates:0, eligible:0, participating:0, used:0,
    promptNoHead:0, promptOldHead:0, promptUnknownHead:0, promptBrokenChain:0,
    promptHeadMatch:0, promptHeadUnproven:0, promptExplicit:0, promptRewind:0,
    promptOne:0, promptTwo:0, promptMany:0, promptFlag:0,
    promptNumber:0, promptText:0, promptEmpty:0, promptList:0,
    promptRecord:0, promptHistoryRisk:0, promptBodyRisk:0, objectSingle:0,
    objectMixed:0, objectFlat:0, objectNested:0, objectList:0,
    objectEmpty:0, objectHistory:0, objectBody:0, objectUsage:0,
    objectSettings:0, objectUnclassified:0,
    promptAbsent:0, promptNull:0, promptObject:0, promptArray:0, promptOther:0,
    promptSafe:0, promptLeaf:0, agentSetting:0, modelEnd:0, frameLink:0, memoryMode:0,
    isolation:0, denials:0, relocation:0, forkReference:0, observer:0, devMods:0,
    stateOnly:0, stateList:0, stateObject:0, stateScalar:0,
    requestVersion:0, requestThread:0, requestScope:0, requestExtra:0,
    requestRoute:0, owner:0, ownerConflict:0, toolInventory:0,
    flowRecords:0, flowIncomplete:0, artifactMonitor:0, artifactLedger:0,
    derived:0, suppression:0, deltaDetached:0, promptMissing:0,
    promptInvalid:0, promptConflict:0, promptLinked:0, promptExtra:0,
    promptContent:0, distributionShort:0, distributionLength:0, distributionRatio:0,
    distributionOther:0,
    requestCopy:0, requestShape:0, requestBlob:0, permission:0,
    sessionMode:0, costState:0, flagState:0, historyDelta:0,
    queueRemoval:0, queueBody:0, metadataLink:0, metadataShape:0,
    promptIssue:0, queueAction:0, queueIssue:0, withMessage:0,
    withChain:0, withSession:0, noSession:0, continuation:0,
    bridge:0, aborted:0, abortIssue:0, rollbackIssue:0,
    searchActivity:0, executionItem:0, fileItem:0, mcpItem:0,
    unscopedItem:0, imageItem:0, externalBlock:0, outputMirror:0, badJson:0,
    structureLimit:0, queueContent:0, queueScope:0, queueFields:0,
    opaqueSearch:0, opaqueCompletion:0, opaqueBlock:0, opaqueUndated:0,
    snapshots:0, titles:0, reasoning:0, isolated:0, large:0, sizeLimit:0,
    unknownEvent:0, invalidShape:0, unknownBlock:0,
    snapshotIssue:0, attribution:0, summary:0, clientState:0, toolEvent:0, turnEvent:0,
    identityFields:0, roleFields:0, contentFields:0,
    queue:0, user:0, assistant:0, system:0, linked:0, unlinked:0,
    event:0, completed:0, response:0, header:0, other:0,
    toolBlock:0, inputBlock:0, otherBlock:0,
    pairs:0, short:0, opaque:0, incomplete:0, sparse:0
  }
}
export type Counters = ReturnType<typeof counters>

const auxiliary = new Map<string,keyof Counters>([
  ['agent-setting','agentSetting'], ['ended-by-model','modelEnd'], ['frame-link','frameLink'],
  ['memory-mode','memoryMode'], ['isolation-latch','isolation'], ['denial-counts','denials'],
  ['api-request-route','requestRoute'], ['session-owner','owner'], ['tools-used','toolInventory'],
  ['data-flow-records','flowRecords'], ['data-flow-incomplete','flowIncomplete'],
  ['artifact-comment-monitor','artifactMonitor'], ['artifact-autoreact-ledger','artifactLedger'],
  ['api-request','requestCopy'], ['api-request-shape','requestShape'], ['api-request-blob','requestBlob'],
  ['permission-mode','permission'], ['mode','sessionMode'], ['cost-state','costState'],
  ['atis-latch','flagState'], ['file-history-delta','historyDelta']
])

// Only fixed flags survive this walk. Never decode string values, collect
// unknown names, or use an apparent metadata shape as permission to accept it.
const ownership = new Set(['uuid','parentUuid','logicalParentUuid','leafUuid','sessionId','session_id',
  'parentSessionId','sourceSessionId','threadId','agentId','teamName','isSidechain','forkedFrom',
  'turnId','isCompactSummary','explicit','rewound','rollback','branch','ancestor','parent','history'])
const dialogue = new Set(['message','messages','role','content','prompt','input','output','tool','toolUseId',
  'toolResult','tool_use_id','tool_call_id','arguments','text'])
const usage = new Set(['usage','input_tokens','output_tokens','durationMs','cost','totalCostUSD','modelUsage'])
const settings = new Set(['settings','config','mode','permissionMode','enabled','preferences'])

function extensions(c:Counters, data:Fields, keys:string[], preview:boolean) {
  if (!keys.length) return
  const flags = new Set<keyof Counters>()
  let children = false
  function visit(key:string, value:Value, depth:number) {
    if (ownership.has(key)) flags.add(preview ? 'promptHistoryRisk' : 'objectHistory')
    if (dialogue.has(key)) flags.add(preview ? 'promptBodyRisk' : 'objectBody')
    if (!preview && usage.has(key)) flags.add('objectUsage')
    if (!preview && settings.has(key)) flags.add('objectSettings')
    if (preview && !depth) {
      flags.add(value === null ? 'promptEmpty' : value instanceof Token ? 'promptText' :
        typeof value === 'number' ? 'promptNumber' : typeof value === 'boolean' ? 'promptFlag' :
        Array.isArray(value) ? 'promptList' : 'promptRecord')
    }
    if (Array.isArray(value)) {
      if (!preview) flags.add('objectList')
      for (const item of value) visit('',item,depth+1)
    } else {
      const obj = fields(value)
      if (!obj) return
      if (depth && !preview) flags.add('objectNested')
      for (const name of Object.keys(obj)) {
        children = true
        visit(name,obj[name]!,depth+1)
      }
    }
  }
  for (const key of keys) visit(key,data[key]!,0)
  if (preview) c[keys.length === 1 ? 'promptOne' : keys.length === 2 ? 'promptTwo' : 'promptMany']++
  else {
    c[keys.length === 1 ? 'objectSingle' : 'objectMixed']++
    if (!children) c.objectEmpty++
    else if (!flags.has('objectList') && !flags.has('objectNested')) c.objectFlat++
    if (!flags.has('objectHistory') && !flags.has('objectBody') &&
        !flags.has('objectUsage') && !flags.has('objectSettings')) c.objectUnclassified++
  }
  for (const flag of flags) c[flag]++
}

export function diagnose(c: Counters, o: Observation, data?: Fields, bytes?: Buffer | null, opaqueTool?: boolean) {
  if (o.disposition === 'candidate') c.candidates++
  if (o.reasons.includes('unparsed_tail')) c.incompleteTail++
  if (o.reasons.includes('size_limit')) c.sizeLimit++
  if (bytes && bytes.length > 4 * 1024 ** 2) c.large++
  const invalid = o.reasons.includes('invalid_shape')
  const unknown = o.reasons.includes('unknown_event') || o.reasons.includes('unknown_record')
  if (invalid) c.invalidShape++
  if (unknown) c.unknownEvent++
  if (o.reasons.some(r => r === 'invalid_json' || r === 'invalid_utf8' || r === 'unparsed_tail')) c.badJson++
  if (o.reasons.includes('structure_limit')) c.structureLimit++
  if (!data || !bytes) {
    if (invalid) c.other++
    return
  }
  const type = label(bytes,data.type)
  const payload = fields(data.payload)
  const kind = label(bytes,payload?.type)
  if (o.reasons.includes('unknown_block')) {
    c.unknownBlock++
    if (type === 'user' || label(bytes,fields(payload?.item)?.type) === 'UserMessage') c.inputBlock++
    else if (opaqueTool || o.fragments.some(f => f.kind === 'call' || f.kind === 'result')) c.toolBlock++
    else c.otherBlock++
  }
  if (o.source === 'claude') {
    if (type === 'api-request' || type === 'api-request-shape') {
      if ('version' in data) c.requestVersion++
      if ('thread' in data) c.requestThread++
    }
    if (type === 'file-history-delta' && data.sessionId === undefined) c.deltaDetached++
    const category = auxiliary.get(type ?? '')
    if (category) {
      c[category]++
      if (invalid || unknown) {
        if ('uuid' in data || 'parentUuid' in data || ('message' in data && type !== 'api-request-blob')) c.metadataLink++
        else c.metadataShape++
      }
    }
    if (type === 'queue-operation') {
      const op = label(bytes,data.operation)
      if (op === 'remove' || op === 'popAll') c.queueRemoval++
      if (Array.isArray(data.content)) c.queueBody++
      if (invalid) {
        c.queueIssue++
        if (!label(bytes,data.sessionId)) c.queueScope++
        else if (data.content !== undefined && !(data.content instanceof Token) &&
            !(Array.isArray(data.content) && data.content.length && data.content.every(v => fields(v)))) c.queueContent++
        else c.queueFields++
      }
      if (unknown) c.queueAction++
    }
    if (type === 'last-prompt') {
      if (invalid || unknown) c.promptIssue++
      if (data.leafUuid != null && !label(bytes,data.leafUuid)) c.promptLeaf++
      const value = data.lastPrompt
      if (value === undefined) {
        c.promptAbsent++
        if ('explicit' in data) c.promptExplicit++
        if (data.rewound === true) c.promptRewind++
        extensions(c,data,Object.keys(data).filter(k => !['type','sessionId','timestamp','leafUuid'].includes(k)),true)
      }
      else if (value === null) c.promptNull++
      else if (Array.isArray(value)) c.promptArray++
      else if (fields(value)) c.promptObject++
      else if (!(value instanceof Token)) c.promptOther++
    }
  } else if (type === 'event_msg') {
    if (kind === 'turn_aborted') {
      if (invalid || unknown) c.abortIssue++
      else if (o.disposition === 'context') c.aborted++
    }
    if (kind === 'thread_rolled_back' && (invalid || unknown)) c.rollbackIssue++
  }
  if (invalid || unknown) {
    if (o.source === 'claude') {
      if (invalid && (type === 'user' || type === 'assistant')) {
        if (!label(bytes,data.uuid) || !label(bytes,data.sessionId)) c.identityFields++
        else if (label(bytes,fields(data.message)?.role) !== type) c.roleFields++
        else if (!fields(data.message)?.content) c.contentFields++
      }
      if (type === 'file-history-snapshot' || type === 'ai-title') c.snapshotIssue++
      else if (type === 'attribution-snapshot') c.attribution++
      else if (type === 'summary') c.summary++
      else if (type && ['permission-mode','agent-name','agent-color','pr-link','worktree-state'].includes(type)) c.clientState++
      else if (type === 'queue-operation' || type === 'last-prompt') c.queue++
      else if (type === 'user') c.user++
      else if (type === 'assistant') c.assistant++
      else if (type === 'system' || type === 'progress' || type === 'attachment') c.system++
      else if (type === 'relocated') c.relocation++
      else if (type === 'fork-context-ref') c.forkReference++
      else if (type === 'observer-ref') c.observer++
      else if (type === 'dev-mods') c.devMods++
      else if (type === 'derived-from') c.derived++
      else if (type === 'history-suppression') c.suppression++
      else if (type === 'bridge-session') c.bridge++
      else if (type && ['continued-in','continued-from','content-replacement'].includes(type)) c.continuation++
      else if (!auxiliary.has(type ?? '')) {
        if ('uuid' in data || 'parentUuid' in data || 'message' in data) {
          c.linked++
          if ('message' in data) c.withMessage++
          else c.withChain++
        } else {
          c.unlinked++
          if ('sessionId' in data) {
            c.withSession++
            const keys = Object.keys(data).filter(k => !['type','sessionId','timestamp'].includes(k))
            if (!keys.length) c.stateOnly++
            else if (keys.some(k => Array.isArray(data[k]))) c.stateList++
            else if (keys.some(k => fields(data[k]))) {
              c.stateObject++
              extensions(c,data,keys,false)
            }
            else c.stateScalar++
          } else c.noSession++
        }
      }
    } else if (kind && ['exec_command_begin','exec_command_end','mcp_tool_call_begin','mcp_tool_call_end',
      'image_generation_call','local_shell_call','tool_search_call','tool_search_output'].includes(kind)) c.toolEvent++
    else if (kind && ['turn_aborted','thread_rolled_back','turn_started','turn_complete','task_started','task_complete'].includes(kind)) c.turnEvent++
    else if (type === 'event_msg') {
      if (kind === 'item_completed') c.completed++
      else c.event++
    } else if (type === 'response_item') c.response++
    else if (type === 'session_meta') c.header++
    else c.other++
    return
  }
  if (o.source === 'claude') {
    if (type === 'file-history-snapshot') c.snapshots++
    if (type === 'ai-title') c.titles++
    if (type === 'assistant') {
      const parts = fields(data.message)?.content
      if (Array.isArray(parts) && parts.some(b => {
        const tag = label(bytes,fields(b)?.type)
        return tag === 'thinking' || tag === 'redacted_thinking'
      })) c.reasoning++
    }
  } else if (type === 'event_msg' && (kind === 'agent_reasoning' || kind === 'agent_reasoning_raw_content')) c.reasoning++
  if (o.reasons.includes('isolated_metadata')) c.isolated++
}
