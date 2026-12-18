import { isValidISODate } from './dates'
import type { Client, Order, Rubro } from './types'
import { normalizePeruPhone } from './whatsapp'

export interface CsvIssue {
  line: number
  message: string
}

export interface CsvParseResult {
  clients: Client[]
  orders: Order[]
  errors: CsvIssue[]
  rowsRead: number
}

type Field = 'cliente' | 'fecha' | 'monto' | 'rubro' | 'telefono' | 'barrio' | 'contacto'

const HEADER_ALIASES: Record<Field, string[]> = {
  cliente: ['cliente', 'client', 'customer', 'nombre', 'razon social', 'negocio'],
  fecha: ['fecha', 'date', 'fecha pedido', 'fecha de compra', 'dia'],
  monto: ['monto', 'importe', 'total', 'amount', 'venta', 'valor', 'monto s/'],
  rubro: ['rubro', 'categoria', 'giro', 'sector'],
  telefono: ['telefono', 'whatsapp', 'celular', 'phone', 'movil'],
  barrio: ['barrio', 'distrito', 'zona', 'urbanizacion'],
  contacto: ['contacto', 'encargado', 'dueno', 'propietario'],
}

export function normalizeText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function slugify(s: string): string {
  return normalizeText(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'cliente'
}

/** Divide una línea CSV respetando comillas dobles ("a, b" y "" como comilla escapada). */
export function splitCsvLine(line: string, delimiter: string): string[] {
  const out: string[] = []
  let cur = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"'
        i++
      } else if (ch === '"') inQuotes = false
      else cur += ch
    } else if (ch === '"') inQuotes = true
    else if (ch === delimiter) {
      out.push(cur)
      cur = ''
    } else cur += ch
  }
  out.push(cur)
  return out.map((v) => v.trim())
}

export function detectDelimiter(line: string): string {
  const candidates = [';', ',', '\t']
  let best = ','
  let bestCount = 0
  for (const d of candidates) {
    const count = splitCsvLine(line, d).length - 1
    if (count > bestCount) {
      best = d
      bestCount = count
    }
  }
  return best
}

/** Acepta YYYY-MM-DD, YYYY/MM/DD, DD/MM/YYYY, DD-MM-YYYY y DD/MM/YY. */
export function parseDate(raw: string): string | null {
  const s = raw.trim()
  let y: number, m: number, d: number
  let match = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[ T].*)?$/.exec(s)
  if (match) {
    ;[y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])]
  } else if ((match = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})(?:[ T].*)?$/.exec(s))) {
    ;[d, m, y] = [Number(match[1]), Number(match[2]), Number(match[3])]
    if (y < 100) y += 2000
  } else return null
  const iso = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  return isValidISODate(iso) ? iso : null
}

/** Acepta "1250", "1,250.50", "S/ 1.250,50", "S/. 980". Devuelve null si no es un número positivo. */
export function parseAmount(raw: string): number | null {
  let s = raw.replace(/s\/\.?|pen/gi, '').replace(/\s/g, '')
  if (!s) return null
  const lastComma = s.lastIndexOf(',')
  const lastDot = s.lastIndexOf('.')
  if (lastComma >= 0 && lastDot >= 0) {
    // El último separador es el decimal.
    s = lastComma > lastDot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')
  } else if (lastComma >= 0) {
    s = /^\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.')
  }
  if (!/^\d+(\.\d+)?$/.test(s)) return null
  const n = Number(s)
  return n > 0 && Number.isFinite(n) ? n : null
}

export function parseRubro(raw: string | undefined): Rubro {
  const r = normalizeText(raw ?? '')
  if (r.startsWith('abarrote') || r.startsWith('bodega') || r.startsWith('minimarket')) return 'abarrotes'
  if (r.startsWith('ferret')) return 'ferretería'
  if (r.startsWith('bebida') || r.startsWith('licor')) return 'bebidas'
  if (r.startsWith('util') || r.startsWith('libreri')) return 'útiles'
  return 'otros'
}

function mapHeader(cells: string[]): Partial<Record<Field, number>> | null {
  const map: Partial<Record<Field, number>> = {}
  cells.forEach((cell, i) => {
    const n = normalizeText(cell)
    for (const [field, aliases] of Object.entries(HEADER_ALIASES) as [Field, string[]][]) {
      if (map[field] === undefined && aliases.includes(n)) map[field] = i
    }
  })
  return map.cliente !== undefined && map.fecha !== undefined && map.monto !== undefined ? map : null
}

