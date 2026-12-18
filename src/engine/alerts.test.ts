import { describe, expect, it } from 'vitest'
import { byPriority, classifyRatio, computeAlerts, computeClientMetrics, priorityScore, purchaseIntervals, purchasesByDay } from './alerts'
import { addDays, daysBetween } from './dates'
import { mean, median, stdDev } from './stats'
import type { Order } from './types'

const o = (clientId: string, date: string, amount: number): Order => ({ clientId, date, amount })

describe('stats', () => {
  it('media, desviación muestral y mediana', () => {
    expect(mean([10, 20, 30])).toBe(20)
    expect(stdDev([10, 20, 30])).toBe(10)
    expect(stdDev([7])).toBe(0)
    expect(median([5, 1, 3])).toBe(3)
    expect(median([4, 1, 3, 2])).toBe(2.5)
    expect(mean([])).toBeNaN()
  })
})

describe('dates', () => {
  it('cuenta días y suma días sin problemas de zona horaria ni años bisiestos', () => {
    expect(daysBetween('2026-01-01', '2026-01-31')).toBe(30)
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2)
    expect(addDays('2026-12-25', 10)).toBe('2027-01-04')
    expect(daysBetween('2026-03-10', '2026-03-01')).toBe(-9)
  })
})

describe('classifyRatio (umbrales)', () => {
  it.each([
    [0, 'en_ciclo'],
    [0.8, 'en_ciclo'],
    [0.81, 'por_enfriarse'],
    [1.5, 'por_enfriarse'],
    [1.51, 'enfriado'],
    [4, 'enfriado'],
  ] as const)('ratio %d → %s', (ratio, status) => {
    expect(classifyRatio(ratio)).toBe(status)
  })
})

describe('priorityScore', () => {
  it('es el peso del estado por el monto promedio', () => {
    expect(priorityScore('en_ciclo', 1000)).toBe(1000)
    expect(priorityScore('por_enfriarse', 1000)).toBe(2000)
    expect(priorityScore('enfriado', 1000)).toBe(3000)
  })
})

describe('purchasesByDay / purchaseIntervals', () => {
  it('agrupa pedidos del mismo día y calcula intervalos', () => {
    const p = purchasesByDay([o('a', '2026-01-11', 100), o('a', '2026-01-01', 50), o('a', '2026-01-11', 25)])
    expect(p).toEqual([
      { date: '2026-01-01', amount: 50 },
      { date: '2026-01-11', amount: 125 },
    ])
    expect(purchaseIntervals(p.map((x) => x.date))).toEqual([10])
  })
})

describe('computeClientMetrics', () => {
  // Compras cada 10 días: 1, 11, 21, 31 de enero.
  const orders = [o('a', '2026-01-01', 100), o('a', '2026-01-11', 200), o('a', '2026-01-21', 300), o('a', '2026-01-31', 400), o('b', '2026-01-05', 999)]

  it('calcula intervalo medio, desviación, ratio y estado', () => {
    const m = computeClientMetrics('a', orders, '2026-02-08')!
    expect(m.orderCount).toBe(4)
    expect(m.meanInterval).toBe(10)
    expect(m.stdInterval).toBe(0)
    expect(m.daysSinceLast).toBe(8)
    expect(m.ratio).toBeCloseTo(0.8)
    expect(m.status).toBe('en_ciclo')
    expect(m.avgAmount).toBe(250)
    expect(m.priority).toBe(250)
    expect(m.nextExpectedDate).toBe('2026-02-10')
    expect(m.amountAtRisk).toBe(0)
  })

  it('pasa a "por enfriarse" y luego a "enfriado" con el paso de los días', () => {
    const porEnfriarse = computeClientMetrics('a', orders, '2026-02-12')!
    expect(porEnfriarse.status).toBe('por_enfriarse')
    expect(porEnfriarse.priority).toBe(500)
    expect(porEnfriarse.amountAtRisk).toBe(750) // 250 × 30 / 10
    const enfriado = computeClientMetrics('a', orders, '2026-02-20')!
    expect(enfriado.status).toBe('enfriado')
    expect(enfriado.priority).toBe(750)
  })

  it('mide la desviación de intervalos irregulares', () => {
    const irregular = [o('c', '2026-01-01', 100), o('c', '2026-01-06', 100), o('c', '2026-01-21', 100)]
    const m = computeClientMetrics('c', irregular, '2026-01-25')!
    expect(m.meanInterval).toBe(10)
    expect(m.stdInterval).toBeCloseTo(7.071, 3)
  })

  it('ignora pedidos posteriores a la fecha de corte y de otros clientes', () => {
    const m = computeClientMetrics('a', orders, '2026-01-15')!
    expect(m.orderCount).toBe(2)
    expect(m.lastPurchase).toBe('2026-01-11')
  })

  it('usa el ciclo de respaldo con una sola compra y devuelve null sin compras', () => {
    const m = computeClientMetrics('b', orders, '2026-01-25', { fallbackInterval: 40 })!
    expect(m.estimatedCycle).toBe(true)
    expect(m.meanInterval).toBe(40)
    expect(m.status).toBe('en_ciclo')
    expect(computeClientMetrics('zzz', orders, '2026-01-25')).toBeNull()
  })
})

describe('computeAlerts', () => {
  it('ordena por prioridad (estado × monto promedio)', () => {
    const orders = [
      // grande pero en ciclo
      o('grande', '2026-03-01', 3000), o('grande', '2026-03-11', 3000),
      // pequeño pero enfriado
      o('chico', '2026-02-01', 500), o('chico', '2026-02-06', 500),
      // mediano por enfriarse
      o('medio', '2026-03-01', 1200), o('medio', '2026-03-11', 1200),
    ]
    const alerts = computeAlerts(['grande', 'chico', 'medio', 'sin-compras'], orders, '2026-03-12')
    expect(alerts.map((a) => a.clientId)).toEqual(['grande', 'chico', 'medio'])
    const late = computeAlerts(['grande', 'chico', 'medio'], orders, '2026-03-20')
    // 9 días / 10 = 0.9 → por enfriarse para grande (6000) y medio (2400); chico enfriado (1500)
    expect(late.map((a) => [a.clientId, a.status])).toEqual([
      ['grande', 'por_enfriarse'],
      ['medio', 'por_enfriarse'],
      ['chico', 'enfriado'],
    ])
    expect([...late].sort(byPriority)).toEqual(late)
  })

  it('el ciclo de respaldo es la mediana de los ciclos conocidos', () => {
    const orders = [o('x', '2026-01-01', 100), o('x', '2026-01-21', 100), o('y', '2026-01-01', 100), o('y', '2026-01-11', 100), o('nuevo', '2026-01-20', 100)]
    const nuevo = computeAlerts(['x', 'y', 'nuevo'], orders, '2026-01-25').find((a) => a.clientId === 'nuevo')!
    expect(nuevo.meanInterval).toBe(15)
  })
})
