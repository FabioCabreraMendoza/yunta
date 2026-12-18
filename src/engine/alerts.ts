import { addDays, compareDates, daysBetween } from './dates'
import { mean, median, stdDev } from './stats'
import type { ClientMetrics, ISODate, Order, Status } from './types'

/** Umbrales del ratio días-desde-última-compra / intervalo medio. */
export const THRESHOLDS = { enCiclo: 0.8, porEnfriarse: 1.5 } as const

export const STATUS_WEIGHT: Record<Status, number> = {
  en_ciclo: 1,
  por_enfriarse: 2,
  enfriado: 3,
}

export const STATUS_LABEL: Record<Status, string> = {
  en_ciclo: 'En ciclo',
  por_enfriarse: 'Por enfriarse',
  enfriado: 'Enfriado',
}

/** Ciclo por defecto cuando no hay datos suficientes en toda la cartera. */
export const DEFAULT_INTERVAL_DAYS = 30

export function classifyRatio(ratio: number): Status {
  if (ratio <= THRESHOLDS.enCiclo) return 'en_ciclo'
  if (ratio <= THRESHOLDS.porEnfriarse) return 'por_enfriarse'
  return 'enfriado'
}

export function priorityScore(status: Status, avgAmount: number): number {
  return STATUS_WEIGHT[status] * avgAmount
}

/**
 * Agrupa los pedidos en "compras": un día con uno o más pedidos cuenta como una compra
 * (así dos boletas del mismo día no generan un intervalo de 0 días).
 */
export function purchasesByDay(orders: readonly Order[]): { date: ISODate; amount: number }[] {
  const byDay = new Map<ISODate, number>()
  for (const o of orders) byDay.set(o.date, (byDay.get(o.date) ?? 0) + o.amount)
  return [...byDay.entries()]
    .map(([date, amount]) => ({ date, amount }))
    .sort((a, b) => compareDates(a.date, b.date))
}

/** Días entre compras consecutivas. */
export function purchaseIntervals(dates: readonly ISODate[]): number[] {
  const out: number[] = []
  for (let i = 1; i < dates.length; i++) out.push(daysBetween(dates[i - 1], dates[i]))
  return out
}

export interface MetricsOptions {
  /** Ciclo a usar cuando el cliente tiene una sola compra. */
  fallbackInterval?: number
}

/**
 * Métricas de un cliente a la fecha `asOf`. Los pedidos posteriores a `asOf` se ignoran.
 * Devuelve null si el cliente no tiene compras hasta esa fecha.
 */
export function computeClientMetrics(
  clientId: string,
  orders: readonly Order[],
  asOf: ISODate,
  options: MetricsOptions = {},
): ClientMetrics | null {
  const purchases = purchasesByDay(orders.filter((o) => o.clientId === clientId && o.date <= asOf))
  if (purchases.length === 0) return null

  const dates = purchases.map((p) => p.date)
  const intervals = purchaseIntervals(dates)
  const estimatedCycle = intervals.length === 0
  const meanInterval = Math.max(1, estimatedCycle ? (options.fallbackInterval ?? DEFAULT_INTERVAL_DAYS) : mean(intervals))
  const stdInterval = stdDev(intervals)

  const totalAmount = purchases.reduce((s, p) => s + p.amount, 0)
  const avgAmount = totalAmount / purchases.length
  const lastPurchase = dates[dates.length - 1]
  const daysSinceLast = Math.max(0, daysBetween(lastPurchase, asOf))
  const ratio = daysSinceLast / meanInterval
  const status = classifyRatio(ratio)
  const monthlyValue = (avgAmount * 30) / meanInterval

  return {
    clientId,
    orderCount: purchases.length,
    firstPurchase: dates[0],
    lastPurchase,
    daysSinceLast,
    meanInterval,
    stdInterval,
    estimatedCycle,
    avgAmount,
    totalAmount,
    ratio,
    status,
    priority: priorityScore(status, avgAmount),
    nextExpectedDate: addDays(lastPurchase, meanInterval),
    amountAtRisk: status === 'en_ciclo' ? 0 : monthlyValue,
  }
}

/** Orden de la lista "A quién escribirle hoy": prioridad desc, luego ratio desc, luego id. */
export function byPriority(a: ClientMetrics, b: ClientMetrics): number {
  return b.priority - a.priority || b.ratio - a.ratio || a.clientId.localeCompare(b.clientId)
}

/** Calcula las métricas de todos los clientes con compras y las ordena por prioridad. */
export function computeAlerts(clientIds: readonly string[], orders: readonly Order[], asOf: ISODate): ClientMetrics[] {
  const byClient = new Map<string, Order[]>()
  for (const o of orders) {
    if (o.date > asOf) continue
    const list = byClient.get(o.clientId)
    if (list) list.push(o)
    else byClient.set(o.clientId, [o])
  }

  // Ciclo de respaldo: mediana de los ciclos de clientes con historial suficiente.
  const knownIntervals: number[] = []
  for (const list of byClient.values()) {
    const intervals = purchaseIntervals(purchasesByDay(list).map((p) => p.date))
    if (intervals.length > 0) knownIntervals.push(mean(intervals))
  }
  const fallbackInterval = knownIntervals.length ? median(knownIntervals) : DEFAULT_INTERVAL_DAYS

  const out: ClientMetrics[] = []
  for (const id of clientIds) {
    const m = computeClientMetrics(id, byClient.get(id) ?? [], asOf, { fallbackInterval })
    if (m) out.push(m)
  }
  return out.sort(byPriority)
}
