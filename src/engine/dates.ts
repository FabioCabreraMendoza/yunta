import type { ISODate } from './types'

const DAY_MS = 86_400_000
const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/

/** Convierte YYYY-MM-DD a milisegundos UTC (medianoche). Lanza error si es inválida. */
export function toUTC(date: ISODate): number {
  const m = ISO_RE.exec(date)
  if (!m) throw new Error(`Fecha inválida: ${date}`)
  const [, y, mo, d] = m
  const t = Date.UTC(Number(y), Number(mo) - 1, Number(d))
  const back = new Date(t)
  if (back.getUTCFullYear() !== Number(y) || back.getUTCMonth() !== Number(mo) - 1 || back.getUTCDate() !== Number(d)) {
    throw new Error(`Fecha inválida: ${date}`)
  }
  return t
}

export function isValidISODate(date: string): boolean {
  try {
    toUTC(date)
    return true
  } catch {
    return false
  }
}

export function fromUTC(ms: number): ISODate {
  return new Date(ms).toISOString().slice(0, 10)
}

/** Días enteros de `from` a `to` (positivo si `to` es posterior). */
export function daysBetween(from: ISODate, to: ISODate): number {
  return Math.round((toUTC(to) - toUTC(from)) / DAY_MS)
}

export function addDays(date: ISODate, days: number): ISODate {
  return fromUTC(toUTC(date) + Math.round(days) * DAY_MS)
}

export function compareDates(a: ISODate, b: ISODate): number {
  return a < b ? -1 : a > b ? 1 : 0
}
