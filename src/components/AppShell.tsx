import { NavLink, Outlet } from 'react-router-dom'
import { useStore } from '../lib/store'

export function AppShell() {
  const { dataset, resetToSeed } = useStore()
  const tab = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap ${isActive ? 'bg-white text-blue shadow-sm' : 'text-muted hover:text-ink'}`
  return (
    <div className="bg-mist pb-16">
      <div className="border-b border-line bg-mist">
        <div className="container-y flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
          <nav aria-label="Demo" className="flex gap-1 rounded-xl bg-line/60 p-1 self-start">
            <NavLink to="/app" end className={tab}>
              Hoy
            </NavLink>
            <NavLink to="/app/importar" className={tab}>
              Importar CSV
            </NavLink>
          </nav>
          <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className={`inline-block h-2 w-2 rounded-full ${dataset.source === 'seed' ? 'bg-lavender' : 'bg-mint'}`} aria-hidden="true" />
            <span>
              Datos: <strong className="text-ink">{dataset.label}</strong>
            </span>
            {dataset.source === 'csv' && (
              <button type="button" onClick={resetToSeed} className="font-semibold text-blue hover:underline">
                Volver a los datos de ejemplo
              </button>
            )}
          </p>
        </div>
      </div>
      <Outlet />
    </div>
  )
}
