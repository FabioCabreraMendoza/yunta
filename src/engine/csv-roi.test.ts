import { describe, expect, it } from 'vitest'
import { computeAlerts } from './alerts'
import { detectDelimiter, ordersToCsv, parseAmount, parseDate, parseOrdersCsv, splitCsvLine } from './csv'
import { computeRoi } from './roi'
import { buildWhatsAppLink, buildWhatsAppMessage, normalizePeruPhone } from './whatsapp'

describe('CSV', () => {
  it('parsea fechas y montos en formatos comunes', () => {
    expect(parseDate('2026-03-05')).toBe('2026-03-05')
    expect(parseDate('05/03/2026')).toBe('2026-03-05')
    expect(parseDate('5-3-26')).toBe('2026-03-05')
    expect(parseDate('31/02/2026')).toBeNull()
    expect(parseDate('ayer')).toBeNull()
    expect(parseAmount('1250')).toBe(1250)
    expect(parseAmount('S/ 1,250.50')).toBe(1250.5)
    expect(parseAmount('S/. 1.250,50')).toBe(1250.5)
    expect(parseAmount('980,5')).toBe(980.5)
    expect(parseAmount('12,000')).toBe(12000)
    expect(parseAmount('-5')).toBeNull()
    expect(parseAmount('abc')).toBeNull()
  })

  it('respeta comillas y detecta el separador', () => {
    expect(splitCsvLine('"Bodega ""La Fe"", Moche",2026-01-01,100', ',')).toEqual(['Bodega "La Fe", Moche', '2026-01-01', '100'])
    expect(detectDelimiter('cliente;fecha;monto')).toBe(';')
    expect(detectDelimiter('cliente,fecha,monto')).toBe(',')
  })

  it('importa clientes y pedidos, reporta filas inválidas', () => {
    const csv = [
      'Cliente;Fecha;Monto;Rubro;Teléfono',
      'Bodega Sol;01/02/2026;S/ 1.200,00;Abarrotes;987 654 321',
      'Bodega Sol;11/02/2026;1100;;',
      'Ferretería Norte;2026-02-05;3500;ferreteria;123',
      ';2026-02-06;100;;',
      'Ferretería Norte;fecha mala;100;;',
      '',
    ].join('\r\n')
    const r = parseOrdersCsv('\uFEFF' + csv)
    expect(r.rowsRead).toBe(5)
    expect(r.orders).toHaveLength(3)
    expect(r.clients).toEqual([
      { id: 'bodega-sol', name: 'Bodega Sol', rubro: 'abarrotes', phone: '51987654321' },
      { id: 'ferreteria-norte', name: 'Ferretería Norte', rubro: 'ferretería' },
    ])
    expect(r.errors.map((e) => e.line)).toEqual([4, 5, 6])
    expect(r.orders[0]).toEqual({ clientId: 'bodega-sol', date: '2026-02-01', amount: 1200 })
  })

  it('acepta archivos sin encabezado en el orden cliente,fecha,monto', () => {
    const r = parseOrdersCsv('Bodega X,2026-01-01,100\nBodega X,2026-01-08,120\n')
    expect(r.orders).toHaveLength(2)
    expect(r.errors).toEqual([])
  })

  it('rechaza archivos sin las columnas requeridas', () => {
    const r = parseOrdersCsv('nombre,edad\nAna,30')
    expect(r.orders).toHaveLength(0)
    expect(r.errors[0].message).toMatch(/cliente, fecha y monto/)
  })

  it('ida y vuelta: exportar e importar mantiene los datos y las alertas', () => {
    const r = parseOrdersCsv('cliente,fecha,monto,rubro\n"Librería ""Uno""",2026-01-01,300.5,útiles\nLibrería "Uno",2026-01-31,200,útiles\n')
    const again = parseOrdersCsv(ordersToCsv(r.clients, r.orders))
    expect(again.orders).toEqual(r.orders)
    const alerts = computeAlerts(again.clients.map((c) => c.id), again.orders, '2026-03-10')
    expect(alerts[0].status).toBe('por_enfriarse') // 38 / 30 ≈ 1.27
  })
})

describe('ROI', () => {
  it('con 2% recuperado y 15% de margen sobre S/ 200,000 el ROI es ≈ 4.6x frente al plan Pro', () => {
    const r = computeRoi({ monthlySales: 200_000, recoveredPct: 2 })
    expect(r.recoveredSales).toBe(4000)
    expect(r.grossProfit).toBe(600)
    expect(r.roiMultiple).toBeCloseTo(4.65, 2)
    expect(r.netBenefit).toBe(471)
  })

  it('el punto de equilibrio ≈ recuperar 0.4% de las ventas', () => {
    const r = computeRoi({ monthlySales: 200_000, recoveredPct: 0 })
    expect(r.breakEvenPct).toBeCloseTo(0.43, 2)
    expect(computeRoi({ monthlySales: 200_000, recoveredPct: r.breakEvenPct! }).netBenefit).toBeCloseTo(0, 6)
    expect(r.breakEvenSales).toBeCloseTo(860)
  })

  it('maneja ventas o margen en cero', () => {
    expect(computeRoi({ monthlySales: 0, recoveredPct: 2 }).breakEvenPct).toBeNull()
    expect(computeRoi({ monthlySales: 1000, recoveredPct: 2, marginPct: 0 }).breakEvenSales).toBeNull()
  })
})

describe('WhatsApp', () => {
  it('normaliza celulares peruanos', () => {
    expect(normalizePeruPhone('987 654 321')).toBe('51987654321')
    expect(normalizePeruPhone('+51 987-654-321')).toBe('51987654321')
    expect(normalizePeruPhone('044 123456')).toBeNull()
  })

  it('arma el enlace wa.me con el mensaje codificado', () => {
    expect(buildWhatsAppLink('Hola ñandú', '987654321')).toBe('https://wa.me/51987654321?text=Hola%20%C3%B1and%C3%BA')
    expect(buildWhatsAppLink('Hola')).toBe('https://wa.me/?text=Hola')
  })

  it('personaliza el mensaje según el estado', () => {
    const client = { id: 'a', name: 'Bodega A', contact: 'Rosa Quispe', rubro: 'abarrotes' as const }
    const base = { clientId: 'a', orderCount: 5, firstPurchase: '2026-01-01', lastPurchase: '2026-02-01', meanInterval: 10, stdInterval: 1, estimatedCycle: false, avgAmount: 100, totalAmount: 500, priority: 200, nextExpectedDate: '2026-02-11', amountAtRisk: 300 }
    const msg = buildWhatsAppMessage(client, { ...base, daysSinceLast: 12, ratio: 1.2, status: 'por_enfriarse' }, 'Distribuidora Demo')
    expect(msg).toContain('Hola Rosa')
    expect(msg).toContain('12 días')
    expect(msg).toContain('cada 10 días')
    expect(msg).toContain('Distribuidora Demo')
  })
})
