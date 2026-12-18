export interface Plan {
  id: 'starter' | 'pro' | 'ia'
  name: string
  price: number
  tagline: string
  features: string[]
  highlight?: boolean
}

export const PLANS: Plan[] = [
  {
    id: 'starter',
    name: 'Starter',
    price: 0,
    tagline: 'Para ordenar tu cartera y probar el método.',
    features: ['Hasta 30 clientes', 'Corrida semanal de alertas', 'Lista "A quién escribirle"', 'Importar CSV o Excel', '1 usuario'],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 129,
    tagline: 'Para que ningún cliente se enfríe sin aviso.',
    highlight: true,
    features: [
      'Hasta 500 clientes',
      'Corrida diaria automática',
      'Aviso por WhatsApp con mensaje según el estado',
      'KPIs: contactados a tiempo, retención y riesgo',
      'Ciclo de recompra por cliente',
      '3 usuarios · soporte por WhatsApp',
    ],
  },
  {
    id: 'ia',
    name: 'IA Avanzado',
    price: 249,
    tagline: 'Para equipos de venta que quieren anticiparse.',
    features: [
      'Todo lo del plan Pro',
      'Mensajes redactados con IA según el historial',
      'Predicción de fecha y monto del próximo pedido',
      'Sugerencia de productos para reponer',
      'Clientes y usuarios ilimitados',
      'Reporte semanal para gerencia',
    ],
  },
]

type Cell = boolean | string
export const PLAN_MATRIX: { feature: string; values: [Cell, Cell, Cell] }[] = [
  { feature: 'Clientes en cartera', values: ['30', '500', 'Ilimitados'] },
  { feature: 'Usuarios', values: ['1', '3', 'Ilimitados'] },
  { feature: 'Corrida de alertas', values: ['Semanal', 'Diaria', 'Diaria'] },
  { feature: 'Lista "A quién escribirle hoy"', values: [true, true, true] },
  { feature: 'Importar CSV / Excel', values: [true, true, true] },
  { feature: 'Enlace a WhatsApp con mensaje prellenado', values: ['Mensaje estándar', 'Según el estado', 'Redactado con IA'] },
  { feature: 'KPIs de retención y clientes en riesgo', values: [false, true, true] },
  { feature: 'Historial y ciclo de recompra por cliente', values: ['Básico', true, true] },
  { feature: 'Predicción del próximo pedido y monto', values: [false, false, true] },
  { feature: 'Sugerencia de productos a reponer', values: [false, false, true] },
  { feature: 'Reporte semanal para gerencia', values: [false, false, true] },
  { feature: 'Soporte', values: ['Correo', 'WhatsApp', 'WhatsApp prioritario'] },
]
