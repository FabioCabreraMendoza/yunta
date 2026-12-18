/** Fecha en formato ISO corto: YYYY-MM-DD (sin hora ni zona). */
export type ISODate = string

export type Rubro = 'abarrotes' | 'ferretería' | 'bebidas' | 'útiles' | 'otros'

export interface Client {
  id: string
  /** Nombre del negocio cliente, p. ej. "Bodega Doña Rosa". */
  name: string
  /** Persona de contacto. */
  contact?: string
  rubro: Rubro
  barrio?: string
  /** Teléfono en formato internacional sin "+" (p. ej. 51987654321). */
  phone?: string
}

export interface Order {
  clientId: string
  date: ISODate
  amount: number
}

export type Status = 'en_ciclo' | 'por_enfriarse' | 'enfriado'

export interface ContactEvent {
  clientId: string
  date: ISODate
  /** Estado del cliente en el momento del contacto. */
  statusAtContact: Status
}

export interface ClientMetrics {
  clientId: string
  orderCount: number
  firstPurchase: ISODate
  lastPurchase: ISODate
  daysSinceLast: number
  /** Intervalo medio entre compras, en días. */
  meanInterval: number
  /** Desviación estándar del intervalo entre compras, en días. */
  stdInterval: number
  /** true si el cliente tiene menos de 2 compras y el ciclo es estimado. */
  estimatedCycle: boolean
  avgAmount: number
  totalAmount: number
  /** días desde la última compra / intervalo medio */
  ratio: number
  status: Status
  /** peso del estado × monto promedio */
  priority: number
  nextExpectedDate: ISODate
  /** Venta mensual esperada del cliente que está en juego si no se le contacta. */
  amountAtRisk: number
}

export interface Dataset {
  source: 'seed' | 'csv'
  clients: Client[]
  orders: Order[]
  /** Descripción de origen, p. ej. el nombre del archivo importado. */
  label: string
  loadedAt: string
}
