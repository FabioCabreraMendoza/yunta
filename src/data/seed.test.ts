import { describe, expect, it } from 'vitest'
import { computeAlerts } from '../engine/alerts'
import { generateSeed } from './generateSeed'
import seedJson from './seed.json'

describe('seed determinista', () => {
  it('seed.json coincide con el generador (ejecuta `npm run seed` si cambias el generador)', () => {
    expect(JSON.parse(JSON.stringify(generateSeed()))).toEqual(seedJson)
  })

  it('tiene 40 clientes, 4 rubros y 12 meses de pedidos', () => {
    const s = generateSeed()
    expect(s.clients).toHaveLength(40)
    expect(new Set(s.clients.map((c) => c.rubro))).toEqual(new Set(['abarrotes', 'ferretería', 'bebidas', 'útiles']))
    const dates = s.orders.map((o) => o.date).sort()
    expect(dates[0] >= '2025-12-15').toBe(true)
    expect(dates.at(-1)! <= s.asOf).toBe(true)
    expect(s.clients.every((c) => s.orders.filter((o) => o.clientId === c.id).length >= 3)).toBe(true)
  })

  it('produce una mezcla de estados para la demo', () => {
    const s = generateSeed()
    const alerts = computeAlerts(s.clients.map((c) => c.id), s.orders, s.asOf)
    const count = (st: string) => alerts.filter((a) => a.status === st).length
    expect(alerts).toHaveLength(40)
    expect(count('en_ciclo')).toBeGreaterThan(10)
    expect(count('por_enfriarse')).toBeGreaterThan(4)
    expect(count('enfriado')).toBeGreaterThan(3)
  })
})
