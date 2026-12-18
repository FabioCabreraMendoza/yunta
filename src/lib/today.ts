import type { ISODate } from '../engine'

/** Fecha de hoy en Lima (YYYY-MM-DD), independiente de la zona horaria del navegador. */
export function todayISO(now = new Date()): ISODate {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

const longFmt = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const shortFmt = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const monthFmt = new Intl.DateTimeFormat('es-PE', { month: 'short', timeZone: 'UTC' })

export const formatDateLong = (d: ISODate) => longFmt.format(new Date(`${d}T00:00:00Z`))
export const formatDateShort = (d: ISODate) => shortFmt.format(new Date(`${d}T00:00:00Z`)).replace('.', '')
export const formatMonth = (d: ISODate) => monthFmt.format(new Date(`${d}T00:00:00Z`)).replace('.', '')

export function relativeDays(days: number): string {
  if (days === 0) return 'hoy'
  if (days === 1) return 'mañana'
  if (days === -1) return 'ayer'
  return days > 0 ? `en ${days} días` : `hace ${-days} días`
}
