# Yunta

**Tu mejor vendedor ahora en software.** Prototipo de un SaaS B2B para mayoristas y distribuidores de Trujillo, Perú: un motor de alertas que dice cada día *a quién escribirle hoy* y prepara el aviso por WhatsApp.

> ⚠️ Datos simulados con fines de demostración. Los clientes, pedidos y montos son ficticios.

**URL publicada:** https://fabiocabreramendoza.github.io/yunta/

| Ruta | Pantalla |
|---|---|
| `#/` | Landing: problema, comparativa 3X Better, planes, mercado y formulario del piloto |
| `#/app` | Demo: "A quién escribirle hoy", KPIs y corrida diaria en lote |
| `#/app/cliente/:id` | Historial, gráfico del ciclo de recompra y próxima compra estimada |
| `#/app/importar` | Importar un CSV (cliente, fecha, monto) y descargar uno de ejemplo |
| `#/roi` | Calculadora de ROI frente al plan Pro |
| `#/planes` | Comparativa Starter / Pro / IA Avanzado |

## Stack

Vite + React + TypeScript + Tailwind CSS v4, `HashRouter` (GitHub Pages no tiene backend) y Vitest. Todo corre en el navegador: los datos viven en `src/data/seed.json` y en `localStorage` (CSV importado, contactos, corridas y registros del formulario).

## Desarrollo

```bash
npm ci
npm run dev        # http://localhost:5173/yunta/
npm test           # pruebas del motor (Vitest)
npm run build      # tsc + build de producción en dist/
npm run seed       # regenera src/data/seed.json (determinista)
```

## Motor de alertas (`src/engine`)

Funciones puras, sin dependencias de React:

- `alerts.ts`: por cliente agrupa los pedidos por día, calcula el **intervalo medio** entre compras y su **desviación estándar**, y el **ratio = días desde la última compra / intervalo medio**.
  - ratio ≤ 0.8 → **En ciclo** · 0.8–1.5 → **Por enfriarse** · > 1.5 → **Enfriado**
  - **Prioridad = peso del estado (1, 2, 3) × monto promedio.**
  - Clientes con una sola compra usan como ciclo la mediana de la cartera.
  - Monto en riesgo = venta mensual esperada del cliente (ticket promedio × 30 / ciclo) si no está en ciclo.
- `batch.ts`: **corrida diaria batch-first**. Recalcula todas las alertas de la cartera en lotes, compara con la corrida anterior (cambios de estado) y devuelve un registro legible.
- `kpis.ts`: % contactados a tiempo (contactos de los últimos 30 días hechos antes de que el cliente se enfríe), retención a 90 días y clientes en riesgo.
- `csv.ts`: importa CSV con `,` o `;`, comillas, fechas `AAAA-MM-DD` o `DD/MM/AAAA` y montos tipo `S/ 1.250,50`.
- `roi.ts`: ROI = ventas × % recuperado × margen ÷ S/ 129. Con S/ 200,000 de ventas, 2% recuperado y 15% de margen → ≈ 4.6x; equilibrio ≈ 0.4% de las ventas.
- `whatsapp.ts`: mensaje según el estado y enlace `wa.me`. Los clientes simulados no tienen teléfono, así que WhatsApp pide elegir el contacto; un CSV con columna `telefono` abre el chat directo.

## Datos simulados

`src/data/generateSeed.ts` genera con un PRNG con semilla (mulberry32) 40 negocios ficticios de Trujillo (abarrotes, ferretería, bebidas, útiles) y 12 meses de pedidos. Al cargar, las fechas se desplazan para que la demo siempre esté "al día". Una prueba verifica que `seed.json` coincide con el generador.

## Despliegue en GitHub Pages

El workflow `.github/workflows/deploy.yml` corre pruebas y build en cada push y publica `dist/` en Pages cuando el push es a `main`.

1. En GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions** (una sola vez).
2. Haz merge de la rama a `main` (o ejecuta el workflow a mano desde **Actions → Build, test y deploy → Run workflow** sobre `main`).
3. El sitio queda en `https://<usuario>.github.io/yunta/`.

`vite.config.ts` usa `base: '/yunta/'`; el workflow lo ajusta al nombre del repositorio con `VITE_BASE`. Como las rutas van después de `#`, recargar cualquier pantalla no da 404, y además se publica `404.html` como respaldo.
