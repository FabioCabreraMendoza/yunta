import { describe, expect, it } from 'vitest'
import { runDailyBatch } from './batch'
import { computeKpis, onTimeContactRate, retentionRate } from './kpis'
import type { Client, Order } from './types'

const clients: Client[] = [
  { id: 'a', name: 'Bodega A', rubro: 'abarrotes' },
  { id: 'b', name: 'Ferretería B', rubro: 'ferretería' },
  { id: 'c', name: 'Librería C', rubro: 'útiles' },
]
const orders: Order[] = [
  { clientId: 'a', date: '2026-01-01', amount: 100 },
  { clientId: 'a', date: '2026-01-11', amount: 100 },
  { clientId: 'b', date: '2026-01-01', amount: 900 },
  { clientId: 'b', date: '2026-01-21', amount: 900 },
  { clientId: 'zzz', date: '2026-01-05', amount: 50 },
  { clientId: 'a', date: '2026-05-01', amount: 100 },
]

describe('runDailyBatch', () => {
  const base = { dataset: { clients, orders, source: 'csv' as const }, runId: 'r1', startedAt: '2026-01-25T08:00:00Z', batchSize: 2 }

  it('procesa toda la cartera en lotes y deja un registro', () => {
    const run = runDailyBatch({ ...base, asOf: '2026-01-25' })
    expect(run.batches).toBe(2)
    expect(run.clientsProcessed).toBe(2)
    expect(run.ordersProcessed).toBe(4)
    expect(run.ordersIgnored).toBe(2)
    // a: 14 días / ciclo 10 = 1.4 → por enfriarse (2 × 100). b: 4 / 20 = 0.2 → en ciclo (1 × 900).
    expect(run.counts).toEqual({ en_ciclo: 1, por_enfriarse: 1, enfriado: 0 })
    expect(run.alerts.map((a) => a.clientId)).toEqual(['b', 'a'])
    expect(run.log.some((l) => l.startsWith('Lote 2/2'))).toBe(true)
    expect(run.log.at(-1)).toMatch(/para contactar hoy/)
  })

  it('es determinista y detecta cambios de estado respecto a la corrida anterior', () => {
    const first = runDailyBatch({ ...base, asOf: '2026-01-25' })
    expect(runDailyBatch({ ...base, asOf: '2026-01-25' })).toEqual(first)
    const second = runDailyBatch({ ...base, asOf: '2026-02-08', previous: first, runId: 'r2' })
    expect(second.transitions).toEqual([
      { clientId: 'b', from: 'en_ciclo', to: 'por_enfriarse' },
      { clientId: 'a', from: 'por_enfriarse', to: 'enfriado' },
    ])
    expect(second.log.join('\n')).toContain('Ferretería B: En ciclo → Por enfriarse')
  })
})

describe('KPIs', () => {
  it('retención a 90 días', () => {
    const o: Order[] = [
      { clientId: 'a', date: '2026-02-01', amount: 1 },
      { clientId: 'b', date: '2026-02-01', amount: 1 },
      { clientId: 'a', date: '2026-05-01', amount: 1 },
      { clientId: 'c', date: '2026-05-01', amount: 1 },
    ]
    expect(retentionRate(o, '2026-06-01')).toBe(0.5)
    expect(retentionRate([], '2026-06-01')).toBeNull()
  })

  it('% contactados a tiempo = contactos antes de enfriarse en los últimos 30 días', () => {
    const r = onTimeContactRate(
      [
        { clientId: 'a', date: '2026-01-20', statusAtContact: 'por_enfriarse' },
        { clientId: 'b', date: '2026-01-21', statusAtContact: 'enfriado' },
        { clientId: 'c', date: '2026-01-22', statusAtContact: 'en_ciclo' },
        { clientId: 'd', date: '2025-11-01', statusAtContact: 'enfriado' },
      ],
      '2026-01-25',
    )
    expect(r.total).toBe(3)
    expect(r.rate).toBeCloseTo(2 / 3)
    expect(onTimeContactRate([], '2026-01-25').rate).toBeNull()
  })

  it('cuenta clientes en riesgo y monto en riesgo', () => {
    const run = runDailyBatch({ dataset: { clients, orders, source: 'csv' }, asOf: '2026-01-25', runId: 'r', startedAt: '' })
    const k = computeKpis(run.alerts, [], orders, '2026-01-25')
    expect(k.totalClients).toBe(2)
    expect(k.atRisk).toBe(1)
    expect(k.amountAtRisk).toBe(300) // a: 100 × 30 / 10
  })
})
