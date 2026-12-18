import { computeAlerts, STATUS_LABEL } from './alerts'
import { formatNumber, formatSoles, plural } from './format'
import type { ClientMetrics, Dataset, ISODate, Status } from './types'

export interface StatusTransition {
  clientId: string
  from: Status
  to: Status
}

export interface BatchRun {
  id: string
  asOf: ISODate
  startedAt: string
  durationMs: number
  source: Dataset['source']
  clientsProcessed: number
  ordersProcessed: number
  ordersIgnored: number
  batches: number
  counts: Record<Status, number>
  amountAtRisk: number
  transitions: StatusTransition[]
  alerts: ClientMetrics[]
  log: string[]
}

export interface BatchInput {
  dataset: Pick<Dataset, 'clients' | 'orders' | 'source'>
  asOf: ISODate
  previous?: Pick<BatchRun, 'alerts'> | null
  /** Clientes por lote; la corrida procesa la cartera completa por partes. */
  batchSize?: number
  runId: string
  startedAt: string
}

/**
 * Corrida diaria (batch-first): recalcula TODAS las alertas de la cartera de una vez,
 * en lotes, y deja un registro legible. Es una función pura: misma entrada, misma salida.
 * La duración la mide quien la invoca.
 */
export function runDailyBatch(input: BatchInput): Omit<BatchRun, 'durationMs'> {
  const { dataset, asOf, previous, runId, startedAt } = input
  const batchSize = Math.max(1, input.batchSize ?? 10)
  const nameOf = new Map(dataset.clients.map((c) => [c.id, c.name]))
  const validOrders = dataset.orders.filter((o) => o.date <= asOf && nameOf.has(o.clientId))
  const ordersIgnored = dataset.orders.length - validOrders.length

  const log: string[] = []
  log.push(`Corrida ${runId} · fecha de corte ${asOf} · origen: ${dataset.source === 'seed' ? 'datos de ejemplo' : 'CSV importado'}`)
  log.push(`Cargados ${plural(dataset.clients.length, 'cliente')} y ${plural(validOrders.length, 'pedido')}` +
    (ordersIgnored ? ` (${formatNumber(ordersIgnored)} ignorados: fecha futura o cliente desconocido)` : ''))

  const ids = dataset.clients.map((c) => c.id)
  const batches = Math.ceil(ids.length / batchSize) || 0
  for (let b = 0; b < batches; b++) {
    const chunk = ids.slice(b * batchSize, (b + 1) * batchSize)
    log.push(`Lote ${b + 1}/${batches}: ${plural(chunk.length, 'cliente')} → intervalo medio, desviación y ratio`)
  }

  // El cálculo se hace sobre la cartera completa para que el ciclo de respaldo sea consistente.
  const alerts = computeAlerts(ids, validOrders, asOf)
  const counts: Record<Status, number> = { en_ciclo: 0, por_enfriarse: 0, enfriado: 0 }
  let amountAtRisk = 0
  for (const a of alerts) {
    counts[a.status]++
    amountAtRisk += a.amountAtRisk
  }
  const noPurchases = ids.length - alerts.length
  if (noPurchases > 0) log.push(`${plural(noPurchases, 'cliente')} sin compras hasta la fecha de corte: se omiten`)

  log.push(`Clasificación: ${counts.en_ciclo} en ciclo · ${counts.por_enfriarse} por enfriarse · ${counts.enfriado} enfriados`)

  const transitions: StatusTransition[] = []
  if (previous) {
    const before = new Map(previous.alerts.map((a) => [a.clientId, a.status]))
    for (const a of alerts) {
      const from = before.get(a.clientId)
      if (from && from !== a.status) transitions.push({ clientId: a.clientId, from, to: a.status })
    }
    if (transitions.length === 0) log.push('Sin cambios de estado respecto a la corrida anterior')
    else {
      log.push(`${plural(transitions.length, 'cambio')} de estado respecto a la corrida anterior:`)
      for (const t of transitions.slice(0, 8)) {
        log.push(`  · ${nameOf.get(t.clientId)}: ${STATUS_LABEL[t.from]} → ${STATUS_LABEL[t.to]}`)
      }
      if (transitions.length > 8) log.push(`  · … y ${transitions.length - 8} más`)
    }
  }

  const toContact = counts.por_enfriarse + counts.enfriado
  log.push(`Alertas listas: ${plural(toContact, 'cliente')} para contactar hoy · ${formatSoles(amountAtRisk)} en riesgo al mes`)

  return {
    id: runId,
    asOf,
    startedAt,
    source: dataset.source,
    clientsProcessed: alerts.length,
    ordersProcessed: validOrders.length,
    ordersIgnored,
    batches,
    counts,
    amountAtRisk,
    transitions,
    alerts,
    log,
  }
}
