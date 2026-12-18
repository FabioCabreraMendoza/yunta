// Regenera src/data/seed.json de forma determinista: `npm run seed`.
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { generateSeed } from '../src/data/generateSeed.ts'

const seed = generateSeed()
const out = fileURLToPath(new URL('../src/data/seed.json', import.meta.url))
writeFileSync(out, JSON.stringify(seed, null, 1) + '\n')
console.log(`seed.json: ${seed.clients.length} clientes, ${seed.orders.length} pedidos, ${seed.contacts.length} contactos (corte ${seed.asOf})`)
