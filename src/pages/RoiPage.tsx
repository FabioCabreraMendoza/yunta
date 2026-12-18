import { useState } from 'react'
import { PRO_PLAN_PRICE, computeRoi, formatSoles } from '../engine'
import { usePilotCta } from '../lib/usePilotCta'

function NumberSlider({ id, label, value, onChange, min, max, step, suffix, hint }: { id: string; label: string; value: number; onChange: (v: number) => void; min: number; max: number; step: number; suffix: string; hint?: string }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="label mb-0">{label}</label>
        <div className="flex items-center rounded-xl border border-line bg-white focus-within:border-blue">
          <input
            id={id}
            type="number"
            inputMode="decimal"
            className="w-20 rounded-xl bg-transparent px-2 py-1.5 text-right font-bold outline-none"
            value={value}
            min={min}
            max={max}
            step={step}
            onChange={(e) => onChange(Math.min(max, Math.max(0, Number(e.target.value) || 0)))}
          />
          <span className="pr-3 text-sm text-muted">{suffix}</span>
        </div>
      </div>
      <input type="range" aria-label={label} className="mt-3 w-full accent-blue" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  )
}

export default function RoiPage() {
  const pilot = usePilotCta()
  const [sales, setSales] = useState(200_000)
  const [recovered, setRecovered] = useState(2)
  const [margin, setMargin] = useState(15)
  const r = computeRoi({ monthlySales: sales, recoveredPct: recovered, marginPct: margin })
  const profitable = r.netBenefit >= 0
  const barMax = Math.max(r.grossProfit, PRO_PLAN_PRICE) || 1

  return (
    <div className="bg-mist py-10 md:py-16">
      <div className="container-y">
        <p className="eyebrow">Calculadora de ROI</p>
        <h1 className="mt-2 max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">¿Cuánto te devuelve Yunta cada mes?</h1>
        <p className="mt-3 max-w-2xl text-muted">
          Si las alertas te ayudan a recuperar aunque sea una pequeña parte de las ventas que hoy se pierden por clientes que se enfrían, el plan Pro ({formatSoles(PRO_PLAN_PRICE)}/mes) se paga solo.
        </p>

        <div className="mt-10 grid gap-5 lg:grid-cols-[1fr_1.1fr]">
          <section className="card space-y-7 p-6" aria-labelledby="entradas">
            <h2 id="entradas" className="font-bold">Tus números</h2>
            <div>
              <label htmlFor="ventas" className="label">Ventas mensuales</label>
              <div className="flex">
                <span className="inline-flex items-center rounded-l-xl border border-r-0 border-line bg-mist px-3 text-sm font-semibold text-muted">S/</span>
                <input id="ventas" type="number" inputMode="numeric" min={0} step={1000} className="field rounded-l-none text-lg font-bold" value={sales} onChange={(e) => setSales(Math.max(0, Number(e.target.value) || 0))} />
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {[50_000, 100_000, 200_000, 500_000].map((v) => (
                  <button key={v} type="button" onClick={() => setSales(v)} className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${sales === v ? 'bg-ink text-white ring-ink' : 'bg-white ring-line hover:ring-blue'}`}>
                    {formatSoles(v)}
                  </button>
                ))}
              </div>
            </div>
            <NumberSlider id="recuperado" label="Ventas recuperadas" value={recovered} onChange={setRecovered} min={0} max={10} step={0.1} suffix="%" hint="Ventas que vuelves a cerrar porque escribiste a tiempo." />
            <NumberSlider id="margen" label="Margen bruto" value={margin} onChange={setMargin} min={1} max={50} step={0.5} suffix="%" hint="Por defecto 15%, típico en distribución mayorista." />
          </section>

          <section className="space-y-4" aria-labelledby="resultado" aria-live="polite">
            <div className={`rounded-2xl p-6 ${profitable ? 'bg-navy text-white' : 'card'}`}>
              <h2 id="resultado" className={`text-sm font-semibold ${profitable ? 'text-lavender' : 'text-muted'}`}>ROI frente al plan Pro</h2>
              <p className={`mt-1 text-6xl font-extrabold tracking-tight ${profitable ? 'text-mint' : 'text-ink'}`}>{(Math.floor(r.roiMultiple * 10) / 10).toFixed(1)}x</p>
              <p className={`mt-2 text-sm ${profitable ? 'text-lavender' : 'text-muted'}`}>
                Por cada S/ 1 del plan recuperas {formatSoles(r.roiMultiple, true)} de utilidad bruta.
              </p>
              <div className="mt-6 space-y-3 text-sm">
                {[
                  { k: 'Utilidad recuperada', v: r.grossProfit, c: 'bg-mint' },
                  { k: 'Costo del plan Pro', v: PRO_PLAN_PRICE, c: 'bg-lavender' },
                ].map((b) => (
                  <div key={b.k}>
                    <div className="flex justify-between"><span>{b.k}</span><strong>{formatSoles(b.v)}</strong></div>
                    <div className={`mt-1 h-2.5 rounded-full ${profitable ? 'bg-white/10' : 'bg-mist'}`}>
                      <div className={`h-full rounded-full ${b.c}`} style={{ width: `${(b.v / barMax) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-3">
              <div className="card p-4">
                <dt className="text-xs font-semibold text-muted">Ventas recuperadas / mes</dt>
                <dd className="mt-1 text-2xl font-extrabold tracking-tight">{formatSoles(r.recoveredSales)}</dd>
              </div>
              <div className="card p-4">
                <dt className="text-xs font-semibold text-muted">Beneficio neto / mes</dt>
                <dd className={`mt-1 text-2xl font-extrabold tracking-tight ${profitable ? '' : 'text-[#c0002a]'}`}>{formatSoles(r.netBenefit)}</dd>
              </div>
              <div className="card col-span-2 p-4">
                <dt className="text-xs font-semibold text-muted">Punto de equilibrio</dt>
                <dd className="mt-1">
                  {r.breakEvenPct === null ? (
                    <span className="text-muted">Ingresa ventas y margen mayores a cero.</span>
                  ) : (
                    <>
                      <span className="text-2xl font-extrabold tracking-tight">{r.breakEvenPct.toFixed(2)}%</span>{' '}
                      <span className="text-sm text-muted">de tus ventas ({formatSoles(r.breakEvenSales ?? 0)} al mes) cubre el plan Pro.</span>
                      <div className="relative mt-4 h-2.5 rounded-full bg-mist" aria-hidden="true">
                        <div className="absolute inset-y-0 left-0 rounded-full bg-blue" style={{ width: `${Math.min(100, (recovered / 10) * 100)}%` }} />
                        <div className="absolute -top-1.5 h-5 w-1 rounded bg-ink" style={{ left: `${Math.min(100, (r.breakEvenPct / 10) * 100)}%` }} />
                      </div>
                      <p className="mt-2 text-xs text-muted">Barra: lo que recuperas ({recovered}%) · Marca: equilibrio. Escala de 0% a 10%.</p>
                    </>
                  )}
                </dd>
              </div>
            </dl>
            <button type="button" onClick={pilot} className="btn-primary w-full">Súmate al piloto de 90 días</button>
          </section>
        </div>
        <p className="mt-6 text-xs text-muted">
          Fórmula: ROI = ventas × % recuperado × margen ÷ {formatSoles(PRO_PLAN_PRICE)}. Equilibrio = {formatSoles(PRO_PLAN_PRICE)} ÷ (ventas × margen). Es una estimación, no una promesa de resultados.
        </p>
      </div>
    </div>
  )
}
