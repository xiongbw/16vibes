import { useRef, useState } from 'react'
import { firstCustomDay, type Dates } from '../local/scope.js'
import type { Language } from '../report/copy.js'
import { words } from './words.js'

// UTC arithmetic keeps calendar labels independent of daylight saving transitions.
// The upper bound is the browser's local day, resolved by the scope page.
const monthIndex = (day: string) => Number(day.slice(0,4)) * 12 + Number(day.slice(5,7)) - 1
const first = monthIndex(firstCustomDay)
const pad = (n: number) => String(n).padStart(2,'0')

export function DateRange({ lang, today, dates, update }: {
  lang: Language; today: string; dates: Dates; update: (dates: Dates) => void
}) {
  const t = words(lang)
  const { from, through } = dates
  const last = monthIndex(today)
  const [month, setMonth] = useState(() => monthIndex(from || today))
  const [open, show] = useState(!through)
  const trigger = useRef<HTMLButtonElement>(null)
  const year = Math.floor(month / 12)
  const index = month % 12
  const offset = new Date(Date.UTC(year,index,1)).getUTCDay()
  const length = new Date(Date.UTC(year,index+1,0)).getUTCDate()
  const waiting = from && !through
  const prompt = waiting ? t.pickEnd : t.pickStart
  const months = new Intl.DateTimeFormat(lang,{ month:'short', timeZone:'UTC' })
  const weekdays = new Intl.DateTimeFormat(lang,{ weekday:'short', timeZone:'UTC' })
  function pick(day: string) {
    if (!waiting) {
      update({ ...dates, from:day, through:'' })
      return
    }
    update({ ...dates, from:day < from ? day : from, through:day < from ? from : day })
    show(false)
    trigger.current?.focus()
  }
  return <>
    <button ref={trigger} aria-expanded={open} onClick={() => show(!open)} aria-live="polite">
      {from ? from + ' — ' + (through || t.pickEnd) : prompt} <span aria-hidden="true">▾</span>
    </button>
    {open && <div className="calendar-row">
      <div className="calendar" role="group" aria-label={prompt} onKeyDown={e => {
        if (e.key === 'Escape') { show(false); trigger.current?.focus() }
      }}>
        <div className="calendar-controls">
          <button aria-label={t.prevMonth} disabled={month <= first} onClick={() => setMonth(month-1)}>‹</button>
          <select aria-label={t.yearLabel} value={year}
            onChange={e => setMonth(Math.min(last,Number(e.target.value)*12+index))}>
            {Array.from({length:Math.floor(last/12)-first/12+1},(_,i) =>
              <option key={i}>{first/12+i}</option>)}
          </select>
          <select aria-label={t.month} value={index} onChange={e => setMonth(year*12+Number(e.target.value))}>
            {Array.from({length:12},(_,i) => <option key={i} value={i} disabled={year*12+i > last}>
              {months.format(Date.UTC(year,i,1))}</option>)}
          </select>
          <button aria-label={t.nextMonth} disabled={month >= last} onClick={() => setMonth(month+1)}>›</button>
        </div>
        <div className="calendar-days">
          {Array.from({length:7},(_,i) => <small key={i}>{weekdays.format(Date.UTC(2023,0,1+i))}</small>)}
          {Array.from({length},(_,i) => {
            const day = year + '-' + pad(index+1) + '-' + pad(i+1)
            const edge = day === from || day === through
            return <button key={i} aria-label={day} disabled={day > today || day < firstCustomDay}
              style={i === 0 ? { gridColumnStart:offset+1 } : undefined}
              aria-pressed={edge || (day > from && day < through)}
              aria-current={day === today ? 'date' : undefined}
              className={edge ? 'edge' : ''} onClick={() => pick(day)}>{i+1}</button>
          })}
        </div>
      </div>
    </div>}
  </>
}
