import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { runDailyBatch, type BatchRun, type ContactEvent, type Dataset, type ISODate, type Status } from '../engine'
import { seedDataset } from '../data/seedDataset'
import { load, remove, save } from './storage'
import { todayISO } from './today'

/** Lo que se guarda del dataset: el seed se reconstruye (con fechas al día); un CSV se guarda completo. */
type StoredDataset = { source: 'seed' } | (Dataset & { source: 'csv'; asOf?: ISODate })

export type RunTrigger = 'automática' | 'manual'
export type StoredRun = BatchRun & { trigger: RunTrigger }

interface StoreValue {
  today: ISODate
  dataset: Dataset
  /** Fecha de corte por defecto: hoy, o la fijada al importar un CSV histórico. */
  defaultAsOf: ISODate
  contacts: ContactEvent[]
  runs: StoredRun[]
  latestRun: StoredRun | null
  sender: string
  setSender: (s: string) => void
  runBatch: (asOf?: ISODate, trigger?: RunTrigger) => StoredRun
  markContacted: (clientId: string, status: Status) => void
  undoContact: (clientId: string) => void
  importDataset: (dataset: Dataset, asOf?: ISODate) => void
  resetToSeed: () => void
}

const StoreContext = createContext<StoreValue | null>(null)
const MAX_RUNS = 10

function materialize(stored: StoredDataset, today: ISODate): { dataset: Dataset; seedContacts: ContactEvent[]; asOf: ISODate } {
  if (stored.source === 'seed') {
    const { dataset, contacts } = seedDataset(today)
    return { dataset, seedContacts: contacts, asOf: today }
  }
  const { asOf, ...dataset } = stored
  return { dataset, seedContacts: [], asOf: asOf ?? today }
}

let runCounter = 0
function newRunId(): string {
  runCounter++
  return `${Date.now().toString(36).slice(-5)}${runCounter}`.toUpperCase()
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const today = todayISO()
  const [stored, setStored] = useState<StoredDataset>(() => load<StoredDataset>('dataset', { source: 'seed' }))
  const base = useMemo(() => materialize(stored, today), [stored, today])
  // Contactos: los del usuario se guardan; los del seed se recalculan con fechas al día.
  const [userContacts, setUserContacts] = useState<ContactEvent[]>(() => load<ContactEvent[]>('contacts', []))
  const [runs, setRuns] = useState<StoredRun[]>(() => load<StoredRun[]>('runs', []))
  const [sender, setSenderState] = useState<string>(() => load<string>('sender', 'Distribuidora Yunta Demo'))

  const contacts = useMemo(() => [...base.seedContacts, ...userContacts], [base.seedContacts, userContacts])

  useEffect(() => save('contacts', userContacts), [userContacts])
  useEffect(() => {
    // Solo la última corrida guarda las alertas completas; las anteriores, el resumen.
    save('runs', runs.map((r, i) => (i === 0 ? r : { ...r, alerts: [] })))
  }, [runs])

  const setSender = useCallback((s: string) => {
    setSenderState(s)
    save('sender', s)
  }, [])

  const runBatch = useCallback(
    (asOf: ISODate = base.asOf, trigger: RunTrigger = 'manual') => {
      const t0 = performance.now()
      const previous = runs[0]?.source === base.dataset.source ? runs[0] : null
      const result = runDailyBatch({
        dataset: base.dataset,
        asOf,
        previous: previous && previous.alerts.length ? previous : null,
        runId: newRunId(),
        startedAt: new Date().toISOString(),
      })
      const durationMs = Math.max(1, Math.round(performance.now() - t0))
      const run: StoredRun = { ...result, durationMs, trigger, log: [...result.log, `Corrida terminada en ${durationMs} ms`] }
      setRuns((prev) => [run, ...prev].slice(0, MAX_RUNS))
      return run
    },
    [base, runs],
  )

  const latestRun = runs[0] ?? null

  // Corrida programada: si no hay corrida para este dataset (o es de un día anterior), se ejecuta al abrir la app.
  const autoRanFor = useRef<object | null>(null)
  useEffect(() => {
    if (autoRanFor.current === base) return
    autoRanFor.current = base
    if (!latestRun || latestRun.alerts.length === 0 || latestRun.source !== base.dataset.source) {
      runBatch(base.asOf, 'automática')
    } else if (base.dataset.source === 'seed' && latestRun.asOf < today) {
      runBatch(today, 'automática')
    }
  }, [base])

  const markContacted = useCallback(
    (clientId: string, status: Status) => {
      const date = latestRun?.asOf ?? base.asOf
      setUserContacts((prev) => [...prev.filter((c) => !(c.clientId === clientId && c.date === date)), { clientId, date, statusAtContact: status }])
    },
    [latestRun, base.asOf],
  )

  const undoContact = useCallback(
    (clientId: string) => {
      const date = latestRun?.asOf ?? base.asOf
      setUserContacts((prev) => prev.filter((c) => !(c.clientId === clientId && c.date === date)))
    },
    [latestRun, base.asOf],
  )

  const importDataset = useCallback((dataset: Dataset, asOf?: ISODate) => {
    const next: StoredDataset = { ...dataset, source: 'csv', asOf }
    save('dataset', next)
    setUserContacts([])
    setRuns([])
    setStored(next)
  }, [])

  const resetToSeed = useCallback(() => {
    remove('dataset')
    setUserContacts([])
    setRuns([])
    setStored({ source: 'seed' })
  }, [])

  const value: StoreValue = {
    today,
    dataset: base.dataset,
    defaultAsOf: base.asOf,
    contacts,
    runs,
    latestRun: latestRun && latestRun.source === base.dataset.source && latestRun.alerts.length ? latestRun : null,
    sender,
    setSender,
    runBatch,
    markContacted,
    undoContact,
    importDataset,
    resetToSeed,
  }
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore debe usarse dentro de <StoreProvider>')
  return ctx
}

/** Último contacto del cliente desde su última compra (y hasta la fecha de corte). */
export function lastContactSince(contacts: readonly ContactEvent[], clientId: string, since: ISODate, asOf: ISODate): ContactEvent | null {
  let found: ContactEvent | null = null
  for (const c of contacts) {
    if (c.clientId === clientId && c.date >= since && c.date <= asOf && (!found || c.date > found.date)) found = c
  }
  return found
}
