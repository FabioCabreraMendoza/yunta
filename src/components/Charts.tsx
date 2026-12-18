import { useState } from 'react'
import { formatSoles, type Status } from '../engine'
import { STATUS_COLOR } from './StatusBadge'

export interface IntervalBar {
  label: string
  days: number
  detail: string
  current?: boolean
}

const W = 640
const H = 240
const PAD = { top: 16, right: 12, bottom: 28, left: 36 }

function niceMax(v: number): number {
  if (v <= 0) return 10
  const step = v > 100 ? 20 : v > 40 ? 10 : 5
  return Math.ceil(v / step) * step
}

/** Barras de días entre compras, con el ciclo promedio (línea) y ±1 desviación (banda). */
export function CycleChart({ bars, mean, std, status }: { bars: IntervalBar[]; mean: number; std: number; status: Status }) {
  const [active, setActive] = useState<number | null>(null)
  const max = niceMax(Math.max(mean + std, ...bars.map((b) => b.days)) * 1.1)
  const innerW = W - PAD.left - PAD.right
  const innerH = H - PAD.top - PAD.bottom
  const y = (v: number) => PAD.top + innerH - (v / max) * innerH
  const slot = innerW / Math.max(bars.length, 1)
  const barW = Math.max(3, Math.min(28, slot - 2))
  const ticks = [0, max / 2, max]
  const labelEvery = Math.ceil(bars.length / 6)
  const shown = active ?? bars.length - 1

  return (
    <figure>
      <p className="min-h-5 text-sm" aria-live="polite">
        {bars[shown] && (
          <>
            <strong>{bars[shown].current ? `Hoy: ${bars[shown].days} días sin comprar` : `${bars[shown].days} días`}</strong>{' '}
            <span className="text-muted">· {bars[shown].detail}</span>
          </>
        )}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 h-auto w-full" role="img" aria-label={`Días entre compras. Ciclo promedio ${Math.round(mean)} días, desviación ${Math.round(std)} días.`}>
        {/* Banda ±1σ */}
        {std > 0 && (
          <rect x={PAD.left} width={innerW} y={y(Math.min(max, mean + std))} height={y(Math.max(0, mean - std)) - y(Math.min(max, mean + std))} fill="#BAB2FF" opacity="0.25" />
        )}
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="#E4E1F7" strokeWidth="1" />
            <text x={PAD.left - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#5B5873">
              {Math.round(t)}
            </text>
          </g>
        ))}
        {bars.map((b, i) => {
          const x = PAD.left + i * slot + (slot - barW) / 2
          const h = Math.max(2, PAD.top + innerH - y(b.days))
          const fill = b.current ? STATUS_COLOR[status] : '#1C00FF'
          return (
            <g key={i} onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)} onClick={() => setActive(i)}>
              <rect x={PAD.left + i * slot} y={PAD.top} width={slot} height={innerH} fill="transparent" />
              <path
                d={`M${x},${PAD.top + innerH} v${-(h - 3)} q0,-3 3,-3 h${barW - 6} q3,0 3,3 v${h - 3} z`}
                fill={fill}
                opacity={active === null || active === i ? 1 : 0.45}
                stroke={b.current ? '#08070C' : 'none'}
                strokeDasharray={b.current ? '3 2' : undefined}
              >
                <title>{`${b.current ? 'Hoy: ' : ''}${b.days} días · ${b.detail}`}</title>
              </path>
              {(i % labelEvery === 0 || b.current) && (
                <text x={PAD.left + i * slot + slot / 2} y={H - 8} textAnchor="middle" fontSize="11" fill={b.current ? '#08070C' : '#5B5873'} fontWeight={b.current ? 700 : 400}>
                  {b.current ? 'Hoy' : b.label}
                </text>
              )}
            </g>
          )
        })}
        <line x1={PAD.left} x2={W - PAD.right} y1={y(mean)} y2={y(mean)} stroke="#08070C" strokeWidth="2" strokeDasharray="6 4" />
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-blue" aria-hidden="true" /> Días entre compras</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm border border-dashed border-ink" style={{ background: STATUS_COLOR[status] }} aria-hidden="true" /> Días sin comprar hoy</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 border-t-2 border-dashed border-ink" aria-hidden="true" /> Ciclo promedio ({Math.round(mean)} d)</span>
        {std > 0 && <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-4 bg-lavender/50" aria-hidden="true" /> ±1 desviación ({Math.round(std)} d)</span>}
      </figcaption>
    </figure>
  )
}

/** Compras por mes (una serie). */
export function MonthlyChart({ months }: { months: { label: string; amount: number; count: number }[] }) {
  const [active, setActive] = useState<number | null>(null)
  const max = Math.max(1, ...months.map((m) => m.amount))
  const h = 140
  const lastWithData = months.map((m) => m.amount > 0).lastIndexOf(true)
  const shown = active ?? (lastWithData >= 0 ? lastWithData : months.length - 1)
  return (
    <figure>
      <p className="min-h-5 text-sm" aria-live="polite">
        {months[shown] && (
          <>
            <strong>{formatSoles(months[shown].amount)}</strong> <span className="text-muted">· {months[shown].label} · {months[shown].count} compra(s)</span>
          </>
        )}
      </p>
      <div className="mt-3 flex items-end gap-[2px]" style={{ height: h }} role="img" aria-label="Monto comprado por mes en los últimos 12 meses">
        {months.map((m, i) => (
          <button
            key={i}
            type="button"
            className="group flex h-full flex-1 flex-col justify-end focus:outline-none"
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            aria-label={`${m.label}: ${formatSoles(m.amount)}`}
          >
            <span
              className={`block w-full rounded-t-[4px] transition-opacity ${m.amount ? 'bg-blue' : 'bg-line'} ${active !== null && active !== i ? 'opacity-45' : ''}`}
              style={{ height: `${Math.max(2, (m.amount / max) * 100)}%` }}
            />
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex gap-[2px] text-center text-[10px] text-muted">
        {months.map((m, i) => (
          <span key={i} className="flex-1 truncate">
            {m.label.slice(0, 3)}
          </span>
        ))}
      </div>
    </figure>
  )
}
