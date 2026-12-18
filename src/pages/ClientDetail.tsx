import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CycleChart, MonthlyChart, type IntervalBar } from '../components/Charts'
import { StatusBadge } from '../components/StatusBadge'
import { WhatsAppButton } from '../components/WhatsAppButton'
import { STATUS_LABEL, addDays, daysBetween, formatSoles, purchasesByDay } from '../engine'
import { lastContactSince, useStore } from '../lib/store'
import { formatDateLong, formatDateShort, formatMonth, relativeDays } from '../lib/today'

const MAX_BARS = 30

export default function ClientDetail() {
  const { id = '' } = useParams()
  const { dataset, latestRun, contacts, markContacted, undoContact } = useStore()
  const client = dataset.clients.find((c) => c.id === id)
  const m = latestRun?.alerts.find((a) => a.clientId === id)

  const data = useMemo(() => {
    if (!client || !m || !latestRun) return null
    const asOf = latestRun.asOf
    const purchases = purchasesByDay(dataset.orders.filter((o) => o.clientId === client.id && o.date <= asOf))
    const bars: IntervalBar[] = []
    for (let i = 1; i < purchases.length; i++) {
      bars.push({
        label: formatDateShort(purchases[i].date),
        days: daysBetween(purchases[i - 1].date, purchases[i].date),
        detail: `${formatDateShort(purchases[i - 1].date)} → ${formatDateShort(purchases[i].date)}`,
      })
    }
    bars.push({ label: 'Hoy', days: m.daysSinceLast, detail: `desde el ${formatDateShort(m.lastPurchase)}`, current: true })

    const months: { label: string; amount: number; count: number }[] = []
    const firstMonth = addDays(asOf.slice(0, 8) + '01', 0)
    for (let k = 11; k >= 0; k--) {
      const d = new Date(`${firstMonth}T00:00:00Z`)
      d.setUTCMonth(d.getUTCMonth() - k)
      const key = d.toISOString().slice(0, 7)
      const inMonth = purchases.filter((p) => p.date.startsWith(key))
      months.push({ label: `${formatMonth(`${key}-01`)} ${key.slice(2, 4)}`, amount: inMonth.reduce((s, p) => s + p.amount, 0), count: inMonth.length })
    }

    const history = purchases
      .map((p, i) => ({ ...p, gap: i > 0 ? daysBetween(purchases[i - 1].date, p.date) : null }))
      .reverse()
    const clientContacts = contacts.filter((c) => c.clientId === client.id && c.date <= asOf).sort((a, b) => (a.date < b.date ? 1 : -1))
    return { asOf, bars: bars.slice(-MAX_BARS), truncated: bars.length > MAX_BARS, months, history, clientContacts }
  }, [client, m, latestRun, dataset.orders, contacts])

  if (!client) {
    return (
      <div className="container-y py-16 text-center">
        <h1 className="text-2xl font-bold">Cliente no encontrado</h1>
        <p className="mt-2 text-muted">Puede que hayas importado un CSV con otros clientes.</p>
        <Link to="/app" className="btn-primary mt-6">Volver a la lista</Link>
      </div>
    )
  }
  if (!m || !data) {
    return <div className="container-y py-16 text-center text-muted">Este cliente no tiene compras hasta la fecha de corte.</div>
  }

  const daysToNext = daysBetween(data.asOf, m.nextExpectedDate)
  const contactedOn = lastContactSince(contacts, m.clientId, m.lastPurchase, data.asOf)?.date ?? null

  return (
    <div className="container-y space-y-5 pt-6">
      <Link to="/app" className="inline-flex items-center gap-1 text-sm font-semibold text-blue hover:underline">
        ← A quién escribirle hoy
      </Link>

      <header className="card flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight">{client.name}</h1>
            <StatusBadge status={m.status} />
          </div>
          <p className="mt-1 text-sm text-muted">
            {client.rubro.charAt(0).toUpperCase() + client.rubro.slice(1)}
            {client.barrio && ` · ${client.barrio}`}
            {client.contact && ` · ${client.contact}`}
            {client.phone && ` · +${client.phone}`}
          </p>
          {contactedOn && <p className="mt-1 text-xs font-semibold text-[#008f70]">✓ Contactado {relativeDays(daysBetween(data.asOf, contactedOn))}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <WhatsAppButton client={client} metrics={m} />
          {contactedOn === data.asOf ? (
            <button type="button" className="btn-ghost" onClick={() => undoContact(client.id)}>Deshacer contacto</button>
          ) : (
            <button type="button" className="btn-ghost" onClick={() => markContacted(client.id, m.status)}>✓ Marcar contactado</button>
          )}
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className={`rounded-2xl p-4 sm:p-5 ${daysToNext < 0 ? 'bg-navy text-white' : 'bg-mint'}`}>
          <p className={`text-xs font-semibold ${daysToNext < 0 ? 'text-lavender' : 'text-ink/70'}`}>Próxima compra estimada</p>
          <p className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">{formatDateLong(m.nextExpectedDate)}</p>
          <p className={`mt-1 text-xs ${daysToNext < 0 ? 'text-lavender' : 'text-ink/70'}`}>
            {daysToNext < 0 ? `Vencida ${relativeDays(daysToNext)}` : `Le toca ${relativeDays(daysToNext)}`}
          </p>
        </div>
        <div className="card p-4 sm:p-5">
          <p className="text-xs font-semibold text-muted">Última compra</p>
          <p className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">hace {m.daysSinceLast} días</p>
          <p className="mt-1 text-xs text-muted">{formatDateLong(m.lastPurchase)}</p>
        </div>
        <div className="card p-4 sm:p-5">
          <p className="text-xs font-semibold text-muted">Ciclo de recompra</p>
          <p className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">
            {Math.round(m.meanInterval)} ± {Math.round(m.stdInterval)} días
          </p>
          <p className="mt-1 text-xs text-muted">
            Ratio hoy {m.ratio.toFixed(2)} → {STATUS_LABEL[m.status]}
            {m.estimatedCycle && ' (ciclo estimado)'}
          </p>
        </div>
        <div className="card p-4 sm:p-5">
          <p className="text-xs font-semibold text-muted">Ticket promedio</p>
          <p className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">{formatSoles(m.avgAmount)}</p>
          <p className="mt-1 text-xs text-muted">
            {m.orderCount} compras · {formatSoles(m.totalAmount)} en total
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <section className="card p-5" aria-labelledby="ciclo">
          <h2 id="ciclo" className="font-bold">Ciclo de recompra</h2>
          <p className="text-xs text-muted">Días entre cada compra y los días que van sin comprar hoy.{data.truncated && ` Últimas ${MAX_BARS - 1} compras.`}</p>
          <div className="mt-3">
            <CycleChart bars={data.bars} mean={m.meanInterval} std={m.stdInterval} status={m.status} />
          </div>
        </section>
        <section className="card p-5" aria-labelledby="mensual">
          <h2 id="mensual" className="font-bold">Compras por mes</h2>
          <p className="text-xs text-muted">Últimos 12 meses</p>
          <div className="mt-3">
            <MonthlyChart months={data.months} />
          </div>
          {data.clientContacts.length > 0 && (
            <div className="mt-6 border-t border-line pt-4">
              <h3 className="text-sm font-bold">Contactos registrados</h3>
              <ul className="mt-2 space-y-1 text-xs text-muted">
                {data.clientContacts.slice(0, 5).map((c) => (
                  <li key={c.date + c.statusAtContact}>
                    {formatDateLong(c.date)} · cuando estaba {STATUS_LABEL[c.statusAtContact].toLowerCase()}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      <section className="card overflow-hidden" aria-labelledby="historial">
        <h2 id="historial" className="p-5 pb-3 font-bold">
          Historial de compras <span className="text-sm font-normal text-muted">({data.history.length})</span>
        </h2>
        <div className="max-h-96 overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-mist text-xs text-muted">
              <tr>
                <th scope="col" className="px-5 py-2 font-semibold">Fecha</th>
                <th scope="col" className="px-5 py-2 text-right font-semibold">Monto</th>
                <th scope="col" className="px-5 py-2 text-right font-semibold">Días desde la anterior</th>
              </tr>
            </thead>
            <tbody>
              {data.history.map((p) => (
                <tr key={p.date} className="border-t border-line">
                  <td className="px-5 py-2.5">{formatDateLong(p.date)}</td>
                  <td className="px-5 py-2.5 text-right font-semibold tabular-nums">{formatSoles(p.amount, true)}</td>
                  <td className="px-5 py-2.5 text-right tabular-nums text-muted">{p.gap ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
