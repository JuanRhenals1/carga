import Dexie, { type EntityTable } from 'dexie'
import { RUTINAS_INICIALES } from './catalogo'
import type { Alimento, Ejercicio, Perfil, PesoCorporal, Plato, Registro, Rutina, Sesion } from './tipos'

export const db = new Dexie('carga') as Dexie & {
  rutinas: EntityTable<Rutina, 'id'>
  sesiones: EntityTable<Sesion, 'id'>
  propios: EntityTable<Ejercicio, 'id'>
  pesos: EntityTable<PesoCorporal, 'fecha'>
  comidas: EntityTable<Registro, 'id'>
  alimentos: EntityTable<Alimento, 'id'>
  platos: EntityTable<Plato, 'id'>
  perfil: EntityTable<Perfil, 'id'>
}
db.version(1).stores({ rutinas: 'id, orden', sesiones: 'id, inicio, fin', propios: 'id', pesos: 'fecha' })
db.version(2).stores({ comidas: 'id, fecha', alimentos: 'id', platos: 'id', perfil: 'id' })
db.on('populate', tx => { tx.table('rutinas').bulkAdd(RUTINAS_INICIALES) })

// crypto.randomUUID no existe al probar por http en la red local
export const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

const V1 = ['rutinas', 'sesiones', 'propios', 'pesos'] as const
const V2 = ['comidas', 'alimentos', 'platos', 'perfil'] as const
const TABLAS = [...V1, ...V2]
export interface Copia { rutinas: Rutina[]; sesiones: Sesion[]; propios: Ejercicio[]; pesos: PesoCorporal[]; comidas: Registro[]; alimentos: Alimento[]; platos: Plato[]; perfil: Perfil[] }

export async function exportar(): Promise<string> {
  const d = Object.fromEntries(await Promise.all(TABLAS.map(async t => [t, await db.table(t).toArray()])))
  return JSON.stringify({ app: 'carga', version: 2, ...d })
}

export function leerCopia(texto: string): Copia {
  let d
  try { d = JSON.parse(texto) } catch { throw new Error('El archivo no es una copia de Carga.') }
  if (d?.app !== 'carga') throw new Error('El archivo no es una copia de Carga.')
  if (d.version === 1) for (const t of V2) d[t] = [] // copias de antes de la sección Comida
  if (![1, 2].includes(d.version) || !TABLAS.every(t => Array.isArray(d[t]))) throw new Error('El archivo no es una copia de Carga.')
  return d
}

export async function restaurar(d: Copia) {
  await db.transaction('rw', TABLAS.map(t => db.table(t)), async () => {
    for (const t of TABLAS) { await db.table(t).clear(); await db.table(t).bulkAdd(d[t]) }
  })
}
