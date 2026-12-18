import type { ReactNode } from 'react'

export function Kpi({ label, value, hint, accent = false, children }: { label: string; value: string; hint?: ReactNode; accent?: boolean; children?: ReactNode }) {
  return (
    <div className={`rounded-2xl p-4 sm:p-5 ${accent ? 'bg-navy text-white' : 'card'}`}>
      <p className={`text-xs font-semibold ${accent ? 'text-lavender' : 'text-muted'}`}>{label}</p>
      <p className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">{value}</p>
      {hint && <p className={`mt-1 text-xs ${accent ? 'text-lavender' : 'text-muted'}`}>{hint}</p>}
      {children}
    </div>
  )
}
