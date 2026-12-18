import { addDays, daysBetween, type ContactEvent, type Dataset } from '../engine'
import type { Seed } from './generateSeed'
import seedJson from './seed.json'

const seed = seedJson as Seed

/**
 * El seed se generó con fecha de corte fija. Para que la demo siempre se vea "al día",
 * todas sus fechas se desplazan para que esa fecha de corte coincida con `today`.
 */
export function seedDataset(today: string): { dataset: Dataset; contacts: ContactEvent[] } {
  const shift = daysBetween(seed.asOf, today)
  return {
    dataset: {
      source: 'seed',
      label: `Datos simulados · ${seed.clients.length} clientes de Trujillo`,
      loadedAt: today,
      clients: seed.clients,
      orders: seed.orders.map((o) => ({ ...o, date: addDays(o.date, shift) })),
    },
    contacts: seed.contacts.map((c) => ({ ...c, date: addDays(c.date, shift) })),
  }
}

export const SEED_CLIENT_COUNT = seed.clients.length
