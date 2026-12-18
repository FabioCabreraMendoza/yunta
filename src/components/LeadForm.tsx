import { useState, type FormEvent } from 'react'
import { load, save, download } from '../lib/storage'
import { normalizePeruPhone } from '../engine'

export interface Lead {
  nombre: string
  negocio: string
  rubro: string
  whatsapp: string
  createdAt: string
}

const RUBROS = ['Abarrotes', 'Ferretería', 'Bebidas', 'Útiles', 'Otro']

export function LeadForm() {
  const [form, setForm] = useState({ nombre: '', negocio: '', rubro: '', whatsapp: '' })
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({})
  const [leads, setLeads] = useState<Lead[]>(() => load<Lead[]>('leads', []))
  const [sent, setSent] = useState<Lead | null>(null)

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }))

  function submit(e: FormEvent) {
    e.preventDefault()
    const errs: typeof errors = {}
    if (form.nombre.trim().length < 2) errs.nombre = 'Escribe tu nombre.'
    if (form.negocio.trim().length < 2) errs.negocio = 'Escribe el nombre de tu negocio.'
    if (!form.rubro) errs.rubro = 'Elige un rubro.'
    const phone = normalizePeruPhone(form.whatsapp)
    if (!phone) errs.whatsapp = 'Ingresa un celular de 9 dígitos que empiece en 9.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    const lead: Lead = { nombre: form.nombre.trim(), negocio: form.negocio.trim(), rubro: form.rubro, whatsapp: phone!, createdAt: new Date().toISOString() }
    const next = [...leads, lead]
    save('leads', next)
    setLeads(next)
    setSent(lead)
    setForm({ nombre: '', negocio: '', rubro: '', whatsapp: '' })
  }

  function exportLeads() {
    const rows = ['nombre,negocio,rubro,whatsapp,fecha', ...leads.map((l) => [l.nombre, l.negocio, l.rubro, l.whatsapp, l.createdAt].map((v) => `"${v.replace(/"/g, '""')}"`).join(','))]
    download('interesados-yunta.csv', rows.join('\n') + '\n')
  }

  if (sent) {
    return (
      <div className="card p-6 sm:p-8" role="status">
        <p className="text-4xl" aria-hidden="true">🤝</p>
        <h3 className="mt-3 text-xl font-bold">¡Gracias, {sent.nombre.split(' ')[0]}!</h3>
        <p className="mt-2 text-muted">
          Registramos a <strong className="text-ink">{sent.negocio}</strong> para el piloto de 90 días. Te escribiremos al WhatsApp +{sent.whatsapp}.
        </p>
        <p className="mt-4 rounded-xl bg-mist p-3 text-xs text-muted">
          Prototipo: tu registro se guardó solo en este navegador (localStorage). No se envió a ningún servidor.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" className="btn-ghost" onClick={() => setSent(null)}>
            Registrar otro negocio
          </button>
          <button type="button" className="btn-ghost" onClick={exportLeads}>
            Descargar interesados ({leads.length})
          </button>
        </div>
      </div>
    )
  }

  const fieldError = (k: keyof typeof form) =>
    errors[k] ? (
      <p id={`${k}-error`} className="mt-1 text-sm font-medium text-[#c0002a]">
        {errors[k]}
      </p>
    ) : null

  return (
    <form onSubmit={submit} noValidate className="card grid gap-4 p-6 sm:grid-cols-2 sm:p-8">
      <div>
        <label htmlFor="nombre" className="label">Nombre</label>
        <input id="nombre" className="field" autoComplete="name" value={form.nombre} onChange={set('nombre')} aria-invalid={!!errors.nombre} aria-describedby={errors.nombre ? 'nombre-error' : undefined} />
        {fieldError('nombre')}
      </div>
      <div>
        <label htmlFor="negocio" className="label">Negocio</label>
        <input id="negocio" className="field" autoComplete="organization" placeholder="Ej. Distribuidora El Norte" value={form.negocio} onChange={set('negocio')} aria-invalid={!!errors.negocio} aria-describedby={errors.negocio ? 'negocio-error' : undefined} />
        {fieldError('negocio')}
      </div>
      <div>
        <label htmlFor="rubro" className="label">Rubro</label>
        <select id="rubro" className="field" value={form.rubro} onChange={set('rubro')} aria-invalid={!!errors.rubro} aria-describedby={errors.rubro ? 'rubro-error' : undefined}>
          <option value="">Elige tu rubro</option>
          {RUBROS.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        {fieldError('rubro')}
      </div>
      <div>
        <label htmlFor="whatsapp" className="label">WhatsApp</label>
        <div className="flex">
          <span className="inline-flex items-center rounded-l-xl border border-r-0 border-line bg-mist px-3 text-sm font-semibold text-muted">+51</span>
          <input id="whatsapp" className="field rounded-l-none" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="987 654 321" value={form.whatsapp} onChange={set('whatsapp')} aria-invalid={!!errors.whatsapp} aria-describedby={errors.whatsapp ? 'whatsapp-error' : undefined} />
        </div>
        {fieldError('whatsapp')}
      </div>
      <div className="sm:col-span-2">
        <button type="submit" className="btn-primary w-full sm:w-auto">
          Súmate al piloto de 90 días
        </button>
        <p className="mt-3 text-xs text-muted">Se guarda solo en este navegador. {leads.length > 0 && `${leads.length} interesado(s) registrados aquí.`}</p>
      </div>
    </form>
  )
}
