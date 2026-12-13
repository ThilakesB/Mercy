import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router'
import {
  Bell, BookOpenText, Briefcase, CalendarDays, FileCheck, FileText, Gavel, LayoutDashboard,
  LogOut, Menu, PanelLeftClose, PanelLeftOpen, Plus, Scale, Settings, Sparkles, Users2, X,
} from 'lucide-react'
import GlobalSearch from './components/GlobalSearch'
import { judicialStore } from './lib/judicialStore'
import { cn, useApp } from './ui'

const work = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/case/new/details', label: 'New case', icon: Plus },
  { to: '/schedule', label: 'Schedule', icon: CalendarDays },
  { to: '/cases', label: 'Case files', icon: Briefcase },
  { to: '/criminals', label: 'Criminals', icon: Users2 },
  { to: '/lawyers', label: 'Lawyers', icon: Scale },
]
const tools = [
  { to: '/research', label: 'AI precedents', icon: Sparkles },
  { to: '/law-reference', label: 'Law reference', icon: BookOpenText },
  { to: '/judgments', label: 'Judgments', icon: Gavel },
  { to: '/documents', label: 'Documents', icon: FileText },
  { to: '/cases/final-judgment', label: 'Final judgment', icon: FileCheck },
  { to: '/settings', label: 'Settings', icon: Settings },
]

function Sidebar({ close }: { close?: () => void }) {
  const { logout, user } = useApp()
  return (
    <div className="flex h-full flex-col gap-6 overflow-y-auto rounded-3xl bg-sidebar p-4 text-white">
      <div className="flex items-center justify-between px-2 pt-2">
        <Link to="/" onClick={close} className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight">
          <Scale className="size-6 text-accent"/> Mercy
        </Link>
        {close && <button aria-label="Close navigation" onClick={close} className="p-2"><X className="size-5"/></button>}
      </div>
      {[work, tools].map((items, i) =>
        <nav key={i} aria-label={i ? 'Court tools' : 'Workspace'} className="space-y-1">
          <div className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.15em] text-zinc-400">{i ? 'Court tools' : 'Workspace'}</div>
          {items.map(item => (
            <NavLink key={item.to} to={item.to} end onClick={close}
              className={({ isActive }) => cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-colors',
                isActive ? 'bg-white/10 text-white [&>svg]:text-accent' : 'text-zinc-300 hover:bg-white/5 hover:text-white')}>
              <item.icon className="size-4"/>{item.label}
            </NavLink>
          ))}
        </nav>)}
      <div className="mt-auto flex items-center gap-2 border-t border-white/10 pt-4">
        <Link to="/settings" onClick={close} className="min-w-0 flex-1 px-2" aria-label="Profile settings">
          <div className="truncate text-xs font-bold">{user?.name}</div>
          <div className="mt-1 truncate text-[11px] text-zinc-400">{user?.email}</div>
        </Link>
        <button type="button" title="Sign out" aria-label="Sign out" onClick={logout} className="cursor-pointer rounded-full p-3 hover:bg-white/10"><LogOut className="size-4"/></button>
      </div>
    </div>
  )
}

