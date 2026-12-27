import { parentPort, workerData } from 'node:worker_threads'
import { coverageReport, type Job, type Message } from './coverage.js'

const send = (message: Message) => parentPort!.postMessage(message)
const report = coverageReport(workerData as Job, progress => send({ progress }))
send({ report })
