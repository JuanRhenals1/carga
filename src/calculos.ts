import type { Ejercicio, ItemSesion, Musculo, PesoCorporal, Serie, Sesion } from './tipos'

export const DIA = 86_400_000
/** El nivel refleja tu fuerza reciente, no la de hace un año. */
export const VENTANA_NIVEL = 90 * DIA

export const NIVELES = [
  { nombre: 'Barra vacía', color: '#93a1af' },
  { nombre: 'Disco blanco', color: '#f7f7f5' },
  { nombre: 'Disco verde', color: '#25a35a' },
  { nombre: 'Disco amarillo', color: '#f2b705' },
  { nombre: 'Disco azul', color: '#4a8cf5' },
  { nombre: 'Disco rojo', color: '#e5453f' },
]

/** Máximo estimado a una repetición (Epley). Se limita a 12 reps: por encima exagera. */
export function maximoEstimado(carga: number, reps: number): number {
  if (carga <= 0 || reps < 1) return 0
  return reps === 1 ? carga : carga * (1 + Math.min(reps, 12) / 30)
}

export function fechaLocal(t: number): string {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Último peso registrado hasta esa fecha; si no hay, el primero posterior. */
export function pesoEn(pesos: PesoCorporal[], t: number): number | null {
  if (!pesos.length) return null
  const f = fechaLocal(t)
  const orden = [...pesos].sort((a, b) => a.fecha.localeCompare(b.fecha))
  return (orden.findLast(p => p.fecha <= f) ?? orden[0]).kg
}

export const serieValida = (s: Serie) => s.hecha && s.reps !== null && s.reps > 0

function maximoDeSerie(ej: Ejercicio, s: Serie, pc: number | null): number {
  if (!serieValida(s)) return 0
  const carga = ej.equipo === 'corporal' ? (pc ?? 0) + (s.peso ?? 0) : s.peso ?? 0
  return maximoEstimado(carga, s.reps!)
}

export function mejorDeItems(items: ItemSesion[], ej: Ejercicio, pc: number | null): number {
  return Math.max(0, ...items.filter(i => i.ejercicioId === ej.id).flatMap(i => i.series.map(s => maximoDeSerie(ej, s, pc))))
}

/** 0 a 5: la parte entera es el nivel y la decimal, el avance hacia el siguiente. */
export function puntaje(ratio: number, u: number[]): number {
  if (ratio <= 0) return 0
  if (ratio < u[0]) return ratio / u[0]
  for (let i = 0; i < u.length - 1; i++) if (ratio < u[i + 1]) return i + 1 + (ratio - u[i]) / (u[i + 1] - u[i])
  return u.length
}

export interface NivelMusculo { puntaje: number; nivel: number; ejercicio: Ejercicio; maximo: number; siguiente: number | null }

export function nivelesPorMusculo(
  sesiones: Sesion[], ejercicios: Ejercicio[], pesos: PesoCorporal[], ahora: number,
): Partial<Record<Musculo, NivelMusculo>> {
  const r: Partial<Record<Musculo, NivelMusculo>> = {}
  const pcHoy = pesoEn(pesos, ahora)
  for (const s of sesiones) {
    if (!s.fin || s.inicio < ahora - VENTANA_NIVEL) continue
    const pc = pesoEn(pesos, s.inicio)
    if (!pc || !pcHoy) continue
    for (const ej of ejercicios) {
      if (!ej.umbrales) continue
      const maximo = mejorDeItems(s.items, ej, pc)
      if (!maximo) continue
      const p = puntaje(maximo / pc, ej.umbrales)
      if (p <= (r[ej.musculo]?.puntaje ?? 0)) continue
      const nivel = Math.floor(p)
      r[ej.musculo] = { puntaje: p, nivel, ejercicio: ej, maximo, siguiente: nivel < 5 ? ej.umbrales[nivel] * pcHoy : null }
    }
  }
  return r
}

export interface Record_ { ejercicio: Ejercicio; antes: number; ahora: number }

/** Solo cuenta como récord si ya había una marca anterior que superar. */
export function records(s: Sesion, todas: Sesion[], ejercicios: Ejercicio[], pesos: PesoCorporal[]): Record_[] {
  const previas = todas.filter(x => x.fin && x.id !== s.id && x.inicio < s.inicio)
  const pc = pesoEn(pesos, s.inicio)
  return ejercicios.flatMap(ejercicio => {
    const ahora = mejorDeItems(s.items, ejercicio, pc)
    if (!ahora) return []
    const antes = Math.max(0, ...previas.map(x => mejorDeItems(x.items, ejercicio, pesoEn(pesos, x.inicio))))
    return antes && ahora > antes + 0.01 ? [{ ejercicio, antes, ahora }] : []
  })
}

/** Kilos movidos. En mancuernas se cuentan las dos; el peso corporal no se suma. */
export function volumen(s: Sesion, ejercicios: Ejercicio[]): number {
  const eq = new Map(ejercicios.map(e => [e.id, e.equipo]))
  return s.items.reduce((t, i) => t + i.series.filter(serieValida)
    .reduce((a, x) => a + (x.peso ?? 0) * x.reps! * (eq.get(i.ejercicioId) === 'mancuernas' ? 2 : 1), 0), 0)
}

export function ultimaVez(ejercicioId: string, sesiones: Sesion[], antesDe: number): Serie[] | null {
  const orden = sesiones.filter(s => s.fin && s.inicio < antesDe).sort((a, b) => b.inicio - a.inicio)
  for (const s of orden) {
    const series = s.items.filter(i => i.ejercicioId === ejercicioId).flatMap(i => i.series).filter(serieValida)
    if (series.length) return series
  }
  return null
}

/** Doble progresión: si todas las series llegaron al tope de repeticiones, sube el peso. */
export function pesoSugerido(previas: Serie[] | null, item: ItemSesion, ej: Ejercicio): number | null {
  if (!previas || previas.length < item.series.length) return null
  if (!previas.every(s => s.reps! >= item.repsMax)) return null
  return Math.max(...previas.map(s => s.peso ?? 0)) + (ej.equipo === 'mancuernas' ? 2 : 2.5)
}

export const DISCOS = [25, 20, 15, 10, 5, 2.5, 1.25]

/** Discos por lado. `falta` es lo que no se puede completar con los discos disponibles. */
export function discosPorLado(total: number, barra: number): { discos: number[]; falta: number } | null {
  if (total < barra) return null
  let lado = (total - barra) / 2
  const discos: number[] = []
  for (const d of DISCOS) while (lado >= d - 1e-6) { discos.push(d); lado -= d }
  return { discos, falta: Math.round(lado * 2 * 100) / 100 }
}

export const kg = (n: number) => n.toLocaleString('es-CO', { maximumFractionDigits: n < 100 ? 2 : 1 })
export const kg1 = (n: number) => n.toLocaleString('es-CO', { maximumFractionDigits: 1 })

/** Acepta coma o punto decimal. Devuelve null si no es un número válido. */
export function leerNumero(t: string): number | null {
  const s = t.trim().replace(',', '.')
  return /^\d+(\.\d*)?$|^\.\d+$/.test(s) ? Number(s) : null
}
