import { useRef, useState, type DragEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { daysBetween, formatNumber, formatSoles, lastOrderDate, ordersToCsv, parseOrdersCsv, type CsvParseResult } from '../engine'
import { seedDataset } from '../data/seedDataset'
import { useStore } from '../lib/store'
import { download } from '../lib/storage'
import { formatDateLong } from '../lib/today'

const COLUMNS = [
  { name: 'cliente', req: true, desc: 'Nombre del negocio cliente. Filas con el mismo nombre son el mismo cliente.' },
  { name: 'fecha', req: true, desc: 'AAAA-MM-DD o DD/MM/AAAA.' },
  { name: 'monto', req: true, desc: 'En soles. Acepta "1250", "1,250.50" o "S/ 1.250,50".' },
  { name: 'rubro', req: false, desc: 'abarrotes, ferretería, bebidas o útiles.' },
  { name: 'telefono', req: false, desc: 'Celular de 9 dígitos: el botón de WhatsApp le escribirá directo.' },
  { name: 'barrio, contacto', req: false, desc: 'Se muestran en la lista y en el mensaje.' },
]

function sampleCsv(today: string): string {
  // 15 clientes del seed (con fechas al día) para que la importación muestre un cambio visible.
  const { dataset } = seedDataset(today)
  const pick = dataset.clients.filter((_, i) => i % 3 !== 1).slice(0, 15)
  const ids = new Set(pick.map((c) => c.id))
  return ordersToCsv(pick, dataset.orders.filter((o) => ids.has(o.clientId)))
}

export default function ImportPage() {
  const { today, importDataset, dataset, resetToSeed } = useStore()
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [fileName, setFileName] = useState('')
  const [result, setResult] = useState<CsvParseResult | null>(null)
  const [cut, setCut] = useState<'hoy' | 'archivo'>('hoy')
  const [dragging, setDragging] = useState(false)
  const [readError, setReadError] = useState('')

  async function handleFile(file: File | undefined) {
    if (!file) return
    setReadError('')
    if (file.size > 10 * 1024 * 1024) {
      setReadError('El archivo pesa más de 10 MB. Exporta solo los últimos 12 meses.')
      return
    }
    const text = await file.text()
    const r = parseOrdersCsv(text)
    setFileName(file.name)
    setResult(r)
    const last = lastOrderDate(r.orders)
    setCut(last && daysBetween(last, today) > 30 ? 'archivo' : 'hoy')
  }

  function onDrop(e: DragEvent) {
    e.preventDefault()
    setDragging(false)
    void handleFile(e.dataTransfer.files[0])
  }

  const last = result ? lastOrderDate(result.orders) : null
  const first = result?.orders[0]?.date ?? null
  const total = result?.orders.reduce((s, o) => s + o.amount, 0) ?? 0
  const future = result && last && last > today

  function confirm() {
    if (!result || result.orders.length === 0) return
    const asOf = cut === 'archivo' && last ? last : undefined
    importDataset(
      {
        source: 'csv',
        label: `${fileName} · ${result.clients.length} clientes`,
        loadedAt: new Date().toISOString(),
        clients: result.clients,
        orders: result.orders,
      },
      asOf,
    )
    navigate('/app')
  }

  return (
    <div className="container-y grid gap-5 pt-6 lg:grid-cols-[1fr_1.2fr]">
      <section>
        <p className="eyebrow">Importar</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Sube tu historial de ventas</h1>
        <p className="mt-2 text-sm text-muted">
          Un CSV con una fila por pedido reemplaza los datos de ejemplo. El archivo se procesa en tu navegador: no se sube a ningún servidor.
        </p>
        <div className="card mt-5 overflow-hidden">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Columnas del CSV</caption>
            <tbody>
              {COLUMNS.map((c) => (
                <tr key={c.name} className="border-b border-line last:border-0">
                  <th scope="row" className="w-36 px-4 py-3 align-top">
                    <code className="font-mono text-xs font-bold text-blue">{c.name}</code>
                    <span className={`mt-1 block text-[11px] font-semibold ${c.req ? 'text-ink' : 'text-muted'}`}>{c.req ? 'Obligatoria' : 'Opcional'}</span>
                  </th>
                  <td className="px-4 py-3 text-muted">{c.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn-ghost" onClick={() => download('ejemplo-yunta.csv', sampleCsv(today))}>
            ⬇ Descargar CSV de ejemplo
          </button>
          {dataset.source === 'csv' && (
            <button type="button" className="btn-ghost" onClick={() => { resetToSeed(); navigate('/app') }}>
              Volver a los datos de ejemplo
            </button>
          )}
        </div>
        <p className="mt-2 text-xs text-muted">Separador coma o punto y coma (Excel en español). El ejemplo trae 15 de los clientes simulados.</p>
      </section>

      <section className="space-y-4">
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`card flex flex-col items-center justify-center border-2 border-dashed p-8 text-center transition ${dragging ? 'border-blue bg-lavender/20' : 'border-line'}`}
        >
          <p className="text-3xl" aria-hidden="true">📄</p>
          <p className="mt-2 font-bold">Arrastra tu CSV aquí</p>
          <p className="text-sm text-muted">o elígelo desde tu celular o computadora</p>
          <input ref={inputRef} id="csv" type="file" accept=".csv,text/csv,text/plain" className="sr-only" onChange={(e) => { void handleFile(e.target.files?.[0]); e.target.value = '' }} />
          <label htmlFor="csv" className="btn-primary mt-4 cursor-pointer">
            Elegir archivo
          </label>
          {readError && <p className="mt-3 text-sm font-medium text-[#c0002a]">{readError}</p>}
        </div>

        {result && (
          <div className="card p-5" aria-live="polite">
            <h2 className="font-bold">
              Vista previa · <span className="font-normal text-muted">{fileName}</span>
            </h2>
            {result.orders.length === 0 ? (
              <p className="mt-3 rounded-xl bg-[#fff0f3] p-3 text-sm text-[#8a001e]">No se encontraron pedidos válidos. Revisa que el archivo tenga las columnas cliente, fecha y monto.</p>
            ) : (
              <>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                  <div><dt className="text-xs text-muted">Clientes</dt><dd className="text-xl font-extrabold">{formatNumber(result.clients.length)}</dd></div>
                  <div><dt className="text-xs text-muted">Pedidos válidos</dt><dd className="text-xl font-extrabold">{formatNumber(result.orders.length)}</dd></div>
                  <div><dt className="text-xs text-muted">Monto total</dt><dd className="text-xl font-extrabold">{formatSoles(total)}</dd></div>
                  <div><dt className="text-xs text-muted">Filas con error</dt><dd className={`text-xl font-extrabold ${result.errors.length ? 'text-[#c0002a]' : ''}`}>{result.errors.length}</dd></div>
                </dl>
                {first && last && <p className="mt-3 text-xs text-muted">Pedidos del {formatDateLong(first)} al {formatDateLong(last)}.</p>}

                <fieldset className="mt-4">
                  <legend className="text-sm font-bold">Fecha de corte para calcular las alertas</legend>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {([
                      ['hoy', `Hoy (${formatDateLong(today)})`, 'Para datos al día.'],
                      ['archivo', `Último pedido (${last ? formatDateLong(last) : '—'})`, 'Para un histórico antiguo o de prueba.'],
                    ] as const).map(([v, label, hint]) => (
                      <label key={v} className={`flex cursor-pointer gap-3 rounded-xl border p-3 text-sm ${cut === v ? 'border-blue bg-lavender/15' : 'border-line'}`}>
                        <input type="radio" name="cut" value={v} checked={cut === v} onChange={() => setCut(v)} className="mt-1 accent-blue" />
                        <span>
                          <span className="block font-semibold">{label}</span>
                          <span className="text-xs text-muted">{hint}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                  {future && <p className="mt-2 text-xs text-muted">Hay pedidos con fecha futura: se ignoran hasta su fecha.</p>}
                </fieldset>
              </>
            )}

            {result.errors.length > 0 && (
              <details className="mt-4 text-sm" open={result.orders.length === 0}>
                <summary className="cursor-pointer font-semibold">Ver {result.errors.length} observaciones</summary>
                <ul className="mt-2 max-h-48 space-y-1 overflow-auto text-xs text-muted">
                  {result.errors.slice(0, 50).map((e, i) => (
                    <li key={i}>Línea {e.line}: {e.message}</li>
                  ))}
                  {result.errors.length > 50 && <li>… y {result.errors.length - 50} más</li>}
                </ul>
              </details>
            )}

            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" className="btn-primary" disabled={result.orders.length === 0} onClick={confirm}>
                Reemplazar datos y recalcular alertas
              </button>
              <button type="button" className="btn-ghost" onClick={() => { setResult(null); inputRef.current?.focus() }}>
                Cancelar
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
