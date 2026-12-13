import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Plus, Search, ArrowUpRight, Edit2, Trash2, FileText, Printer } from 'lucide-react'
import { matchesCase } from '../lib/docket'
import CaseList, { usePinnedCases } from '../components/CaseList'
import { judicialStore, type FullCaseRecord } from '../lib/judicialStore'
import { Button, Card, EmptyState, Input, PageHeader, Select, Modal, Field, useApp } from '../ui'
import OfficialCaseDocument from '../components/OfficialCaseDocument'
import ComprehensiveCaseIntakeModal from '../components/ComprehensiveCaseIntakeModal'

export default function Cases() {
  const { toast } = useApp()
  const [, setTick] = useState(0)

  useEffect(() => {
    return judicialStore.subscribe(() => setTick((t) => t + 1))
  }, [])

  const cases = judicialStore.getCases()

  const [params, setParams] = useSearchParams()
  const filter = params.get('status') ?? ''
  const status = ['active', 'overdue', 'warning', 'closed', 'pinned'].includes(filter) ? filter : 'all'
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const [sort, setSort] = useState('hearing')
  const pinned = usePinnedCases()
  function clearFilters() {
    setQ('')
    setType('')
    setParams({}, {replace: true})
  }

  // Selected Case for Official Master Document View
  const [viewingDocCase, setViewingDocCase] = useState<FullCaseRecord | null>(null)

  // Edit Case Modal State
  const [editingCase, setEditingCase] = useState<FullCaseRecord | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editType, setEditType] = useState<'Criminal' | 'POCSO' | 'Matrimonial' | 'Civil'>('Criminal')
  const [editStage, setEditStage] = useState('')
  const [editStatus, setEditStatus] = useState<'ontrack' | 'warning' | 'overdue'>('ontrack')
  const [editNextHearing, setEditNextHearing] = useState('')
  const [editPoliceStation, setEditPoliceStation] = useState('')
  const [editIoName, setEditIoName] = useState('')
  const [editActs, setEditActs] = useState('')

  // Delete Case Confirmation State
  const [deletingCase, setDeletingCase] = useState<FullCaseRecord | null>(null)

  // Quick Add Case Modal State
  const [isAddCaseOpen, setIsAddCaseOpen] = useState(false)

  const rows = cases.filter(c => {
    if (type && type !== c.type) return false
    if (status === 'pinned' && !pinned.pins.has(c.id)) return false
    if (status === 'active' && c.isClosed) return false
    if (status === 'closed' && !c.isClosed) return false
    if ((status === 'warning' || status === 'overdue') && (c.isClosed || c.status !== status)) return false
    return matchesCase(c, q)
  }).sort((a,b) => {
    if (sort === 'number') return a.number.localeCompare(b.number, undefined, {numeric: true})
    if (sort === 'filing') return b.filingDate.localeCompare(a.filingDate)
    return (a.nextHearing || '9999').localeCompare(b.nextHearing || '9999')
  })

  const openEditModal = (c: FullCaseRecord) => {
    setEditingCase(c)
    setEditTitle(c.title)
    setEditType(c.type)
    setEditStage(c.stage)
    setEditStatus(c.status)
    setEditNextHearing(c.nextHearing)
    setEditPoliceStation(c.policeStation)
    setEditIoName(c.io?.name || '')
    setEditActs(c.acts.join(', '))
  }

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCase) return

    judicialStore.updateCase(editingCase.id, {
      title: editTitle,
      type: editType,
      stage: editStage,
      status: editStatus,
      nextHearing: editNextHearing,
      policeStation: editPoliceStation,
      acts: editActs.split(',').map((s) => s.trim()).filter(Boolean),
      io: {
        ...editingCase.io,
        name: editIoName || editingCase.io.name,
        policeStation: editPoliceStation || editingCase.io.policeStation,
      },
    })

    toast(`Case ${editingCase.number} updated successfully!`, 'ok')
    setEditingCase(null)
  }

  const handleConfirmDelete = () => {
    if (!deletingCase) return
    const num = deletingCase.number
    const success = judicialStore.deleteCase(deletingCase.id)
    if (success) {
      if (pinned.pins.has(deletingCase.id)) pinned.toggle(deletingCase.id)
      toast(`Case ${num} deleted from docket registry`, 'ok')
      setDeletingCase(null)
    } else {
      toast('Failed to delete case', 'bad')
    }
  }

  return (
    <div className="space-y-5 pb-6">
      <PageHeader title="Case files" sub={`${cases.length} cases · ${cases.filter(c => !c.isClosed).length} active`}
        actions={<div className="flex flex-wrap items-center gap-2 print:hidden">
          <Button variant="outline" onClick={() => window.print()} aria-label="Print case list" title="Print case list"><Printer className="size-4"/></Button>
          <Link to="/cases/new" className="rounded-full border border-black/10 bg-white px-4 py-3 text-xs font-bold hover:bg-zinc-50">Auto-number wizard</Link>
          <Button onClick={() => setIsAddCaseOpen(true)}><Plus className="size-4"/>New case</Button>
        </div>}
      />
      <Card className="p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <label className="flex h-11 min-w-0 flex-1 basis-64 items-center gap-3 rounded-xl border border-black/15 px-3 focus-within:border-black">
            <Search className="size-4 shrink-0 text-zinc-500"/>
            <input type="search" className="min-w-0 flex-1 bg-transparent text-base focus-visible:outline-none sm:text-sm"
              aria-label="Search case files" placeholder="Case number, party, officer or act" value={q} onChange={e => setQ(e.target.value)} />
          </label>
          <select value={type} onChange={e => setType(e.target.value)} aria-label="Case type" className="h-11 max-w-full cursor-pointer rounded-xl border border-black/15 px-3 text-xs font-semibold">
            <option value="">All types</option>
            {['Criminal','POCSO','Matrimonial','Civil'].map(kind => <option key={kind}>{kind}</option>)}
          </select>
          <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort cases" className="h-11 max-w-full cursor-pointer rounded-xl border border-black/15 px-3 text-xs font-semibold">
            <option value="hearing">Next hearing</option>
            <option value="number">Case number</option>
            <option value="filing">Newest filed</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-4">
          <div className="flex flex-wrap items-center gap-1 print:hidden">
            {['all','active','overdue','warning','closed','pinned'].map(key =>
              <button key={key} aria-pressed={status === key} onClick={() => setParams(key === 'all' ? {} : {status: key}, {replace:true})}
                className="cursor-pointer rounded-full px-3 py-2 text-xs font-bold capitalize text-zinc-600 hover:bg-zinc-100 aria-pressed:bg-primary aria-pressed:text-white">
                {key}
              </button>)}
          </div>
          <div className="flex items-center gap-3 text-xs text-zinc-600">
            <span role="status">{rows.length} of {cases.length} cases</span>
            {(q || type || status !== 'all') && <button onClick={clearFilters} className="cursor-pointer font-semibold underline print:hidden">Clear filters</button>}
          </div>
        </div>
        {rows.length === 0 && <EmptyState title={cases.length ? 'No matching cases' : 'No cases yet'}
          action={cases.length ? <Button variant="outline" onClick={clearFilters}>Show all cases</Button> :
            <Button onClick={() => setIsAddCaseOpen(true)}>Create a case</Button>}/>}
        <CaseList rows={rows} pinned={pinned} actions={c => <>
          <button onClick={() => setViewingDocCase(c)} className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-zinc-100 px-3 py-2.5 text-xs font-semibold hover:bg-zinc-200">
            <FileText className="size-4"/>Case document
          </button>
          <Link to={'/case/' + encodeURIComponent(c.id)} className="rounded-full p-2.5 hover:bg-zinc-100" title="Case overview" aria-label={'Overview of ' + c.number}><ArrowUpRight className="size-4"/></Link>
          <button onClick={() => openEditModal(c)} title="Edit case" aria-label={'Edit ' + c.number} className="cursor-pointer rounded-full p-2.5 hover:bg-zinc-100"><Edit2 className="size-4"/></button>
          <button onClick={() => setDeletingCase(c)} title="Delete case" aria-label={'Delete ' + c.number} className="cursor-pointer rounded-full p-2.5 text-rose-700 hover:bg-rose-50"><Trash2 className="size-4"/></button>
        </>}/>
      </Card>
      {/* MODAL: OFFICIAL CASE RECORD & DOSSIER (TOTAL INFO OF THE CASE)            */}
      {/* ========================================================================= */}
      {viewingDocCase && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="w-full max-w-5xl my-auto animate-in fade-in zoom-in-95 duration-150">
            <OfficialCaseDocument
              caseItem={viewingDocCase}
              onClose={() => setViewingDocCase(null)}
              isModal={true}
            />
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: EDIT CASE DOCKET                                                   */}
      {/* ========================================================================= */}
      {editingCase && (
        <Modal
          open={!!editingCase}
          onClose={() => setEditingCase(null)}
          title={`Edit Case Docket: ${editingCase.number}`}
          size="lg"
        >
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <Field label="Standardized Cause Title">
              <Input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                required
              />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Case Type">
                <Select
                  value={editType}
                  onChange={(e) => setEditType(e.target.value as any)}
                  className="w-full"
                >
                  <option value="Criminal">Criminal Sessions</option>
                  <option value="POCSO">POCSO Special Court</option>
                  <option value="Matrimonial">Matrimonial / Family</option>
                  <option value="Civil">Civil Suit</option>
                </Select>
              </Field>

              <Field label="Trial Stage">
                <Input
                  value={editStage}
                  onChange={(e) => setEditStage(e.target.value)}
                  required
                />
              </Field>

              <Field label="Trial Status">
                <Select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as any)}
                  className="w-full"
                >
                  <option value="ontrack">On Track</option>
                  <option value="warning">Warning / Hearing Delayed</option>
                  <option value="overdue">Statutory Default Overdue</option>
                </Select>
              </Field>

              <Field label="Next Hearing Date">
                <Input
                  type="date"
                  value={editNextHearing}
                  onChange={(e) => setEditNextHearing(e.target.value)}
                  required
                />
              </Field>

              <Field label="Police Station">
                <Input
                  value={editPoliceStation}
                  onChange={(e) => setEditPoliceStation(e.target.value)}
                  required
                />
              </Field>

              <Field label="Lead IO Name">
                <Input
                  value={editIoName}
                  onChange={(e) => setEditIoName(e.target.value)}
                  required
                />
              </Field>
            </div>

            <Field label="Statutory Acts (Comma separated)">
              <Input
                value={editActs}
                onChange={(e) => setEditActs(e.target.value)}
                placeholder="e.g. BNS s.103, Arms Act s.25"
              />
            </Field>

            <div className="flex justify-end gap-2 pt-4 border-t border-black/10">
              <Button variant="outline" type="button" onClick={() => setEditingCase(null)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                Save Changes
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* ========================================================================= */}
      {/* MODAL: INTAKE NEW CASE                                                    */}
      {/* ========================================================================= */}
      {isAddCaseOpen && <ComprehensiveCaseIntakeModal
        open onClose={() => setIsAddCaseOpen(false)} onSuccess={clearFilters}
      />}

      {/* ========================================================================= */}
      {/* MODAL: DELETE CONFIRMATION                                                */}
      {/* ========================================================================= */}
      {deletingCase && (
        <Modal
          open={!!deletingCase}
          onClose={() => setDeletingCase(null)}
          title="Confirm Docket Deletion"
        >
          <div className="space-y-4">
            <p className="text-xs text-zinc-600 leading-relaxed">
              Are you sure you want to delete case docket <strong className="text-black font-mono">{deletingCase.number}</strong> ({deletingCase.title}) from the active registry? This action will remove all linked documents and hearings.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setDeletingCase(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleConfirmDelete}
                className="bg-rose-600 hover:bg-rose-700 text-white"
              >
                Delete Docket
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
