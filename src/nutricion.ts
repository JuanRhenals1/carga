import { DIA, fechaLocal } from './calculos'
import type { Alimento, Perfil, PesoCorporal } from './tipos'

export interface Macros { kcal: number; p: number; c: number; g: number }

export const aporte = (a: Macros, gramos: number): Macros =>
  ({ kcal: a.kcal * gramos / 100, p: a.p * gramos / 100, c: a.c * gramos / 100, g: a.g * gramos / 100 })
export const sumar = (l: Macros[]): Macros =>
  l.reduce((t, x) => ({ kcal: t.kcal + x.kcal, p: t.p + x.p, c: t.c + x.c, g: t.g + x.g }), { kcal: 0, p: 0, c: 0, g: 0 })

/** Mifflin-St Jeor por un factor de actividad; +12 % para subir. Válido para adultos. */
export function meta(f: Perfil, peso: number): Macros {
  const reposo = 10 * peso + 6.25 * f.estatura - 5 * f.edad + (f.sexo === 'h' ? 5 : -161)
  const actividad = f.dias <= 1 ? 1.4 : f.dias <= 3 ? 1.55 : f.dias <= 5 ? 1.65 : 1.75
  const base = reposo * actividad * (f.objetivo === 'subir' ? 1.12 : 1) + f.ajuste
  const kcal = Math.round(base / 50) * 50
  const p = Math.round(peso * 2), g = Math.round(kcal * 0.27 / 9)
  return { kcal, p, g, c: Math.round((kcal - p * 4 - g * 9) / 4) }
}

/** Cambio semanal en % comparando el promedio de los últimos 7 días con el de dos semanas antes. */
export function ritmo(pesos: PesoCorporal[], ahora: number): number | null {
  const media = (desde: number, hasta: number) => {
    const a = fechaLocal(ahora - desde * DIA), b = fechaLocal(ahora - hasta * DIA)
    const l = pesos.filter(p => p.fecha >= a && p.fecha <= b)
    return l.length >= 2 ? l.reduce((t, p) => t + p.kg, 0) / l.length : null
  }
  const hoy = media(6, 0), antes = media(20, 14)
  return hoy && antes ? ((hoy - antes) / antes) * 100 / 2 : null
}

/** Propone un cambio de kcal si el peso no responde; espera dos semanas entre cambios. */
export function cambioSugerido(f: Perfil, pesos: PesoCorporal[], ahora: number): number {
  if (f.ajustadoEl > fechaLocal(ahora - 14 * DIA) || Math.abs(f.ajuste) >= 800) return 0
  const r = ritmo(pesos, ahora)
  if (r === null) return 0
  if (f.objetivo === 'subir') return r < 0.15 ? 200 : r > 0.75 ? -150 : 0
  return r < -0.25 ? 150 : r > 0.25 ? -150 : 0
}

/** Semanas para llegar subiendo entre 0,5 % y 0,25 % del peso por semana. */
export function plazo(peso: number, destino: number): [number, number] {
  const semanas = (r: number) => Math.ceil(Math.log(destino / peso) / Math.log(1 + r))
  return [semanas(0.005), semanas(0.0025)]
}

export const describir = (a: Alimento, gramos: number) => {
  const n = gramos / a.gramos
  return Math.abs(n * 2 - Math.round(n * 2)) < 0.02 && n >= 0.5 ? `${n.toLocaleString('es-CO')} × ${a.porcion}, ${Math.round(gramos)} g` : `${Math.round(gramos)} g`
}