function Reminders() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const alarms = judicialStore.getAlarms()
  const unread = alarms.filter(a => !a.isAcknowledged).length
  useEffect(() => {
    if (!open) return
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  return (
    <div className="relative" ref={ref} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}
      onKeyDown={e => { if (e.key === 'Escape') { setOpen(false); trigger.current?.focus() } }}>
      <button ref={trigger} type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        aria-label={`Reminders, ${unread} unread`} title="Reminders"
        className="grid size-11 cursor-pointer place-items-center rounded-full border border-black/10 bg-white shadow-xs hover:border-black/25">
        <Bell className="size-5"/>
        {unread > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-rose-600 px-1.5 text-[11px] font-bold leading-5 text-white">{unread}</span>}
      </button>
      {open && <section aria-label="Reminders" className="absolute right-0 z-40 mt-2 w-[min(360px,92vw)] rounded-3xl border border-border bg-white p-4 shadow-xl">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-bold">Reminders</h2>
          <button aria-label="Close reminders" onClick={() => { setOpen(false); trigger.current?.focus() }} className="cursor-pointer rounded-full bg-zinc-100 p-2"><X className="size-4"/></button>
        </div>
        <div className="max-h-[55dvh] divide-y divide-border overflow-y-auto">
          {!alarms.length && <p className="py-6 text-center text-sm text-zinc-500">No reminders yet.</p>}
          {alarms.map(a => <div key={a.id} className="space-y-1.5 py-3 text-xs">
            <div className="flex flex-wrap justify-between gap-2 font-bold">
              <span className={a.urgency === 'STATUTORY_CRITICAL' ? 'text-rose-700' : 'text-zinc-600'}>{a.urgency.replace(/_/g, ' ')}</span>
              <time>{a.triggerTime}</time>
            </div>
            <h3 className="font-semibold">{a.title}</h3>
            <p className="text-zinc-600">{a.message}</p>
            {a.isAcknowledged ? <span className="text-emerald-700">Acknowledged</span> :
              <button className="cursor-pointer py-1 font-bold underline" onClick={() => { trigger.current?.focus(); judicialStore.acknowledgeAlarm(a.id) }}>Acknowledge</button>}
          </div>)}
        </div>
        <Link to="/schedule" onClick={() => setOpen(false)} className="mt-2 block rounded-xl bg-primary p-3 text-center text-xs font-bold text-white">Open schedule</Link>
      </section>}
    </div>
  )
}

export default function Layout() {
  const { authed, isAuthReady } = useApp()
  const location = useLocation()
  const mobile = useRef<HTMLDialogElement>(null)
  const [hidden, setHidden] = useState(() => localStorage.getItem('mercy_sidebar_hidden') === 'true')
  const [, setTick] = useState(0)
  useEffect(() => judicialStore.subscribe(() => setTick(t => t + 1)), [])
  useEffect(() => { localStorage.setItem('mercy_sidebar_hidden', String(hidden)) }, [hidden])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'b' || window.innerWidth < 768) return
      if ((e.target as Element).closest?.('input, textarea, select, [contenteditable], dialog')) return
      e.preventDefault()
      setHidden(value => !value)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => { window.scrollTo(0, 0) }, [location.pathname])

  if (!isAuthReady) return <div role="status" className="grid min-h-dvh place-items-center">Checking your session…</div>
  if (!authed) return <Navigate to="/login" replace state={{ from: location.pathname + location.search + location.hash }}/>

  return (
    <div className="flex min-h-dvh gap-6 p-4 md:gap-5 lg:gap-8">
      {!hidden && <aside className="sticky top-4 hidden h-[calc(100dvh-2rem)] w-52 shrink-0 md:block lg:w-56"><Sidebar/></aside>}
      <dialog ref={mobile} aria-label="Navigation" className="m-3 h-[calc(100dvh-1.5rem)] max-h-none w-64 rounded-3xl bg-transparent backdrop:bg-black/40"
        onClick={e => { if (e.target === e.currentTarget) mobile.current?.close() }}>
        <Sidebar close={() => mobile.current?.close()}/>
      </dialog>
      <div className="min-w-0 flex-1 lg:pr-4">
        <header className="mb-6 flex items-center gap-2 pt-1 md:gap-4 md:pt-2">
          <button type="button" aria-label="Open navigation" className="grid size-10 shrink-0 place-items-center md:hidden" onClick={() => mobile.current?.showModal()}><Menu className="size-5"/></button>
          <button type="button" title={hidden ? 'Show sidebar (Ctrl+B)' : 'Hide sidebar (Ctrl+B)'} aria-expanded={!hidden}
            onClick={() => setHidden(!hidden)} className="hidden size-10 cursor-pointer place-items-center rounded-xl text-zinc-600 hover:bg-black/5 md:grid">
            {hidden ? <PanelLeftOpen className="size-5"/> : <PanelLeftClose className="size-5"/>}
          </button>
          <GlobalSearch pages={[...work, ...tools]}/>
          <div className="ml-auto flex items-center gap-3">
            <Link to="/settings" title="Settings" className="hidden rounded-full p-3 text-zinc-600 hover:bg-black/5 sm:block"><Settings className="size-5"/></Link>
            <Reminders/>
          </div>
        </header>
        <main><Outlet/></main>
      </div>
    </div>
  )
}
