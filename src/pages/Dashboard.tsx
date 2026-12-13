import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, ArrowUpRight, Briefcase, CalendarDays, FilePlus, FileText, Clock, Plus, AlertCircle } from 'lucide-react'
import CaseList, { usePinnedCases } from '../components/CaseList'
import HearingCalendar from '../components/HearingCalendar'
import { localDate, shortDate } from '../lib/docket'
import { judicialStore } from '../lib/judicialStore'
import { Card, cn, useApp } from '../ui'

export default function Dashboard() {
  const { user } = useApp()
  const pinned = usePinnedCases()
  const [now, setNow] = useState(() => new Date())
  const today = localDate(now)
  const [day, setDay] = useState<string>()
  const selected = day ?? today
  const [filter, setFilter] = useState<'active' | 'overdue' | 'pinned'>('active')
  const [, refresh] = useState(0)
  useEffect(() => judicialStore.subscribe(() => refresh(t => t + 1)), [])
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000)
    return () => window.clearInterval(timer)
  }, [])

  const cases = judicialStore.getCases()
  const active = cases.filter(c => !c.isClosed)
  const overdue = active.filter(c => c.status === 'overdue')
  const saved = cases.filter(c => pinned.pins.has(c.id))
  const rows = { pinned: saved, overdue, active }[filter].sort((a, b) =>
    Number(pinned.pins.has(b.id)) - Number(pinned.pins.has(a.id)) ||
    (a.nextHearing || '9999').localeCompare(b.nextHearing || '9999'))
  const counts = judicialStore.getHearingCountByDate()
  const hearings = judicialStore.getHearingsForDate(selected).sort((a,b) => a.time.localeCompare(b.time))
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening'
  const metrics = [
    { label: 'Active cases', value: active.length, to: '/cases?status=active', icon: Briefcase, color: 'bg-[#dce9fe]' },
    { label: 'Overdue cases', value: overdue.length, to: '/cases?status=overdue', icon: AlertCircle, color: 'bg-[#ffddd7]' },
    { label: 'Hearings today', value: counts[today] || 0, to: '/schedule', icon: CalendarDays, color: 'bg-[#ffedb5]' },
    { label: 'Documents', value: judicialStore.getDocuments().length, to: '/documents', icon: FileText, color: 'bg-[#d7eedc]' },
  ]

  return (
    <div className="space-y-5 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight [overflow-wrap:anywhere] lg:text-3xl">{greeting}, {user?.name}</h1>
          <p className="mt-1 text-sm text-zinc-600">{now.toLocaleDateString('en-IN', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'})}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {cases.length > 0 && <Link to="/documents" state={{ addDocument: true }} className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-3 text-xs font-bold hover:bg-zinc-50"><FilePlus className="size-4"/>Add document</Link>}
          <Link to="/case/new/details" className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-xs font-bold text-white hover:bg-black"><Plus className="size-4"/>New case</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map(item => (
          <Link key={item.label} to={item.to} className={cn('group rounded-3xl p-4 transition-shadow hover:shadow-md lg:p-5', item.color)}>
            <div className="mb-4 flex items-center justify-between">
              <item.icon className="size-5"/>
              <ArrowUpRight className="size-4 opacity-50 group-hover:opacity-100"/>
            </div>
            <strong className="block text-3xl font-extrabold tracking-tight">{item.value}</strong>
            <span className="text-[13px] font-semibold">{item.label}</span>
          </Link>
        ))}
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(320px,34%)]">
        <Card className="p-4 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold tracking-tight">Case files</h2>
            <Link to={'/cases?status=' + filter} className="flex items-center gap-2 text-xs font-bold hover:underline">View all <ArrowRight className="size-4"/></Link>
          </div>
          <div className="mt-4 flex flex-wrap gap-1 border-b border-border pb-4">
            {(['active', 'overdue', 'pinned'] as const).map(key => (
              <button type="button" key={key} onClick={() => setFilter(key)} aria-pressed={filter === key}
                className="cursor-pointer rounded-full px-3 py-2 text-xs font-bold capitalize text-zinc-600 hover:bg-zinc-100 aria-pressed:bg-primary aria-pressed:text-white">
                {key}
              </button>
            ))}
          </div>
          <CaseList rows={rows.slice(0, 6)} pinned={pinned}/>
          {!rows.length && <p role="status" className="py-12 text-center text-sm text-zinc-600">
            {filter === 'pinned' ? 'Use the pin next to a case to keep it here.' : filter === 'overdue' ? 'No overdue cases.' : 'No active cases.'}
          </p>}
        </Card>
        <Card className="p-4 sm:p-5">
          <HearingCalendar selected={selected} counts={counts} onSelect={setDay}/>
          <div className="my-4 flex items-center justify-between border-t border-border pt-4">
            <h2 className="font-bold">{selected === today ? 'Today' : shortDate(selected)}</h2>
            <Link to={'/schedule?date=' + selected} className="flex items-center gap-1 text-xs font-semibold hover:underline">Schedule <ArrowRight className="size-3.5"/></Link>
          </div>
          {hearings.length === 0 && <div className="mb-4 flex items-center gap-2 rounded-2xl bg-zinc-50 p-4 text-xs font-medium text-zinc-600"><Clock className="size-4"/>No hearings scheduled.</div>}
          {hearings.map(h => <Link key={h.id} to={'/cases/' + encodeURIComponent(h.caseId)} className="mb-3 flex items-start gap-3 rounded-xl py-1 text-xs hover:bg-zinc-50">
            <time className="rounded-lg bg-background p-2 font-bold">{h.time.slice(0,5)}</time>
            <div className="min-w-0"><p className="font-bold">{h.caseNumber}</p><p className="mt-1 text-zinc-600">{h.stage} · {h.courtHall}</p></div>
          </Link>)}
          <Link to={'/schedule?date=' + selected} state={{ newHearing: true }} className="flex items-center justify-center gap-2 rounded-full bg-primary p-3 text-xs font-bold text-white hover:bg-black">
            <Plus className="size-4"/>Schedule hearing
          </Link>
        </Card>
      </div>
    </div>
  )
}
