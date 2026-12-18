import type { Client, ClientMetrics } from './types'

const RUBRO_TEXT: Record<Client['rubro'], string> = {
  abarrotes: 'abarrotes',
  ferretería: 'ferretería',
  bebidas: 'bebidas',
  útiles: 'útiles escolares y de oficina',
  otros: 'productos',
}

export function buildWhatsAppMessage(client: Client, m: ClientMetrics, sender: string): string {
  const who = client.contact ? client.contact.split(' ')[0] : client.name
  const from = sender.trim() || 'su distribuidor'
  const rubro = RUBRO_TEXT[client.rubro]
  const ciclo = Math.round(m.meanInterval)
  switch (m.status) {
    case 'en_ciclo':
      return `Hola ${who}, le saluda ${from}. ¿Cómo va el stock de ${rubro}? Si necesita reponer, le separamos su pedido hoy mismo.`
    case 'por_enfriarse':
      return `Hola ${who} 👋, le saluda ${from}. Ya van ${m.daysSinceLast} días desde su último pedido y usted suele reponer cada ${ciclo} días. ¿Le preparamos su pedido de ${rubro} para esta semana?`
    case 'enfriado':
      return `Hola ${who}, le saluda ${from}. Hace ${m.daysSinceLast} días que no le atendemos y queremos saber si todo está bien. Tenemos stock de ${rubro} disponible; ¿le cotizamos su reposición?`
  }
}

/** Normaliza un celular peruano: 9 dígitos que empiezan en 9 → 51XXXXXXXXX. Devuelve null si no es válido. */
export function normalizePeruPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '')
  if (/^9\d{8}$/.test(digits)) return `51${digits}`
  if (/^519\d{8}$/.test(digits)) return digits
  return null
}

/**
 * Enlace wa.me con el mensaje prellenado. Sin teléfono, WhatsApp pide elegir el contacto
 * (así los clientes simulados nunca apuntan a un número real).
 */
export function buildWhatsAppLink(text: string, phone?: string | null): string {
  const target = phone ? normalizePeruPhone(phone) : null
  return `https://wa.me/${target ?? ''}?text=${encodeURIComponent(text)}`
}