/**
 * Convierte un CSV de pedidos (cliente, fecha, monto [, rubro, telefono, barrio, contacto])
 * en clientes y pedidos. Las filas inválidas se reportan y se omiten.
 */
export function parseOrdersCsv(text: string): CsvParseResult {
  const lines = text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/)
  const firstIdx = lines.findIndex((l) => l.trim() !== '')
  const errors: CsvIssue[] = []
  if (firstIdx < 0) return { clients: [], orders: [], errors: [{ line: 1, message: 'El archivo está vacío.' }], rowsRead: 0 }

  const delimiter = detectDelimiter(lines[firstIdx])
  const headerCells = splitCsvLine(lines[firstIdx], delimiter)
  let columns = mapHeader(headerCells)
  let startIdx = firstIdx + 1
  if (!columns) {
    // Sin encabezado reconocible: si la primera fila ya parece un pedido, asumimos cliente,fecha,monto.
    if (headerCells.length >= 3 && parseDate(headerCells[1]) && parseAmount(headerCells[2]) !== null) {
      columns = { cliente: 0, fecha: 1, monto: 2 }
      startIdx = firstIdx
    } else {
      return {
        clients: [],
        orders: [],
        errors: [{ line: firstIdx + 1, message: 'No se encontraron las columnas cliente, fecha y monto en el encabezado.' }],
        rowsRead: 0,
      }
    }
  }
  const col = columns

  const clients = new Map<string, Client>()
  const orders: Order[] = []
  let rowsRead = 0
  for (let i = startIdx; i < lines.length; i++) {
    const line = lines[i]
    if (line.trim() === '') continue
    rowsRead++
    const cells = splitCsvLine(line, delimiter)
    const get = (f: Field) => (col[f] !== undefined ? (cells[col[f]!] ?? '') : '')
    const name = get('cliente').replace(/\s+/g, ' ')
    const date = parseDate(get('fecha'))
    const amount = parseAmount(get('monto'))
    const lineNo = i + 1
    if (!name) {
      errors.push({ line: lineNo, message: 'Falta el nombre del cliente.' })
      continue
    }
    if (!date) {
      errors.push({ line: lineNo, message: `Fecha no reconocida: "${get('fecha')}". Usa AAAA-MM-DD o DD/MM/AAAA.` })
      continue
    }
    if (amount === null) {
      errors.push({ line: lineNo, message: `Monto no válido: "${get('monto')}".` })
      continue
    }
    const id = slugify(name)
    let client = clients.get(id)
    if (!client) {
      client = { id, name, rubro: parseRubro(get('rubro')) }
      clients.set(id, client)
    }
    const barrio = get('barrio')
    const contact = get('contacto')
    const phone = get('telefono')
    if (barrio && !client.barrio) client.barrio = barrio
    if (contact && !client.contact) client.contact = contact
    if (phone && !client.phone) {
      const normalized = normalizePeruPhone(phone)
      if (normalized) client.phone = normalized
      else errors.push({ line: lineNo, message: `Teléfono no reconocido para ${name}: "${phone}" (se importa sin teléfono).` })
    }
    if (client.rubro === 'otros' && get('rubro')) client.rubro = parseRubro(get('rubro'))
    orders.push({ clientId: id, date, amount: Math.round(amount * 100) / 100 })
  }
  orders.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
  return { clients: [...clients.values()], orders, errors, rowsRead }
}

function csvCell(v: string | number): string {
  const s = String(v)
  return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function ordersToCsv(clients: readonly Client[], orders: readonly Order[]): string {
  const byId = new Map(clients.map((c) => [c.id, c]))
  const rows = [['cliente', 'fecha', 'monto', 'rubro'].join(',')]
  for (const o of orders) {
    const c = byId.get(o.clientId)
    if (!c) continue
    rows.push([csvCell(c.name), o.date, o.amount.toFixed(2), c.rubro].join(','))
  }
  return rows.join('\n') + '\n'
}

/** Último día con pedidos del archivo, útil como fecha de corte para datos históricos. */
export function lastOrderDate(orders: readonly Order[]): string | null {
  let max: string | null = null
  for (const o of orders) if (!max || o.date > max) max = o.date
  return max
}

