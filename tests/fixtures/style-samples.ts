import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { styleReport } from '../../src/analysis/style.js'
import { at, block, header, id, lines, page, project, run, thread, view } from './sessions.js'

// Build the gallery from fictional records. Only aggregate reports enter the web bundle.
export function styleSamples() {
  const dir = mkdtempSync(join(tmpdir(),'16vibes-samples-'))
  try {
    function sample(turns: number, front: boolean, varied: boolean, tools: boolean) {
      const files = [0,1,2,3,4].map(n => {
        const claude = n % 2 === 1
        const rows: unknown[] = claude ? [] : [header('paginated')]
        const next = () => rows.length + (claude ? 1 : 0)
        const count = n === 4 ? 1 : turns
        for (let i=0; i<count; i++) {
          const length = !i ? front ? 160 : 3 : varied && i%2 === 0 ? 64 : 14+n
          const text = 'x'.repeat(length)
          rows.push(claude ? project(next(),text) : page([block(text)],next()))
          if (tools) {
            const key = id(100+i)
            if (claude) {
              rows.push(project(next(),[{type:'tool_use',name:'Read',id:key,input:{}}],'assistant'))
              rows.push(project(next(),[{type:'tool_result',tool_use_id:key,content:'ok'}]))
            } else for (const type of ['function_call','function_call_output'])
              rows.push({type:'response_item',timestamp:at,ordinal:next(),payload:{type,call_id:key}})
          }
          rows.push(claude ? project(next(),'ok','assistant') : view('ok',next(),'assistant'))
        }
        const session = id(200+n)
        const path = join(dir,(claude ? '' : 'rollout-2026-01-10T11-00-00-')+session+'.jsonl')
        writeFileSync(path,lines(rows,true).replaceAll(thread,session),{mode:0o600})
        return {path,source:claude ? 'claude' as const : 'codex' as const}
      })
      return styleReport(files,run)
    }
    const gallery = []
    for (const turns of [9,4]) for (const front of [true,false])
      for (const varied of [false,true]) for (const tools of [true,false])
        gallery.push(sample(turns,front,varied,tools))
    gallery.push(sample(3,true,false,false),sample(1,false,false,false))
    return gallery
  } finally { rmSync(dir,{recursive:true,force:true}) }
}
