import { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { localDate, parseDay, shortDate } from '../lib/docket'
import { cn } from '../ui'

interface Props {
  selected: string
  onSelect: (day: string) => void
  counts: Record<string, number>
}

export default function HearingCalendar({ selected, onSelect, counts }: Props) {
  const [view, setView] = useState(() => parseDay(selected) ?? new Date())
  useEffect(() => { setView(parseDay(selected) ?? new Date()) }, [selected])
  const year = view.getFullYear()
  const month = view.getMonth()
  const offset = (new Date(year, month, 1).getDay() + 6) % 7
  const days = new Date(year, month + 1, 0).getDate()
  const today = localDate()
  const shift = (delta: number) => setView(new Date(year, month + delta, 1))
  return (
    <section aria-label="Hearing calendar">
      <div className="mb-3 flex items-center justify-between gap-1">
        <h2 aria-live="polite" className="text-base font-extrabold tracking-tight">{view.toLocaleDateString('en-IN', {month: 'long', year: 'numeric'})}</h2>
        <div className="flex items-center gap-0.5">
          <button onClick={() => { setView(new Date()); onSelect(today) }} className="cursor-pointer rounded-full bg-zinc-100 px-2.5 py-1.5 text-xs font-bold hover:bg-zinc-200">Today</button>
          <button onClick={() => shift(-1)} aria-label="Previous month" className="cursor-pointer rounded-full p-2 hover:bg-zinc-100"><ChevronLeft className="size-4"/></button>
          <button onClick={() => shift(1)} aria-label="Next month" className="cursor-pointer rounded-full p-2 hover:bg-zinc-100"><ChevronRight className="size-4"/></button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center">
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(day =>
          <span key={day} className="py-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">{day}</span>)}
        {Array.from({length: Math.ceil((offset + days) / 7) * 7}, (_, i) => {
          const date = new Date(year, month, i + 1 - offset)
          const day = localDate(date)
          const count = counts[day] || 0
          const label = shortDate(day) + (count ? `, ${count} hearing${count === 1 ? '' : 's'}` : '')
          return (
            <button key={day} aria-pressed={selected === day} aria-current={day === today ? 'date' : undefined}
              title={label} aria-label={label} onClick={() => { setView(date); onSelect(day) }}
              className={cn('relative mx-auto grid aspect-square w-full max-w-10 cursor-pointer place-items-center rounded-full text-xs font-semibold',
                selected === day ? 'bg-primary text-white' : day === today ? 'bg-rose-50 text-rose-800 ring-1 ring-rose-300' :
                date.getMonth() === month ? 'hover:bg-zinc-100' : 'text-zinc-400 hover:bg-zinc-100')}>
              {date.getDate()}
              {count > 0 && <span className="absolute bottom-1 flex gap-0.5">
                {Array.from({length: Math.min(count, 3)}, (_, j) => <span key={j} className="size-1 rounded-full bg-accent"/>)}
              </span>}
            </button>
          )
        })}
      </div>
    </section>
  )
}
