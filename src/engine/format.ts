const soles = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN', maximumFractionDigits: 0 })
const solesDec = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN', minimumFractionDigits: 2, maximumFractionDigits: 2 })
const num = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 0 })

/** "S/ 1,234" (es-PE usa "S/" como símbolo de PEN). */
export function formatSoles(value: number, decimals = false): string {
  return (decimals ? solesDec : soles).format(value).replace(/\u00a0/g, ' ')
}

export function formatNumber(value: number): string {
  return num.format(value)
}

export function formatPct(value: number, decimals = 0): string {
  return `${(value * 100).toFixed(decimals)}%`
}

export function plural(n: number, singular: string, pluralForm = `${singular}s`): string {
  return `${formatNumber(n)} ${n === 1 ? singular : pluralForm}`
}
