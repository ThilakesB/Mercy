import type { FullCaseRecord, StatutoryLaw } from './judicialStore'

export function localDate(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

export function parseDay(value: string | null) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const date = new Date(value + 'T00:00:00')
  return localDate(date) === value ? date : null
}

export function shortDate(value: string) {
  return parseDay(value)?.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) || 'Unscheduled'
}

// Keep names in their original script. Permit alternate spacing in case numbers and citations.
const normalize = (text: string) => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').trim()

export function matchesQuery(query: string, fields: (string | undefined)[]) {
  const terms = normalize(query)
  if (!terms) return !query.trim()
  const text = normalize(fields.filter(Boolean).join(' '))
  return terms.split(' ').every(term => text.includes(term)) ||
    text.replace(/ /g, '').includes(terms.replace(/ /g, ''))
}

export function matchesCase(c: FullCaseRecord, query: string) {
  if (!query.trim()) return true
  return matchesQuery(query, [
    c.number, c.title, c.court, c.policeStation, c.io?.name, c.fir?.no, c.stage, ...c.acts,
    ...c.parties.filter(p => !p.masked).flatMap(p => [p.name, p.crimId]),
  ])
}

export function matchesLaw(law: StatutoryLaw, query: string) {
  return matchesQuery(query, [law.actCode, law.section, law.actName, law.title, law.description])
}
