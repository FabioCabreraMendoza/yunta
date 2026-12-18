import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="container-y py-24 text-center">
      <p className="eyebrow">Error 404</p>
      <h1 className="mt-2 text-3xl font-extrabold">Esta página no existe</h1>
      <p className="mt-2 text-muted">Puede que el enlace esté mal escrito.</p>
      <div className="mt-6 flex justify-center gap-2">
        <Link to="/" className="btn-primary">Ir al inicio</Link>
        <Link to="/app" className="btn-ghost">Ver la demo</Link>
      </div>
    </div>
  )
}
