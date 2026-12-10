import Dexie, { type EntityTable } from 'dexie'
import { RUTINAS_INICIALES } from './catalogo'
import type { Ejercicio, PesoCorporal, Rutina, Sesion } from './tipos'

export const db = new Dexie('carga') as Dexie & {
  rutinas: EntityTable<Rutina, 'id'>
  sesiones: EntityTable<Sesion, 'id'>
  propios: EntityTable<Ejercicio, 'id'>
  pesos: EntityTable<PesoCorporal, 'fecha'>
}
db.version(1).stores({ rutinas: 'id, orden', sesiones: 'id, inicio, fin', propios: 'id', pesos: 'fecha' })
db.on('populate', tx => { tx.table('rutinas').bulkAdd(RUTINAS_INICIALES) })

// crypto.randomUUID no existe al probar por http en la red local
export const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

export async function exportar(): Promise<string> {
  const [rutinas, sesiones, propios, pesos] = await Promise.all([db.rutinas.toArray(), db.sesiones.toArray(), db.propios.toArray(), db.pesos.toArray()])
  return JSON.stringify({ app: 'carga', version: 1, rutinas, sesiones, propios, pesos })
}

export function leerCopia(texto: string) {
  let d
  try { d = JSON.parse(texto) } catch { throw new Error('El archivo no es una copia de Carga.') }
  if (d?.app !== 'carga' || d.version !== 1 || !['rutinas', 'sesiones', 'propios', 'pesos'].every(k => Array.isArray(d[k])))
    throw new Error('El archivo no es una copia de Carga.')
  return d as { rutinas: Rutina[]; sesiones: Sesion[]; propios: Ejercicio[]; pesos: PesoCorporal[] }
}

export async function restaurar(d: ReturnType<typeof leerCopia>) {
  await db.transaction('rw', db.rutinas, db.sesiones, db.propios, db.pesos, async () => {
    await Promise.all([db.rutinas.clear(), db.sesiones.clear(), db.propios.clear(), db.pesos.clear()])
    await db.rutinas.bulkAdd(d.rutinas); await db.sesiones.bulkAdd(d.sesiones)
    await db.propios.bulkAdd(d.propios); await db.pesos.bulkAdd(d.pesos)
  })
}
