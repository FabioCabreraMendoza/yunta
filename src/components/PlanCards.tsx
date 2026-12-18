import { PLANS } from '../lib/plans'
import { formatSoles } from '../engine'
import { usePilotCta } from '../lib/usePilotCta'

export function PlanCards() {
  const pilot = usePilotCta()
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {PLANS.map((p) => (
        <article
          key={p.id}
          className={`relative flex flex-col rounded-2xl p-6 ${p.highlight ? 'bg-navy text-white shadow-xl shadow-blue/20 md:-my-3 md:py-9' : 'card'}`}
        >
          {p.highlight && (
            <span className="absolute -top-3 left-6 rounded-full bg-mint px-3 py-1 text-xs font-bold text-ink">Recomendado para el piloto</span>
          )}
          <h3 className="text-lg font-bold">{p.name}</h3>
          <p className={`mt-1 text-sm ${p.highlight ? 'text-lavender' : 'text-muted'}`}>{p.tagline}</p>
          <p className="mt-5 flex items-baseline gap-1">
            <span className="text-4xl font-extrabold tracking-tight">{p.price === 0 ? 'Gratis' : formatSoles(p.price)}</span>
            {p.price > 0 && <span className={`text-sm ${p.highlight ? 'text-lavender' : 'text-muted'}`}>/mes</span>}
          </p>
          <ul className="mt-6 flex-1 space-y-2.5 text-sm">
            {p.features.map((f) => (
              <li key={f} className="flex gap-2">
                <span aria-hidden="true" className={p.highlight ? 'text-mint' : 'text-blue'}>✓</span>
                {f}
              </li>
            ))}
          </ul>
          <button type="button" onClick={pilot} className={`mt-7 ${p.highlight ? 'btn-mint' : 'btn-ghost'}`}>
            {p.price === 0 ? 'Empezar gratis' : 'Súmate al piloto'}
          </button>
        </article>
      ))}
    </div>
  )
}
