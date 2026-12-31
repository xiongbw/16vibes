import { styleReport } from '../analysis/style.js'
import { highlights } from '../highlights/index.js'
import { parentPort, workerData } from 'node:worker_threads'
import { coverageReport, type Job, type Message, type Progress } from './coverage.js'

const send = (message: Message) => parentPort!.postMessage(message)
const job = workerData as Job
const notify = (progress: Progress) => send({ progress })
const report = job.purpose === 'style' ? styleReport(job.selection,job.run,notify) : job.purpose === 'highlights'
  ? highlights(job.selection, job.run, notify) : coverageReport(job, notify)
if (report.status === 'highlights' || report.status === 'style') notify({ stage:'reporting' })
send({ report })
