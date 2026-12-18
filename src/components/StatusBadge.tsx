import { STATUS_LABEL, type Status } from '../engine'

const STYLES: Record<Status, { pill: string; dot: string }> = {
  en_ciclo: { pill: 'bg-mint/25 text-ink ring-mint', dot: 'bg-[#00b38c]' },
  por_enfriarse: { pill: 'bg-lavender/40 text-navy ring-lavender', dot: 'bg-blue' },
  enfriado: { pill: 'bg-navy text-white ring-navy', dot: 'bg-white' },
}

const ICON: Record<Status, string> = { en_ciclo: '●', por_enfriarse: '◐', enfriado: '❄' }

export function StatusBadge({ status, size = 'md' }: { status: Status; size?: 'sm' | 'md' }) {
  const s = STYLES[status]
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full font-semibold ring-1 ring-inset ${s.pill} ${size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'}`}
    >
      <span aria-hidden="true" className="leading-none">{ICON[status]}</span>
      {STATUS_LABEL[status]}
    </span>
  )
}

/** Color de marca por estado, para gráficos. */
export const STATUS_COLOR: Record<Status, string> = {
  en_ciclo: '#00C99E',
  por_enfriarse: '#8F84FF',
  enfriado: '#0E007F',
}
