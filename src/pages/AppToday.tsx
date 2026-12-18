import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Kpi } from '../components/Kpi'
import { StatusBadge } from '../components/StatusBadge'
import { WhatsAppButton } from '../components/WhatsAppButton'
import { addDays, computeKpis, daysBetween, formatPct, formatSoles, isValidISODate, normalizeText, type ClientMetrics, type Status } from '../engine'
import { lastContactSince, useStore } from '../lib/store'
import { formatDateLong, relativeDays } from '../lib/today'

type Filter = 'contactar' | Status | 'todos'

const RUBRO_LABEL: Record<string, string> = { abarrotes: 'Abarrotes', ferretería: 'Ferretería', bebidas: 'Bebidas', útiles: 'Útiles', otros: 'Otros' }

function RunPanel() {
  const { latestRun, runBatch, defaultAsOf, today, runs } = useStore()
  const [asOf, setAsOf] = useState(defaultAsOf)
  const [showLog, setShowLog] = useState(false)
  const [busy, setBusy] = useState(false)

  function execute() {
    if (!isValidISODate(asOf)) return
    setBusy(true)
    // Un pequeño respiro visual: la corrida real tarda milisegundos.
    setTimeout(() => {
      runBatch(asOf, 'manual')
      setBusy(false)
      setShowLog(true)
    }, 350)
  }

  return (
    <section className="card p-4 sm:p-5" aria-labelledby="corrida">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 id="corrida" className="text-sm font-bold">Corrida diaria de alertas</h2>
          {latestRun ? (
            <p className="mt-1 text-xs text-muted">
              Última: corrida {latestRun.trigger} #{latestRun.id} ·{' '}
              {new Date(latestRun.startedAt).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })} · {latestRun.clientsProcessed} clientes en{' '}
              {latestRun.batches} lotes · {latestRun.durationMs} ms
              {latestRun.asOf !== today && <> · corte {formatDateLong(latestRun.asOf)}</>}
            </p>
          ) : (
            <p className="mt-1 text-xs text-muted">Aún no hay corridas.</p>
          )}
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor="asof" className="mb-1 block text-xs font-semibold text-muted">
              Fecha de corte
            </label>
            <div className="flex">
              <input id="asof" type="date" className="field rounded-r-none py-2 text-sm" value={asOf} onChange={(e) => setAsOf(e.target.value)} />
              <button type="button" className="rounded-r-xl border border-l-0 border-line bg-white px-3 text-xs font-semibold text-blue hover:bg-mist" onClick={() => setAsOf((d) => addDays(isValidISODate(d) ? d : today, 7))} title="Simular una semana después">
                +7 días
              </button>
            </div>
          </div>
          <button type="button" className="btn-primary" onClick={execute} disabled={busy || !isValidISODate(asOf)}>
            {busy ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" /> Procesando…
              </>
            ) : (
              <>▶ Ejecutar corrida diaria</>
            )}
          </button>
        </div>
      </div>
      {latestRun && (
        <div className="mt-4">
          <button type="button" className="text-xs font-semibold text-blue hover:underline" aria-expanded={showLog} onClick={() => setShowLog((v) => !v)}>
            {showLog ? 'Ocultar' : 'Ver'} registro de la corrida
          </button>
          {showLog && (
            <div className="mt-2 space-y-3">
              <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-xl bg-ink p-4 font-mono text-[11px] leading-relaxed text-mint sm:text-xs" aria-live="polite">
                {latestRun.log.map((l) => `› ${l}`).join('\n')}
              </pre>
              {runs.length > 1 && (
                <details className="text-xs text-muted">
                  <summary className="cursor-pointer font-semibold">Historial de corridas ({runs.length})</summary>
                  <ul className="mt-2 space-y-1">
                    {runs.map((r) => (
                      <li key={r.id}>
                        #{r.id} · {r.trigger} · corte {r.asOf} · {r.counts.por_enfriarse} por enfriarse · {r.counts.enfriado} enfriados · {r.transitions.length} cambios
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  )
}

function AlertRow({ m, contactedOn }: { m: ClientMetrics; contactedOn: string | null }) {
  const { dataset, markContacted, undoContact, latestRun } = useStore()
  const client = dataset.clients.find((c) => c.id === m.clientId)!
  const asOf = latestRun!.asOf
  const contactedToday = contactedOn === asOf
  return (
    <li className={`card p-4 transition sm:p-5 ${contactedOn ? 'opacity-70' : ''}`}>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,0.8fr))_auto] md:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/app/cliente/${encodeURIComponent(client.id)}`} className="truncate font-bold hover:text-blue hover:underline">
              {client.name}
            </Link>
            <StatusBadge status={m.status} size="sm" />
          </div>
          <p className="mt-0.5 truncate text-xs text-muted">
            {RUBRO_LABEL[client.rubro]}
            {client.barrio && ` · ${client.barrio}`}
            {client.contact && ` · ${client.contact}`}
          </p>
          {contactedOn && (
            <p className="mt-1 text-xs font-semibold text-[#008f70]">✓ Contactado {relativeDays(daysBetween(asOf, contactedOn))}</p>
          )}
        </div>
        <dl className="col-span-full grid grid-cols-3 gap-2 text-sm md:col-span-3 md:grid-cols-3">
          <div>
            <dt className="text-[11px] text-muted">Última compra</dt>
            <dd className="font-bold">hace {m.daysSinceLast} d</dd>
          </div>
          <div>
            <dt className="text-[11px] text-muted">Ciclo promedio</dt>
            <dd className="font-bold">
              {Math.round(m.meanInterval)} d{' '}
              <span className="font-normal text-muted">{m.estimatedCycle ? '(estimado)' : `±${Math.round(m.stdInterval)}`}</span>
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-muted">En riesgo / mes</dt>
            <dd className="font-bold">{m.amountAtRisk > 0 ? formatSoles(m.amountAtRisk) : <span className="font-normal text-muted">Sin riesgo</span>}</dd>
          </div>
        </dl>
        <div className="flex flex-wrap gap-2 md:justify-end">
          <WhatsAppButton client={client} metrics={m} />
          {contactedToday ? (
            <button type="button" className="btn-ghost" onClick={() => undoContact(client.id)}>
              Deshacer
            </button>
          ) : (
            <button type="button" className="btn-ghost" onClick={() => markContacted(client.id, m.status)}>
              ✓ Marcar contactado
            </button>
          )}
        </div>
      </div>
    </li>
  )
}

export default function AppToday() {
  const { latestRun, contacts, dataset, sender, setSender } = useStore()
  const [filter, setFilter] = useState<Filter>('contactar')
  const [query, setQuery] = useState('')

  const view = useMemo(() => {
    if (!latestRun) return null
    const asOf = latestRun.asOf
    const kpis = computeKpis(latestRun.alerts, contacts, dataset.orders, asOf)
    const names = new Map(dataset.clients.map((c) => [c.id, c]))
    const q = normalizeText(query)
    const rows = latestRun.alerts
      .filter((m) => (filter === 'todos' ? true : filter === 'contactar' ? m.status !== 'en_ciclo' : m.status === filter))
      .filter((m) => {
        if (!q) return true
        const c = names.get(m.clientId)
        return c ? normalizeText(`${c.name} ${c.barrio ?? ''} ${c.contact ?? ''} ${c.rubro}`).includes(q) : false
      })
      .map((m) => ({ m, contactedOn: lastContactSince(contacts, m.clientId, m.lastPurchase, asOf)?.date ?? null }))
    const pendingAtRisk = latestRun.alerts.filter((m) => m.status !== 'en_ciclo' && !lastContactSince(contacts, m.clientId, m.lastPurchase, asOf)).length
    return { asOf, kpis, pendingAtRisk, pending: rows.filter((r) => !r.contactedOn), done: rows.filter((r) => r.contactedOn) }
  }, [latestRun, contacts, dataset, filter, query])

  if (!latestRun || !view) {
    return <div className="container-y py-16 text-center text-muted">Preparando la corrida diaria…</div>
  }
  const { kpis } = view
  const filters: { id: Filter; label: string; count: number }[] = [
    { id: 'contactar', label: 'Para contactar', count: kpis.atRisk },
    { id: 'por_enfriarse', label: 'Por enfriarse', count: kpis.counts.por_enfriarse },
    { id: 'enfriado', label: 'Enfriados', count: kpis.counts.enfriado },
    { id: 'en_ciclo', label: 'En ciclo', count: kpis.counts.en_ciclo },
    { id: 'todos', label: 'Todos', count: kpis.totalClients },
  ]

  return (
    <div className="container-y space-y-5 pt-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">{formatDateLong(view.asOf)}</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">A quién escribirle hoy</h1>
          <p className="mt-1 text-sm text-muted">
            {view.pendingAtRisk > 0
              ? `${view.pendingAtRisk} ${view.pendingAtRisk === 1 ? 'cliente en riesgo pendiente' : 'clientes en riesgo pendientes'} de contacto, ordenados por prioridad (estado × monto promedio).`
              : '¡Listo! Ya contactaste a todos los clientes en riesgo.'}
          </p>
        </div>
        <div className="w-full sm:w-64">
          <label htmlFor="sender" className="mb-1 block text-xs font-semibold text-muted">
            Firma del mensaje de WhatsApp
          </label>
          <input id="sender" className="field py-2 text-sm" value={sender} onChange={(e) => setSender(e.target.value)} maxLength={60} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          label="Contactados a tiempo"
          value={kpis.onTimeContactRate === null ? '—' : formatPct(kpis.onTimeContactRate)}
          hint={kpis.contactsLast30 ? `${kpis.contactsLast30} contactos en 30 días, antes de enfriarse` : 'Aún sin contactos en 30 días'}
        />
        <Kpi label="Retención de clientes" value={kpis.retention90 === null ? '—' : formatPct(kpis.retention90)} hint="Volvieron a comprar en los últimos 90 días" />
        <Kpi label="Clientes en riesgo" value={String(kpis.atRisk)} hint={`${kpis.counts.por_enfriarse} por enfriarse · ${kpis.counts.enfriado} enfriados`} accent />
        <Kpi label="Venta mensual en riesgo" value={formatSoles(kpis.amountAtRisk)} hint={`de ${kpis.totalClients} clientes activos`} />
      </div>

      <RunPanel key={latestRun.source + dataset.loadedAt} />

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0" role="group" aria-label="Filtrar por estado">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={`shrink-0 rounded-full px-3.5 py-2 text-sm font-semibold transition ${filter === f.id ? 'bg-ink text-white' : 'bg-white text-ink ring-1 ring-line hover:ring-blue'}`}
            >
              {f.label} <span className={filter === f.id ? 'text-mint' : 'text-muted'}>{f.count}</span>
            </button>
          ))}
        </div>
        <input type="search" className="field py-2 text-sm md:w-64" placeholder="Buscar cliente, barrio o rubro" aria-label="Buscar cliente" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      {view.pending.length === 0 && view.done.length === 0 ? (
        <p className="card p-8 text-center text-muted">No hay clientes con este filtro.</p>
      ) : (
        <>
          <ol className="space-y-3" aria-label="Clientes pendientes">
            {view.pending.map(({ m }) => (
              <AlertRow key={m.clientId} m={m} contactedOn={null} />
            ))}
          </ol>
          {view.done.length > 0 && (
            <section aria-labelledby="hechos">
              <h2 id="hechos" className="mb-3 mt-8 text-sm font-bold text-muted">
                Ya contactados desde su última compra ({view.done.length})
              </h2>
              <ol className="space-y-3">
                {view.done.map(({ m, contactedOn }) => (
                  <AlertRow key={m.clientId} m={m} contactedOn={contactedOn} />
                ))}
              </ol>
            </section>
          )}
        </>
      )}
      <p className="text-xs text-muted">
        Estados según el ratio días desde la última compra / ciclo promedio: ≤ 0.8 En ciclo · 0.8–1.5 Por enfriarse · &gt; 1.5 Enfriado. Los clientes de la demo no tienen teléfono: WhatsApp te pedirá elegir el contacto.
      </p>
    </div>
  )
}
