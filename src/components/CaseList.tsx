import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Pin } from 'lucide-react'
import { shortDate } from '../lib/docket'
import type { FullCaseRecord } from '../lib/judicialStore'
import { cn, StatusChip, useApp } from '../ui'

export function usePinnedCases() {
  const { user, toast } = useApp()
  const key = 'mercy_pinned_cases:' + user?.email.toLowerCase()
  const [pins, setPins] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem(key) || '[]')) }
    catch { return new Set() }
  })
  function toggle(id: string) {
    const next = new Set(pins)
    if (!next.delete(id)) next.add(id)
    setPins(next)
    try { localStorage.setItem(key, JSON.stringify([...next])) }
    catch { toast('Pins are available for this visit only.', 'info') }
  }
  return { pins, toggle }
}

interface Props {
  rows: FullCaseRecord[]
  pinned: ReturnType<typeof usePinnedCases>
  actions?: (item: FullCaseRecord) => ReactNode
}

export default function CaseList({ rows, pinned, actions }: Props) {
  return (
    <ul className="divide-y divide-border">
      {rows.map(c => {
        const saved = pinned.pins.has(c.id)
        const label = (saved ? 'Unpin ' : 'Pin ') + c.number
        return (
          <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3.5">
            <div className="flex w-full min-w-0 flex-1 basis-60 items-center gap-2">
              <button aria-pressed={saved} title={label} aria-label={label} onClick={() => pinned.toggle(c.id)}
                className={cn('shrink-0 cursor-pointer rounded-full p-2.5 hover:bg-background print:hidden', saved ? 'bg-orange-50 text-orange-800' : 'text-zinc-400 hover:text-zinc-900')}>
                <Pin className={cn('size-4', saved && 'fill-current')}/>
              </button>
              <Link className="min-w-0 flex-1 hover:underline" to={'/cases/' + encodeURIComponent(c.id)}>
                <div className="mb-1 break-words text-xs font-semibold text-zinc-600">{c.number} · {c.type}</div>
                <h3 className="text-sm font-bold leading-snug [overflow-wrap:anywhere]">{c.title}</h3>
                <p className="mt-1 text-xs text-zinc-500">{c.stage}</p>
              </Link>
            </div>
            <div className="flex w-full flex-row-reverse items-center justify-between gap-2 pl-11 text-xs sm:w-auto sm:flex-col sm:items-end sm:pl-0">
              {c.isClosed ? <span className="rounded-full bg-zinc-100 px-3 py-1 font-bold text-zinc-600">Closed</span> : <StatusChip s={c.status}/>}
              <span className="text-zinc-600">{c.isClosed ? 'Filed ' + shortDate(c.filingDate) : c.nextHearing ? shortDate(c.nextHearing) : 'Unscheduled'}</span>
            </div>
            {actions && <div className="flex flex-wrap items-center gap-1 print:hidden">{actions(c)}</div>}
          </li>
        )
      })}
    </ul>
  )
}
