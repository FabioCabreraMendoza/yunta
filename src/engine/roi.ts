export const PRO_PLAN_PRICE = 129

export interface RoiInput {
  /** Ventas mensuales en soles. */
  monthlySales: number
  /** Porcentaje de las ventas que se recupera gracias a las alertas (0–100). */
  recoveredPct: number
  /** Margen bruto (0–100). Por defecto 15. */
  marginPct?: number
  /** Costo mensual de la herramienta. Por defecto el plan Pro. */
  planCost?: number
}

export interface RoiResult {
  recoveredSales: number
  grossProfit: number
  /** Utilidad bruta recuperada / costo del plan. 4.6 = "4.6x". */
  roiMultiple: number
  netBenefit: number
  /** % de las ventas que hay que recuperar para cubrir el plan. null si no hay ventas o margen. */
  breakEvenPct: number | null
  breakEvenSales: number | null
}

export function computeRoi({ monthlySales, recoveredPct, marginPct = 15, planCost = PRO_PLAN_PRICE }: RoiInput): RoiResult {
  const sales = Math.max(0, monthlySales)
  const recovered = Math.max(0, recoveredPct) / 100
  const margin = Math.max(0, marginPct) / 100
  const recoveredSales = sales * recovered
  const grossProfit = recoveredSales * margin
  const canBreakEven = sales > 0 && margin > 0
  return {
    recoveredSales,
    grossProfit,
    roiMultiple: planCost > 0 ? grossProfit / planCost : 0,
    netBenefit: grossProfit - planCost,
    breakEvenPct: canBreakEven ? (planCost / (sales * margin)) * 100 : null,
    breakEvenSales: margin > 0 ? planCost / margin : null,
  }
}
