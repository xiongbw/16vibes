import type { Progress } from '../local/coverage.js'
import type { Language } from '../report/copy.js'
import { words } from './words.js'

export function CheckProgress({ progress, lang, cancel, highlights }: {
  highlights?: boolean
  progress: Progress
  lang: Language
  cancel: () => void
}) {
  const t = words(lang)
  const label = highlights && progress.stage === 'evaluating' ? t.findingHighlights :
    highlights && progress.stage === 'reporting' ? t.finishingHighlights : t[progress.stage]
  return <main className="working check-progress">
    <i className="brand-mark" aria-hidden="true"/>
    <h2 role="status">{label}{'file' in progress &&
      <span> {progress.file} / {progress.total}</span>}</h2>
    <button onClick={cancel}>{t.cancel}</button>
  </main>
}
