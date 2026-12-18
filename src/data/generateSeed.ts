// Generador determinista de datos simulados. Sin dependencias en tiempo de ejecución para que
// `node scripts/generate-seed.ts` pueda ejecutarlo directamente (type stripping de Node ≥ 22.18).
import type { Client, ContactEvent, Order, Rubro, Status } from '../engine/types'

export interface Seed {
  asOf: string
  generatedWith: string
  clients: Client[]
  orders: Order[]
  contacts: ContactEvent[]
}

export const SEED_AS_OF = '2026-12-15'
export const SEED_NUMBER = 20261215

/** PRNG mulberry32: misma semilla → misma secuencia. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Negocios ficticios con nombres y barrios típicos de Trujillo. No corresponden a negocios reales.
const CLIENTS: [name: string, contact: string, rubro: Rubro, barrio: string][] = [
  ['Bodega Doña Rosa', 'Rosa Quispe', 'abarrotes', 'El Porvenir'],
  ['Minimarket La Esperanza', 'Julio Alvarado', 'abarrotes', 'La Esperanza'],
  ['Bodega San Judas', 'Carmen Rodríguez', 'abarrotes', 'Florencia de Mora'],
  ['Comercial Los Pinos', 'Víctor Gutiérrez', 'abarrotes', 'Víctor Larco'],
  ['Bodega El Chalán', 'Martha Castillo', 'abarrotes', 'Alto Trujillo'],
  ['Minimarket Mansiche', 'Luis Rebaza', 'abarrotes', 'Mansiche'],
  ['Abarrotes Santa Rosa', 'Elena Vásquez', 'abarrotes', 'Santa María'],
  ['Bodega Huanchaquito', 'Pedro Lescano', 'abarrotes', 'Huanchaco'],
  ['Minimarket Las Quintanas', 'Gladys Pereda', 'abarrotes', 'Las Quintanas'],
  ['Bodega Moche Bello', 'Segundo Reyes', 'abarrotes', 'Moche'],
  ['Comercial Primavera', 'Doris Valverde', 'abarrotes', 'Primavera'],
  ['Bodega La Noria', 'Ángel Mendoza', 'abarrotes', 'La Noria'],
  ['Abarrotes El Milagro', 'Teresa Cruzado', 'abarrotes', 'El Milagro'],
  ['Bodega Covicorti', 'Hugo Paredes', 'abarrotes', 'Covicorti'],
  ['Distribuidora de Bebidas El Inca', 'Raúl Sánchez', 'bebidas', 'Centro Histórico'],
  ['Licorería Buenos Aires', 'Miriam Ávila', 'bebidas', 'Buenos Aires'],
  ['Bebidas Palermo', 'César Benites', 'bebidas', 'Palermo'],
  ['Depósito Laredo', 'Norma Ríos', 'bebidas', 'Laredo'],
  ['Bebidas San Andrés', 'Óscar Polo', 'bebidas', 'San Andrés'],
  ['Depósito La Libertad', 'Juana Zavaleta', 'bebidas', 'Monserrate'],
  ['Licorería El Bosque', 'Fernando Cabanillas', 'bebidas', 'El Bosque'],
  ['Bebidas Salaverry', 'Patricia Chávez', 'bebidas', 'Salaverry'],
  ['Depósito Chicago', 'Wilmer Ruiz', 'bebidas', 'Chicago'],
  ['Ferretería El Chimú', 'Jorge Loyola', 'ferretería', 'Chan Chan'],
  ['Ferretería Santa Inés', 'Rocío Aguilar', 'ferretería', 'Santa Inés'],
  ['Ferretería Los Jardines', 'Manuel Horna', 'ferretería', 'Los Jardines'],
  ['Ferretería California', 'Silvia Narváez', 'ferretería', 'Urb. California'],
  ['Ferretería El Constructor', 'Edwin Bazán', 'ferretería', 'Alto Trujillo'],
  ['Ferretería La Merced', 'Karina Salazar', 'ferretería', 'Centro Histórico'],
  ['Ferretería Galeno', 'Alberto Florián', 'ferretería', 'El Porvenir'],
  ['Ferretería Huamán', 'Lucía Huamán', 'ferretería', 'Huamán'],
  ['Ferretería San Isidro', 'Ricardo Vega', 'ferretería', 'San Isidro'],
  ['Librería San Andrés', 'Milagros León', 'útiles', 'San Andrés'],
  ['Librería El Estudiante', 'Iván Carranza', 'útiles', 'La Esperanza'],
  ['Bazar y Librería Primavera', 'Ana Rodríguez', 'útiles', 'Primavera'],
  ['Librería Universitaria Norte', 'Daniel Miranda', 'útiles', 'Monserrate'],
  ['Librería Moche', 'Yolanda Ulloa', 'útiles', 'Moche'],
  ['Útiles La Libertad', 'Félix Burgos', 'útiles', 'Centro Histórico'],
  ['Librería Victoria', 'Sonia Pajares', 'útiles', 'Víctor Larco'],
  ['Bazar Florencia', 'Javier Otiniano', 'útiles', 'Florencia de Mora'],
]

const PROFILE: Record<Rubro, { interval: [number, number]; ticket: [number, number] }> = {
  abarrotes: { interval: [7, 15], ticket: [450, 1500] },
  bebidas: { interval: [6, 14], ticket: [600, 2200] },
  ferretería: { interval: [15, 35], ticket: [700, 3200] },
  útiles: { interval: [20, 42], ticket: [350, 1800] },
  otros: { interval: [14, 30], ticket: [400, 1200] },
}

const DAY = 86_400_000
const toMs = (d: string) => Date.parse(`${d}T00:00:00Z`)
const toIso = (ms: number) => new Date(ms).toISOString().slice(0, 10)
const slug = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function seasonality(rubro: Rubro, month: number): number {
  if (rubro === 'útiles') return month === 1 || month === 2 ? 1.9 : month === 3 ? 1.4 : 1
  if (rubro === 'bebidas') return month === 11 ? 1.45 : month <= 2 ? 1.2 : 1
  if (rubro === 'abarrotes') return month === 11 ? 1.25 : 1
  return 1
}

export function generateSeed(seed = SEED_NUMBER, asOf = SEED_AS_OF): Seed {
  const rand = mulberry32(seed)
  const between = (min: number, max: number) => min + (max - min) * rand()
  const normal = () => {
    // Box–Muller
    const u = Math.max(rand(), 1e-9)
    const v = rand()
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
  }
  const end = toMs(asOf)
  const start = end - 365 * DAY

  const clients: Client[] = []
  const orders: Order[] = []
  const targetStatus: Status[] = []

  CLIENTS.forEach(([name, contact, rubro, barrio], i) => {
    const id = `c${String(i + 1).padStart(2, '0')}-${slug(name)}`
    clients.push({ id, name, contact, rubro, barrio })

    const p = PROFILE[rubro]
    const interval = between(p.interval[0], p.interval[1])
    const ticket = between(p.ticket[0], p.ticket[1])
    const cv = between(0.08, 0.28)

    // Estado objetivo hoy: ~55% en ciclo, ~25% por enfriarse, ~20% enfriado.
    const r = rand()
    const status: Status = r < 0.55 ? 'en_ciclo' : r < 0.8 ? 'por_enfriarse' : 'enfriado'
    targetStatus.push(status)
    const ratio = status === 'en_ciclo' ? between(0.05, 0.7) : status === 'por_enfriarse' ? between(0.95, 1.4) : between(1.8, 4)
    // Algunos enfriados ya llevan más de 90 días sin comprar (cuentan como no retenidos).
    const lostGap = status === 'enfriado' && rand() < 0.45 ? Math.round(between(95, 150)) : null

    // Algunos clientes son nuevos (empezaron a comprar hace 4–8 meses).
    const firstAllowed = rand() < 0.15 ? end - Math.round(between(120, 240)) * DAY : start

    let t = end - (lostGap ?? Math.round(ratio * interval)) * DAY
    const dates: number[] = []
    while (t >= firstAllowed) {
      dates.push(t)
      const step = Math.max(2, Math.round(interval * (1 + cv * normal())))
      t -= step * DAY
    }
    for (const d of dates.reverse()) {
      const month = new Date(d).getUTCMonth()
      const amount = ticket * seasonality(rubro, month) * (1 + 0.2 * normal())
      orders.push({ clientId: id, date: toIso(d), amount: Math.max(80, Math.round(amount * 10) / 10) })
    }
  })

  orders.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.clientId < b.clientId ? -1 : 1))

  // Historial de contactos de los últimos 30 días (para el KPI "contactados a tiempo").
  const contacts: ContactEvent[] = []
  for (let k = 0; k < 18; k++) {
    const idx = Math.floor(rand() * clients.length)
    const daysAgo = 1 + Math.floor(rand() * 28)
    const roll = rand()
    const statusAtContact: Status = roll < 0.5 ? 'por_enfriarse' : roll < 0.62 ? 'en_ciclo' : 'enfriado'
    contacts.push({ clientId: clients[idx].id, date: toIso(end - daysAgo * DAY), statusAtContact })
  }
  contacts.sort((a, b) => (a.date < b.date ? -1 : 1))

  return { asOf, generatedWith: `mulberry32(${seed})`, clients, orders, contacts }
}
