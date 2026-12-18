import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { usePilotCta } from '../lib/usePilotCta'
import { Logo } from './Logo'

const NAV = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/app', label: 'Demo' },
  { to: '/roi', label: 'Calculadora ROI' },
  { to: '/planes', label: 'Planes' },
]

export function DemoBanner() {
  return (
    <div role="note" className="bg-ink px-4 py-1.5 text-center text-xs font-semibold text-mint">
      <span aria-hidden="true">◆ </span>Datos simulados con fines de demostración
    </div>
  )
}

function Header() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const pilot = usePilotCta()
  useEffect(() => setOpen(false), [location.pathname])

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${isActive ? 'text-blue' : 'text-ink hover:text-blue'}`

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur">
      <div className="container-y flex h-16 items-center justify-between gap-4">
        <Link to="/" aria-label="Yunta, inicio">
          <Logo />
        </Link>
        <nav aria-label="Principal" className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={linkClass}>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <button type="button" onClick={pilot} className="btn-primary hidden sm:inline-flex">
            Súmate al piloto
          </button>
          <button
            type="button"
            className="btn-ghost px-3 md:hidden"
            aria-expanded={open}
            aria-controls="menu-movil"
            onClick={() => setOpen((v) => !v)}
          >
            <span className="sr-only">{open ? 'Cerrar menú' : 'Abrir menú'}</span>
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
              {open ? (
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </div>
      {open && (
        <nav id="menu-movil" aria-label="Principal móvil" className="border-t border-line bg-white md:hidden">
          <div className="container-y flex flex-col py-2">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `${linkClass({ isActive })} py-3`}>
                {n.label}
              </NavLink>
            ))}
            <button type="button" onClick={pilot} className="btn-primary my-2">
              Súmate al piloto de 90 días
            </button>
          </div>
        </nav>
      )}
    </header>
  )
}

function Footer() {
  return (
    <footer className="mt-auto bg-ink text-white/70">
      <div className="container-y flex flex-col gap-6 py-10 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-sm">
          <Logo light />
          <p className="mt-3 text-sm">Tu mejor vendedor ahora en software. Alertas diarias de recompra para mayoristas y distribuidores de Trujillo, Perú.</p>
        </div>
        <nav aria-label="Pie de página" className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className="hover:text-mint">
              {n.label}
            </Link>
          ))}
          <Link to="/app/importar" className="hover:text-mint">
            Importar CSV
          </Link>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <p className="container-y py-4 text-xs">
          Prototipo · Los clientes, pedidos y montos de la demo son simulados. Los datos que ingreses se guardan solo en este navegador.
        </p>
      </div>
    </footer>
  )
}

export function Layout() {
  const location = useLocation()
  useEffect(() => {
    const target = (location.state as { scrollTo?: string } | null)?.scrollTo
    if (target) {
      requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    } else window.scrollTo(0, 0)
  }, [location.pathname, location.state])

  return (
    <div className="flex min-h-dvh flex-col">
      <DemoBanner />
      <Header />
      <main id="contenido" className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
