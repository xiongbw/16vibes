// Opt-in only. Run each workload in a fresh process. Never accept a source path.
import assert from 'node:assert/strict'
import { closeSync, mkdtempSync, openSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { AnalysisRunner } from '../src/local/runner.js'
import { reviewFile } from '../src/reader/review.js'
import { event, header, id, legacy, lines, marker, run, thread } from './fixtures/sessions.js'

const workloads = {
  dense: [12,60,1000], medium: [401.67,137,512], gib: [1024,200,1024], larger: [1280,200,1024]
} as const
const name = process.argv[2]
if (!name || !Object.hasOwn(workloads,name)) throw Error('Choose dense, medium, gib or larger')
const [mib,count,records] = workloads[name as keyof typeof workloads]
const bytes = Math.round(mib * 1024 ** 2)
const dir = realpathSync(mkdtempSync(join(tmpdir(), 'vibes-capacity-')))
try {
  const selection = Array.from({length:count}, (_,i) => {
    const path = join(dir, i + '.jsonl')
    const fd = openSync(path,'wx',0o600)
    try {
      const key = id(i === count - 1 ? 0 : i) // A distant copy of the first history.
      const prefix = lines([header('legacy'),event({type:'task_started',turn_id:'t'}),legacy(marker,2),
        event({type:'task_complete',turn_id:'t'},3), event({type:'thread_rolled_back',num_turns:1},4),
        { ...legacy(marker,5), timestamp:'2025-01-01T12:00:00Z' }, legacy(marker,6)],true).replaceAll(thread,key)
      writeFileSync(fd,prefix)
      const size = Math.floor(bytes/count) + (i === 1 ? bytes % count : 0) - Buffer.byteLength(prefix)
      const row = lines([event({type:'agent_message',message:''},100000)],true)
      const part = 'x'.repeat(Math.floor(size/records) - row.length)
      const line = (n: number) => lines([event({type:'agent_message',message:n ? part : part+'x'.repeat(size % records)},100000+n)],true)
      for (let n = 0; n < records; n += 64) {
        writeFileSync(fd, Array.from({length:Math.min(64,records-n)}, (_,j) => line(n+j)).join(''))
      }
    } finally { closeSync(fd) }
    return { source:'codex' as const, path, reviewed:reviewFile(path) }
  })
  assert.equal(selection.reduce((n,f) => n + f.reviewed.size,0),bytes)
  if (name === 'medium') {
    const controller = new AbortController()
    const cancelled = await new AnalysisRunner().start({selection,run},controller.signal,p => {
      if (p.stage === 'verifying' && p.file === 10) controller.abort()
    })
    assert.deepEqual(cancelled,{status:'cancelled'})
  }
  const start = performance.now()
  const report = await new AnalysisRunner().start({selection,run},new AbortController().signal,()=>{})
  console.log({mib,count,records,status:report.status,limit:'limit' in report ? report.limit : null,
    milliseconds:Math.round(performance.now()-start), peakMiB:Math.round(process.resourceUsage().maxRSS/1024)})
  if (name === 'larger') {
    assert.equal(report.status,'interrupted')
    assert.equal(report.limit,'readBytes')
    assert.ok(!('observations' in report))
  } else {
    assert.equal(report.status,'coverage')
    assert.equal(report.candidates,count-1)
    assert.equal(report.issues.withdrawn,3*count)
    assert.equal(report.rows.duplicate,records+4)
    assert.equal(report.issues.outside_window,count-1)
  }
  assert.ok(!JSON.stringify(report).includes(marker))
} finally { rmSync(dir,{recursive:true,force:true}) }
