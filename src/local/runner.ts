import { Worker } from 'node:worker_threads'
import type { CoverageReport, Job, Message, Progress } from './coverage.js'

type Outcome = CoverageReport | { status: 'cancelled' | 'busy' | 'failed' }

export class AnalysisRunner {
  private active = false

  async start(job: Job, signal: AbortSignal, progress: (p: Progress) => void): Promise<Outcome> {
    if (signal.aborted) return { status: 'cancelled' }
    if (this.active) return { status: 'busy' }
    if (!job.selection.length) return { status: 'failed' }
    this.active = true
    try {
      const worker = new Worker(new URL('./worker.js', import.meta.url), {
        workerData: job, trackUnmanagedFds: true
      })
      return await new Promise<Outcome>(resolve => {
        let report: CoverageReport | undefined
        let failed = false
        const stop = () => { void worker.terminate() }
        signal.addEventListener('abort', stop, { once: true })
        worker.on('message', (message: Message) => {
          if (signal.aborted || failed) return
          if ('report' in message) report = message.report
          else {
            try {
              progress(message.progress)
            } catch {
              failed = true
              stop()
            }
          }
        })
        // Never propagate worker errors, stack traces or paths to the caller.
        worker.on('error', () => { failed = true })
        worker.once('exit', code => {
          signal.removeEventListener('abort', stop)
          // A queued result is provisional until normal exit, even after the last progress event.
          if (signal.aborted) resolve({ status: 'cancelled' })
          else if (failed || code !== 0 || !report) resolve({ status: 'failed' })
          else resolve(report)
        })
      })
    } catch {
      return { status: 'failed' }
    } finally {
      this.active = false
    }
  }
}
