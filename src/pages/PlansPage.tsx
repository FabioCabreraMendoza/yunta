import { PlanCards } from '../components/PlanCards'
import { PLANS, PLAN_MATRIX } from '../lib/plans'
import { formatSoles } from '../engine'
import { Link } from 'react-router-dom'

function Cell({ v }: { v: boolean | string }) {
  if (v === true) return <span className="font-bold text-blue" aria-label="Incluido">✓</span>
  if (v === false) return <span className="text-line" aria-label="No incluido">—</span>
  return <span>{v}</span>
}

export default function PlansPage() {
  return (
    <div className="py-10 md:py-16">
      <div className="container-y">
        <p className="eyebrow">Planes</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Un plan para cada cartera</h1>
        <p className="mt-3 max-w-2xl text-muted">Precios mensuales en soles. Empieza gratis con Starter y pasa a Pro cuando quieras la corrida diaria y el aviso por WhatsApp.</p>
        <div className="mt-12">
          <PlanCards />
        </div>

        <h2 className="mt-16 text-xl font-bold">Comparativa completa</h2>
        <div className="card mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <caption className="sr-only">Comparativa de planes Starter, Pro e IA Avanzado</caption>
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="sticky left-0 bg-white p-4 font-semibold text-muted">Funcionalidad</th>
                {PLANS.map((p) => (
                  <th key={p.id} scope="col" className={`p-4 text-center ${p.highlight ? 'bg-mist' : ''}`}>
                    <span className="block font-bold">{p.name}</span>
                    <span className="text-xs font-semibold text-muted">{p.price === 0 ? 'Gratis' : `${formatSoles(p.price)}/mes`}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PLAN_MATRIX.map((row) => (
                <tr key={row.feature} className="border-b border-line last:border-0">
                  <th scope="row" className="sticky left-0 bg-white p-4 font-medium">{row.feature}</th>
                  {row.values.map((v, i) => (
                    <td key={i} className={`p-4 text-center ${PLANS[i].highlight ? 'bg-mist' : ''}`}>
                      <Cell v={v} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-6 text-sm text-muted">
          ¿No sabes si te conviene? <Link to="/roi" className="font-semibold text-blue hover:underline">Calcula tu ROI</Link> o <Link to="/app" className="font-semibold text-blue hover:underline">prueba la demo</Link>.
        </p>
      </div>
    </div>
  )
}
