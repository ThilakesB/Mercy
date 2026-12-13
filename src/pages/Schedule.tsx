import { useState, useEffect } from 'react'
import HearingCalendar from '../components/HearingCalendar'
import { localDate, parseDay, shortDate } from '../lib/docket'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import {
  Calendar as CalendarIcon,
  Clock,
  Plus,
  AlertTriangle,
  Gavel,
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Filter,
  ArrowRight,
  FileText,
  Building2,
  Shield,
  Layers,
  Sparkles,
  ExternalLink,
  User,
  Scale,
  Trash2,
} from 'lucide-react'
import {
  judicialStore,
  type HearingRecord,
  type FullCaseRecord,
} from '../lib/judicialStore'
import {
  Button,
  Card,
  CardHeader,
  Modal,
  PageHeader,
  Tag,
  Th,
  Td,
  Field,
  Input,
  Select,
  useApp,
} from '../ui'

export default function Schedule() {
  const { toast } = useApp()
  const [, setTick] = useState(0)

  useEffect(() => {
    return judicialStore.subscribe(() => setTick((t) => t + 1))
  }, [])

  const hearings = judicialStore.getHearings()
  const hearingCounts = judicialStore.getHearingCountByDate()
  const cases = judicialStore.getCases()

  const [params, setParams] = useSearchParams()
  const { state } = useLocation()
  const selectedDate = localDate(parseDay(params.get('date')) ?? new Date())
  const [viewScope, setViewScope] = useState<'selected' | 'all'>('selected')
  const [scheduleModalOpen, setScheduleModalOpen] = useState(state?.newHearing === true)
  const activeCases = cases.filter(c => !c.isClosed)

  function selectDate(date: string) {
    setParams({ date }, { replace: true })
    setViewScope('selected')
  }

  function openHearing() {
    setNewDate(selectedDate)
    setScheduleModalOpen(true)
  }

  // Quick Dossier Preview Modal
  const [selectedDossierCase, setSelectedDossierCase] = useState<FullCaseRecord | null>(null)

  // Reschedule or edits Modal
  const [adjournTargetHearing, setAdjournTargetHearing] = useState<HearingRecord | null>(null)
  const [adjournDate, setAdjournDate] = useState('')
  const [adjournTime, setAdjournTime] = useState('')
  const [adjournStage, setAdjournStage] = useState('')
  const [adjournHall, setAdjournHall] = useState('')
  const [adjournNotes, setAdjournNotes] = useState('')

  // New hearing form state
  const [targetCaseId, setTargetCaseId] = useState('')
  const [newDate, setNewDate] = useState(selectedDate)
  const [newTime, setNewTime] = useState('11:00')
  const [newStage, setNewStage] = useState('Evidence & Witness Examination')
  const [newHall, setNewHall] = useState('Hall 04 (Main Sessions)')
  const [newNotes, setNewNotes] = useState('')
  const [attachAlarm, setAttachAlarm] = useState(true)
  const [alarmUrgency, setAlarmUrgency] = useState<'INFO' | 'WARNING' | 'STATUTORY_CRITICAL'>('WARNING')

  const selectedDateHearings = hearings.filter(h => h.date === selectedDate)
  const displayedHearings = (viewScope === 'selected' ? selectedDateHearings : [...hearings])
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))

  const handleCreateHearing = (e: React.FormEvent) => {
    e.preventDefault()
    const item = activeCases.find(c => c.id === targetCaseId)
    if (!item) {
      toast('Please select a valid case', 'bad')
      return
    }

    const created = judicialStore.scheduleHearing({
      caseId: targetCaseId,
      date: newDate,
      time: newTime,
      stage: newStage,
      courtHall: newHall,
      judge: item.judge,
      notes: newNotes,
      setAlarm: attachAlarm,
      alarmUrgency,
    })

    toast(`Hearing scheduled for ${created.caseNumber} on ${created.date}`, 'ok')
    selectDate(newDate)
    setNewNotes('')
    setTargetCaseId('')
    setScheduleModalOpen(false)
  }

  const handleSaveAdjournment = (e: React.FormEvent) => {
    e.preventDefault()
    if (!adjournTargetHearing) return

    judicialStore.updateHearing(adjournTargetHearing.id, {
      date: adjournDate,
      time: adjournTime,
      stage: adjournStage,
      courtHall: adjournHall,
      benchNotes: adjournNotes,
    })

    toast(`Updated hearing order for ${adjournTargetHearing.caseNumber}`, 'ok')
    selectDate(adjournDate)
    setAdjournTargetHearing(null)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Schedule"
        sub="Select a day to see its hearings or view the full roster."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="coral"
              size="md"
              onClick={openHearing}
            >
              <Plus className="size-4" />
              <span>Schedule Hearing</span>
            </Button>
          </div>
        }
      />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(310px,34%)_minmax(0,1fr)]">
        <Card className="p-4 sm:p-6">
          <HearingCalendar selected={selectedDate} counts={hearingCounts} onSelect={selectDate}/>
        </Card>
        {/* Right: Detailed, Big, Simple Docket List For All Matters */}
        <div className="space-y-4">
          <Card className="p-4 sm:p-6">
            {/* Header with scope toggle pills and Add Matter action */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-black/[0.06] mb-6">
              <div>
                <h3 className="text-base sm:text-lg font-black text-foreground">
                  {viewScope === 'selected' ? `Hearings on ${shortDate(selectedDate)}` : 'All hearings'}
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {displayedHearings.length} {displayedHearings.length === 1 ? 'matter' : 'matters'} listed in bench schedule
                </p>
              </div>

              <div className="flex items-center gap-2">
                {/* Scope Switcher: Selected Date vs All Matters ("its for all") */}
                <div className="flex items-center bg-[#FAF7F0] p-1 rounded-full border border-black/[0.06]">
                  <button
                    type="button"
                    onClick={() => setViewScope('selected')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      viewScope === 'selected'
                        ? 'bg-zinc-900 text-white shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    Day ({selectedDateHearings.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewScope('all')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      viewScope === 'all'
                        ? 'bg-zinc-900 text-white shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    All Matters ({hearings.length})
                  </button>
                </div>


              </div>
            </div>

            {displayedHearings.length === 0 ? (
              <div className="py-10 text-center text-xs text-zinc-400 space-y-2">
                <CalendarIcon className="size-8 mx-auto text-zinc-300 stroke-[1.5]" />
                <p className="font-semibold text-zinc-600">{viewScope === 'all' ? 'No hearings yet.' : 'No hearings on ' + shortDate(selectedDate) + '.'}</p>
                <p className="text-[11px] text-zinc-400"><button className="cursor-pointer font-bold text-zinc-700 underline" onClick={openHearing}>Schedule a hearing</button></p>
              </div>
            ) : (
              <div className="space-y-5">
                {displayedHearings.map((h, i) => {
                  const targetCase = cases.find(c => c.id === h.caseId)
                  return (
                    <article key={h.id} className="space-y-3 rounded-2xl border border-border p-4">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                        <time className="rounded-full bg-background px-3 py-1.5">{viewScope === 'all' && shortDate(h.date) + ' · '}{h.time.slice(0,5)}</time>
                        <span>{h.caseNumber}</span>
                        {h.hasAlarm && <Bell aria-label="Reminder set" className="size-4 text-rose-600"/>}
                      </div>
                      <div>
                        <h4 className="font-bold [overflow-wrap:anywhere]">{h.caseTitle}</h4>
                        <p className="mt-1 text-xs text-zinc-600">{h.stage} · {h.courtHall}</p>
                      </div>
                      {h.benchNotes && <p className="rounded-xl bg-zinc-50 p-3 text-xs">{h.benchNotes}</p>}
                      <div className="flex flex-wrap items-center gap-2">
                        {targetCase && <>
                          <Link to={'/cases/' + encodeURIComponent(h.caseId)} className="rounded-full bg-primary px-4 py-2.5 text-xs font-bold text-white">Open case</Link>
                          <Button variant="outline" onClick={() => setSelectedDossierCase(targetCase)}>Preview</Button>
                        </>}
                          <button
                            type="button"
                            onClick={() => {
                              setAdjournTargetHearing(h)
                              setAdjournDate(h.date)
                              setAdjournTime(h.time)
                              setAdjournStage(h.stage)
                              setAdjournHall(h.courtHall)
                              setAdjournNotes(h.benchNotes || '')
                            }}
                            className="px-4 py-2.5 rounded-full bg-white text-zinc-900 hover:bg-zinc-100 border border-black/10 font-bold text-xs inline-flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                          >
                            <CalendarIcon className="size-3.5 text-zinc-700" />
                            <span>Reschedule or edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Delete hearing listing for ${h.caseNumber} (${h.date} ${h.time})?`)) {
                                judicialStore.deleteHearing(h.id)
                                toast('Hearing removed from docket schedule', 'ok')
                              }
                            }}
                            className="px-3.5 py-2.5 rounded-full bg-white text-rose-600 hover:bg-rose-50 border border-rose-200 font-bold text-xs inline-flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                            title="Remove hearing from schedule"
                          >
                            <Trash2 className="size-3.5 text-rose-500" />
                            <span>Delete</span>
                          </button>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Quick Dossier Modal */}
      {selectedDossierCase && (
        <Modal
          open={Boolean(selectedDossierCase)}
          onClose={() => setSelectedDossierCase(null)}
          title={`Case Dossier Summary — ${selectedDossierCase.number}`}
          size="lg"
        >
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-2xl bg-[#FAF7F0] border border-black/5 space-y-2">
              <h4 className="font-extrabold text-sm text-foreground">
                {selectedDossierCase.title}
              </h4>
              <div className="flex flex-wrap gap-2 text-[11px]">
                <span className="px-2.5 py-0.5 rounded-full bg-zinc-200 text-zinc-800 font-bold">
                  {selectedDossierCase.court}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold">
                  FIR: {selectedDossierCase.fir.no} ({selectedDossierCase.fir.date})
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                  Status: {selectedDossierCase.status.toUpperCase()}
                </span>
              </div>
            </div>

            {/* Parties */}
            <div>
              <span className="font-black text-zinc-500 uppercase tracking-wider text-[10px] block mb-1">
                Listed Parties &amp; Accused
              </span>
              <div className="grid sm:grid-cols-2 gap-2">
                {selectedDossierCase.parties.map((p, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl border border-black/5 bg-zinc-50">
                    <span className="text-[10px] text-zinc-400 block font-bold">{p.role}</span>
                    <span className="font-bold text-zinc-900">{p.name}</span>
                    {p.custody && (
                      <span className="text-[10px] text-zinc-500 block">Custody: {p.custody}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Admitted Evidence */}
            {selectedDossierCase.evidence.length > 0 && (
              <div>
                <span className="font-black text-zinc-500 uppercase tracking-wider text-[10px] block mb-1">
                  Admitted Evidence &amp; Exhibits ({selectedDossierCase.evidence.length})
                </span>
                <div className="space-y-1.5">
                  {selectedDossierCase.evidence.map((ev) => (
                    <div key={ev.id} className="p-2.5 rounded-xl border border-black/5 bg-white flex items-center justify-between">
                      <div>
                        <span className="font-mono font-bold text-zinc-900 mr-2">{ev.code}</span>
                        <span className="font-medium text-zinc-700">{ev.title}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                        {ev.admission.toUpperCase()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-black/5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedDossierCase(null)}
              >
                Close
              </Button>
              <Link to={`/cases/${selectedDossierCase.id}`}>
                <Button variant="primary" size="sm">
                  View Full Case File →
                </Button>
              </Link>
            </div>
          </div>
        </Modal>
      )}

      {/* Reschedule or edits Modal */}
      {adjournTargetHearing && (
        <Modal
          open={Boolean(adjournTargetHearing)}
          onClose={() => setAdjournTargetHearing(null)}
          title={`Adjourn / Update Order for ${adjournTargetHearing.caseNumber}`}
          size="md"
        >
          <form onSubmit={handleSaveAdjournment} className="space-y-4 text-xs">
            <div className="p-3 rounded-2xl bg-zinc-50 border border-black/5 font-bold text-xs text-zinc-900">
              {adjournTargetHearing.caseTitle}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Hearing Date">
                <Input
                  type="date"
                  value={adjournDate}
                  onChange={(e) => setAdjournDate(e.target.value)}
                  required
                />
              </Field>
              <Field label="Time Slot">
                <Input
                  type="time"
                  value={adjournTime}
                  onChange={(e) => setAdjournTime(e.target.value)}
                  required
                />
              </Field>
            </div>

            <Field label="Hearing Stage / Purpose">
              <Select
                value={adjournStage}
                onChange={(e) => setAdjournStage(e.target.value)}
                className="w-full"
              >
                <option>Remand Production &amp; Custody Review</option>
                <option>Remand Production &amp; FSL Direction</option>
                <option>Bail Hearing / Discharge Application</option>
                <option>Charge Framing &amp; Plea Recording</option>
                <option>Evidence &amp; Witness Examination</option>
                <option>Cross Examination of Lead IO</option>
                <option>Victim Evidence (In-Camera Preparation)</option>
                <option>Victim Deposition (In-Camera Section 35)</option>
                <option>Final Arguments &amp; Written Submissions</option>
                <option>Pronouncement of Judgment &amp; Sentence</option>
              </Select>
            </Field>

            <Field label="Court Hall Assignment">
              <Input
                value={adjournHall}
                onChange={(e) => setAdjournHall(e.target.value)}
                placeholder="e.g. Hall 04 (Main Sessions)"
              />
            </Field>

            <Field label="Bench Order &amp; Direction Notes">
              <Input
                value={adjournNotes}
                onChange={(e) => setAdjournNotes(e.target.value)}
                placeholder="e.g. Accused produced via VC. Remand extended by 14 days."
              />
            </Field>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-black/5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAdjournTargetHearing(null)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="coral" size="sm">
                Save Bench Direction
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Schedule Hearing Modal */}
      <Modal
        open={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        title="Schedule or List New Hearing"
        size="md"
      >
        {activeCases.length === 0 ? (
          <p>No active cases. <Link className="font-bold underline" to="/case/new/details">Create a case first</Link></p>
        ) : <form onSubmit={handleCreateHearing} className="space-y-4 text-xs">
          <Field label="Target Judicial Case">
            <Select
              value={targetCaseId}
              onChange={(e) => setTargetCaseId(e.target.value)}
              required
              className="w-full"
            >
              <option value="">Select an active case</option>
              {activeCases.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.number} — {c.title.slice(0, 48)}
                </option>
              ))}
            </Select>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Hearing Date">
              <Input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                required
              />
            </Field>
            <Field label="Time Slot">
              <Input
                type="time"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                required
              />
            </Field>
          </div>

          <Field label="Hearing Stage / Purpose">
            <Select
              value={newStage}
              onChange={(e) => setNewStage(e.target.value)}
              className="w-full"
            >
              <option>Remand Production &amp; Custody Review</option>
              <option>Bail Hearing / Discharge Application</option>
              <option>Charge Framing &amp; Plea Recording</option>
              <option>Evidence &amp; Witness Examination</option>
              <option>Cross Examination of Investigating Officer</option>
              <option>Victim Deposition (In-Camera Section 35)</option>
              <option>Final Arguments &amp; Written Submissions</option>
              <option>Pronouncement of Judgment &amp; Sentence</option>
            </Select>
          </Field>

          <Field label="Court Hall Assignment">
            <Input
              value={newHall}
              onChange={(e) => setNewHall(e.target.value)}
              placeholder="e.g. Hall 04 (Main Sessions)"
            />
          </Field>

          <Field label="Bench Notes">
            <Input
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder="e.g. Summons issued to chemical examiner"
            />
          </Field>

          <div className="rounded-2xl border border-black/8 bg-zinc-50 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-foreground">
                Set Reminder Alarm &amp; Notification
              </span>
              <input
                type="checkbox"
                checked={attachAlarm}
                onChange={(e) => setAttachAlarm(e.target.checked)}
                className="size-4 accent-[#FF5C5C]"
              />
            </div>
            {attachAlarm && (
              <Field label="Alarm Urgency Tier">
                <Select
                  value={alarmUrgency}
                  onChange={(e) => setAlarmUrgency(e.target.value as any)}
                  className="w-full"
                >
                  <option value="INFO">Notice: 15m Prior</option>
                  <option value="WARNING">Warning: Remand / Evidence (1 Day Prior)</option>
                  <option value="STATUTORY_CRITICAL">Critical: Statutory Limitation Lapse</option>
                </Select>
              </Field>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-black/5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setScheduleModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="coral" size="sm">
              Save To Schedule
            </Button>
          </div>
        </form>}
      </Modal>
    </div>
  )
}
