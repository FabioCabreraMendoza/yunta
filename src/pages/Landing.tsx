import { Link } from 'react-router-dom'
import { LeadForm } from '../components/LeadForm'
import { PlanCards } from '../components/PlanCards'
import { StatusBadge } from '../components/StatusBadge'
import { formatSoles } from '../engine'
import { useStore } from '../lib/store'
import { usePilotCta } from '../lib/usePilotCta'

function HeroPhone() {
  const { latestRun, dataset } = useStore()
  const names = new Map(dataset.clients.map((c) => [c.id, c]))
  const top = (latestRun?.alerts ?? []).filter((a) => a.status !== 'en_ciclo').slice(0, 4)
  return (
    <div className="relative mx-auto w-full max-w-[320px]">
      <div className="absolute -inset-6 rounded-[3rem] bg-mint/30 blur-3xl" aria-hidden="true" />
      <div className="relative rounded-[2.2rem] border-[10px] border-ink bg-white p-4 text-ink shadow-2xl">
        <p className="eyebrow">Hoy · corrida de las 6:00</p>
        <p className="mt-1 text-lg font-extrabold leading-tight">A quién escribirle hoy</p>
        <ul className="mt-3 space-y-2">
          {top.map((a) => {
            const c = names.get(a.clientId)!
            return (
              <li key={a.clientId} className="rounded-xl border border-line p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold leading-tight">{c.name}</p>
                  <StatusBadge status={a.status} size="sm" />
                </div>
                <p className="mt-1 text-xs text-muted">
                  {a.daysSinceLast} días sin comprar · ciclo {Math.round(a.meanInterval)} d · {formatSoles(a.amountAtRisk)} en riesgo
                </p>
              </li>
            )
          })}
        </ul>
        <div className="mt-3 rounded-xl bg-[#25D366] py-2.5 text-center text-sm font-bold text-ink">Enviar por WhatsApp</div>
      </div>
    </div>
  )
}

const PAINS = [
  { icon: '🧊', title: 'Clientes que se enfrían sin aviso', text: 'Te enteras cuando la bodega ya le compra a otro distribuidor. Para entonces, recuperarla cuesta el doble.' },
  { icon: '🔄', title: 'Reabastecimiento a ciegas', text: 'Nadie sabe cuándo le toca pedir a cada cliente. Se llama a todos o a nadie, y siempre tarde.' },
  { icon: '📒', title: 'Todo depende de la memoria', text: 'Excel, cuaderno y chats de WhatsApp. Si el vendedor falta o se va, la cartera se va con él.' },
]

const COMPARISON = [
  { label: 'Tiempo para armar la lista de contacto', before: 60, after: 15, max: 60, fmt: (v: number) => `${v} min`, gain: '4x más rápido', lowerIsBetter: true },
  { label: 'Clientes inactivos detectados en 15 días', before: 25, after: 70, max: 100, fmt: (v: number) => `${v}%`, gain: '2.8x más clientes a tiempo', lowerIsBetter: false },
  { label: 'Costo mensual de la herramienta', before: 337, after: 129, max: 337, fmt: (v: number) => `S/${v}`, gain: '62% menos', lowerIsBetter: true },
]

const STEPS = [
  { n: '1', title: 'Sube tu historial', text: 'Un CSV o Excel con cliente, fecha y monto. Lo que ya tienes en tu sistema de ventas.' },
  { n: '2', title: 'Yunta corre cada mañana', text: 'Calcula el ciclo de recompra de cada cliente y detecta quién se está demorando más de lo normal.' },
  { n: '3', title: 'Escribes a quien toca', text: 'Una lista corta, ordenada por prioridad, con el mensaje de WhatsApp listo para enviar.' },
]

