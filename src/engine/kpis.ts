import { addDays, daysBetween } from './dates'
import type { ClientMetrics, ContactEvent, ISODate, Order } from './types'

export interface Kpis {
  totalClients: number
  counts: { en_ciclo: number; por_enfriarse: number; enfriado: number }
  atRisk: number
  amountAtRisk: number
  /** Contactos de los últimos 30 días hechos antes de que el cliente se enfríe. null si no hubo contactos. */
  onTimeContactRate: number | null
  contactsLast30: number
  /** Clientes que compraron en los 90 días previos y volvieron a comprar en los últimos 90. null si no aplica. */
  retention90: number | null
}

export function retentionRate(orders: readonly Order[], asOf: ISODate, windowDays = 90): number | null {
  const currentStart = addDays(asOf, -windowDays)
  const previousStart = addDays(asOf, -2 * windowDays)
  const previous = new Set<string>()
  const current = new Set<string>()
  for (const o of orders) {
    if (o.date > asOf) continue
    if (o.date > currentStart) current.add(o.clientId)
    else if (o.date > previousStart) previous.add(o.clientId)
  }
  if (previous.size === 0) return null
  let retained = 0
  for (const id of previous) if (current.has(id)) retained++
  return retained / previous.size
}

export function onTimeContactRate(contacts: readonly ContactEvent[], asOf: ISODate, windowDays = 30): { rate: number | null; total: number } {
  const recent = contacts.filter((c) => {
    const d = daysBetween(c.date, asOf)
    return d >= 0 && d < windowDays
  })
  if (recent.length === 0) return { rate: null, total: 0 }
  const onTime = recent.filter((c) => c.statusAtContact !== 'enfriado').length
  return { rate: onTime / recent.length, total: recent.length }
}

export function computeKpis(
  metrics: readonly ClientMetrics[],
  contacts: readonly ContactEvent[],
  orders: readonly Order[],
  asOf: ISODate,
): Kpis {
  const counts = { en_ciclo: 0, por_enfriarse: 0, enfriado: 0 }
  let amountAtRisk = 0
  for (const m of metrics) {
    counts[m.status]++
    amountAtRisk += m.amountAtRisk
  }
  const contactStats = onTimeContactRate(contacts, asOf)
  return {
    totalClients: metrics.length,
    counts,
    atRisk: counts.por_enfriarse + counts.enfriado,
    amountAtRisk,
    onTimeContactRate: contactStats.rate,
    contactsLast30: contactStats.total,
    retention90: retentionRate(orders, asOf),
  }
}
