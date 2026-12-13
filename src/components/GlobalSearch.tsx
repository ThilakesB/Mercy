import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { ArrowRight, BookOpenText, Briefcase, Search, User, X, type LucideIcon } from 'lucide-react'
import { matchesCase, matchesLaw, matchesQuery } from '../lib/docket'
import { judicialStore } from '../lib/judicialStore'
import { cn } from '../ui'

const categories = ['All', 'Cases', 'Criminals', 'Law'] as const
type Result = { label: string; detail: string; to: string; icon: LucideIcon }

export default function GlobalSearch({ pages }: { pages: { label: string; to: string; icon: LucideIcon }[] }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<typeof categories[number]>('All')
  const [active, setActive] = useState(0)
  const navigate = useNavigate()

  function open() {
    if (document.querySelector('dialog[open], [aria-modal="true"]')) return
    dialog.current?.showModal()
    input.current?.focus()
  }

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        open()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])

  const q = query.trim()
  const results: Result[] = []
  const all = category === 'All'
  if (all && !q) {
    for (const page of pages.slice(0, 4)) results.push({ ...page, detail: 'Quick link' })
  } else {
    const limit = all ? 4 : 30
    if (all || category === 'Cases') {
      for (const c of judicialStore.getCases().filter(c => matchesCase(c, q)).slice(0, limit)) {
        results.push({ label: c.number, detail: c.title, to: '/cases/' + encodeURIComponent(c.id), icon: Briefcase })
      }
    }
    if (all || category === 'Criminals') {
      for (const c of judicialStore.getCriminals().filter(c =>
        matchesQuery(q, [c.name, c.crimId, c.activeCaseNumber, ...c.aliases])
      ).slice(0, limit)) {
        results.push({ label: c.name, detail: c.crimId, to: '/criminals/' + encodeURIComponent(c.id), icon: User })
      }
    }
    if (all || category === 'Law') {
      for (const law of judicialStore.getStatutoryLaws().filter(l => matchesLaw(l, q)).slice(0, limit)) {
        results.push({ label: law.actCode + ' · ' + law.section, detail: law.title, to: '/law-reference?law=' + law.id, icon: BookOpenText })
      }
    }
    if (all) {
      for (const page of pages.filter(page => matchesQuery(q, [page.label]))) results.push({ ...page, detail: 'Go to page' })
    }
  }

  const selected = Math.min(active, results.length - 1)
  useEffect(() => {
    dialog.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [selected, query, category])

  function go(result: Result) {
    dialog.current?.close()
    navigate(result.to)
  }

  return (
    <>
      <button type="button" onClick={open} aria-label="Search Mercy" aria-keyshortcuts="Control+k Meta+k"
        className="flex h-11 min-w-0 max-w-xl flex-1 cursor-pointer items-center gap-3 rounded-full border border-black/10 bg-white px-4 text-sm text-zinc-500 shadow-xs hover:border-black/25">
        <Search className="size-4 shrink-0"/>
        <span className="hidden truncate sm:block">Search cases, people, laws or pages</span>
        <span className="sm:hidden">Search</span>
        <kbd className="ml-auto hidden shrink-0 rounded-lg border border-zinc-200 px-2 py-1 text-[11px] lg:block">Ctrl K</kbd>
      </button>
      <dialog ref={dialog} aria-label="Search Mercy" onClick={e => { if (e.target === e.currentTarget) dialog.current?.close() }}
        onClose={() => { setQuery(''); setCategory('All'); setActive(0) }}
        className="mx-auto mt-[8dvh] w-[min(620px,94vw)] rounded-3xl bg-white text-foreground shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-xs">
        <div className="p-3 sm:p-4">
          <div className="flex items-center gap-3 px-2">
            <Search className="size-5 shrink-0 text-zinc-500"/>
            <input ref={input} role="combobox" aria-label="Search Mercy" aria-controls="search-list" aria-expanded="true"
              aria-activedescendant={selected >= 0 ? 'result-' + selected : undefined}
              className="h-11 min-w-0 flex-1 text-base focus-visible:outline-none" placeholder="Type a name, number or section"
              autoComplete="off" value={query} onChange={e => { setQuery(e.target.value); setActive(0) }}
              onKeyDown={e => {
                if (e.nativeEvent.isComposing || !results.length) return
                if (e.key === 'Enter') {
                  e.preventDefault()
                  go(results[selected])
                }
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  e.preventDefault()
                  setActive((selected + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length)
                }
              }}/>
            <button type="button" aria-label="Close search" onClick={() => dialog.current?.close()} className="cursor-pointer rounded-full bg-zinc-100 p-2"><X className="size-4"/></button>
          </div>
          <div className="mb-2 flex flex-wrap gap-1 border-b border-border py-3">
            {categories.map(cat => <button key={cat} type="button" aria-pressed={category === cat}
              className={cn('cursor-pointer rounded-full px-3 py-2 text-xs font-semibold', category === cat ? 'bg-primary text-white' : 'text-zinc-600 hover:bg-zinc-100')}
              onClick={() => { setCategory(cat); setActive(0); input.current?.focus() }}>{cat}</button>)}
          </div>
          <div id="search-list" role="listbox" aria-label="Search results" className="max-h-[50dvh] overflow-y-auto">
            {results.map((result, index) =>
              <div key={result.to} id={'result-' + index} role="option" aria-selected={selected === index}
                className="flex cursor-pointer items-center gap-3 rounded-2xl p-3 hover:bg-zinc-50 aria-selected:bg-background"
                onClick={() => go(result)}>
                <result.icon className="size-4 shrink-0"/>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold">{result.label}</div>
                  <div className="truncate text-xs text-zinc-600">{result.detail}</div>
                </div>
                <ArrowRight className="size-4 shrink-0 text-zinc-500"/>
              </div>)}
          </div>
          {!results.length && <div role="status" className="py-8 text-center text-sm text-zinc-600">
            {q ? 'No matches. Try another name or number.' : 'No records in this category.'}
          </div>}
          <div className="hidden border-t border-border px-2 pt-3 text-xs text-zinc-500 sm:block">↑ ↓ to navigate · Enter to open · Esc to close</div>
        </div>
      </dialog>
    </>
  )
}