const MARKET = [
  { tag: 'TAM', value: '≈ 10,600', unit: 'mayoristas', text: 'Mercado total: mayoristas y distribuidores que venden a bodegas y negocios.' },
  { tag: 'SAM', value: '≈ 790', unit: 'mayoristas', text: 'Mercado servible: los que hoy podemos atender con el producto y el canal actuales.' },
  { tag: 'SOM', value: '100', unit: 'clientes', text: 'Meta a 36 meses: clientes pagando un plan de Yunta.' },
]

export default function Landing() {
  const pilot = usePilotCta()
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,#1C00FF_0,transparent_55%)]" aria-hidden="true" />
        <div className="container-y relative grid items-center gap-12 py-14 md:grid-cols-[1.15fr_1fr] md:py-24">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-mint">Para mayoristas y distribuidores de Trujillo</p>
            <h1 className="mt-4 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Tu mejor vendedor <span className="text-mint">ahora en software</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-lavender">
              Yunta revisa cada día el historial de compras de tu cartera y te dice <strong className="text-white">a quién escribirle hoy</strong>, antes de que se enfríe. Con un toque, el aviso sale por WhatsApp.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={pilot} className="btn-mint px-6 py-3.5 text-base">
                Súmate al piloto de 90 días
              </button>
              <Link to="/app" className="btn border border-white/30 px-6 py-3.5 text-base text-white hover:bg-white/10">
                Ver la demo
              </Link>
            </div>
          </div>
          <HeroPhone />
        </div>
      </section>

      {/* Problema */}
      <section className="py-16 md:py-24" aria-labelledby="problema">
        <div className="container-y">
          <p className="eyebrow">El problema</p>
          <h2 id="problema" className="mt-2 max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">Vendes bien, pero tus clientes se van en silencio</h2>
          <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_1.6fr]">
            <div className="flex flex-col justify-center rounded-2xl bg-blue p-8 text-white">
              <p className="text-6xl font-extrabold tracking-tight text-mint sm:text-7xl">6 de 8</p>
              <p className="mt-3 text-xl font-bold">mayoristas entrevistados gestionan su cartera en WhatsApp y cuaderno.</p>
              <p className="mt-3 text-sm text-lavender">Sin un sistema que avise, el seguimiento depende de que alguien se acuerde.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
              {PAINS.map((p) => (
                <article key={p.title} className="card flex gap-4 p-5">
                  <span className="text-2xl" aria-hidden="true">{p.icon}</span>
                  <div>
                    <h3 className="font-bold">{p.title}</h3>
                    <p className="mt-1 text-sm text-muted">{p.text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3X Better */}
      <section className="bg-mist py-16 md:py-24" aria-labelledby="mejor">
        <div className="container-y">
          <p className="eyebrow">3X Better</p>
          <h2 id="mejor" className="mt-2 max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">Hoy vs. con Yunta</h2>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {COMPARISON.map((c) => (
              <article key={c.label} className="card p-6">
                <h3 className="text-sm font-bold text-muted">{c.label}</h3>
                <dl className="mt-5 space-y-4">
                  {[
                    { k: 'Hoy', v: c.before, bar: 'bg-lavender' },
                    { k: 'Con Yunta', v: c.after, bar: 'bg-blue' },
                  ].map((row) => (
                    <div key={row.k}>
                      <div className="flex items-baseline justify-between text-sm">
                        <dt className="font-semibold">{row.k}</dt>
                        <dd className="text-2xl font-extrabold tracking-tight">{c.fmt(row.v)}</dd>
                      </div>
                      <div className="mt-1.5 h-2.5 rounded-full bg-mist">
                        <div className={`h-full rounded-full ${row.bar}`} style={{ width: `${(row.v / c.max) * 100}%` }} />
                      </div>
                    </div>
                  ))}
                </dl>
                <p className="mt-5 inline-flex rounded-full bg-mint/30 px-3 py-1 text-xs font-bold text-ink">{c.gain}</p>
              </article>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted">Estimaciones del modelo de negocio, a validar durante el piloto. “Hoy” = cuaderno, Excel o una herramienta genérica.</p>
        </div>
      </section>

      {/* Cómo funciona */}
      <section className="py-16 md:py-24" aria-labelledby="como">
        <div className="container-y">
          <p className="eyebrow">Cómo funciona</p>
          <h2 id="como" className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Tres pasos, cada mañana</h2>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="card p-6">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-mint text-lg font-extrabold">{s.n}</span>
                <h3 className="mt-4 font-bold">{s.title}</h3>
                <p className="mt-1 text-sm text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/app" className="btn-primary">Probar la demo</Link>
            <Link to="/roi" className="btn-ghost">Calcular mi ROI</Link>
          </div>
        </div>
      </section>

      {/* Planes */}
      <section className="bg-mist py-16 md:py-24" aria-labelledby="planes">
        <div className="container-y">
          <p className="eyebrow">Planes</p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
            <h2 id="planes" className="text-3xl font-extrabold tracking-tight sm:text-4xl">Empieza gratis, crece con tu cartera</h2>
            <Link to="/planes" className="text-sm font-semibold text-blue hover:underline">Comparar planes →</Link>
          </div>
          <div className="mt-12">
            <PlanCards />
          </div>
        </div>
      </section>

      {/* Mercado */}
      <section className="py-16 md:py-24" aria-labelledby="mercado">
        <div className="container-y grid items-center gap-10 md:grid-cols-2">
          <div>
            <p className="eyebrow">Mercado</p>
            <h2 id="mercado" className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Un nicho grande, sin una herramienta hecha para él</h2>
            <dl className="mt-8 space-y-5">
              {MARKET.map((m) => (
                <div key={m.tag} className="flex gap-4">
                  <dt className="w-14 shrink-0 pt-1 text-sm font-extrabold text-blue">{m.tag}</dt>
                  <dd>
                    <p className="text-2xl font-extrabold tracking-tight">
                      {m.value} <span className="text-base font-semibold text-muted">{m.unit}</span>
                    </p>
                    <p className="text-sm text-muted">{m.text}</p>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative mx-auto aspect-square w-full max-w-sm" role="img" aria-label="Círculos concéntricos: TAM 10,600, SAM 790, SOM 100">
            <div className="absolute inset-0 grid place-items-start justify-center rounded-full bg-lavender/40 pt-6">
              <span className="text-xs font-bold text-navy">TAM ≈ 10,600</span>
            </div>
            <div className="absolute inset-[22%] grid place-items-start justify-center rounded-full bg-blue pt-5">
              <span className="text-xs font-bold text-white">SAM ≈ 790</span>
            </div>
            <div className="absolute inset-[40%] grid place-items-center rounded-full bg-mint text-center">
              <span className="text-xs font-extrabold leading-tight text-ink">SOM<br />100</span>
            </div>
          </div>
        </div>
      </section>

      {/* Piloto */}
      <section id="piloto" className="scroll-mt-20 bg-navy py-16 text-white md:py-24" aria-labelledby="piloto-titulo">
        <div className="container-y grid gap-10 md:grid-cols-[1fr_1.3fr]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-mint">Piloto de 90 días</p>
            <h2 id="piloto-titulo" className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Súmate al piloto en Trujillo</h2>
            <p className="mt-4 text-lavender">Buscamos mayoristas y distribuidores que quieran probar Yunta con su propia cartera y medir el resultado con nosotros.</p>
            <ul className="mt-6 space-y-3 text-sm">
              {['Te ayudamos a cargar tu historial de ventas', 'Alertas diarias desde la primera semana', 'Revisamos juntos los resultados al día 90'].map((b) => (
                <li key={b} className="flex gap-2">
                  <span className="text-mint" aria-hidden="true">✓</span>
                  {b}
                </li>
              ))}
            </ul>
          </div>
          <div className="text-ink">
            <LeadForm />
          </div>
        </div>
      </section>
    </>
  )
}
