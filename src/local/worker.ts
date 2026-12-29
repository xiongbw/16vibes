import { highlights } from '../highlights/index.js'
import { parentPort, workerData } from 'node:worker_threads'
import { coverageReport, type Job, type Message, type Progress } from './coverage.js'

const send = (message: Message) => parentPort!.postMessage(message)
const job = workerData as Job
const notify = (progress: Progress) => send({ progress })
const report = job.purpose === 'highlights'
  ? highlights(job.selection, job.run, notify) : coverageReport(job, notify)
if (report.status === 'highlights') notify({ stage:'reporting' })
send({ report })
