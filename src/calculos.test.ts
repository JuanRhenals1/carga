import { describe, expect, it } from 'vitest'
import { CATALOGO, RUTINAS_INICIALES } from './catalogo'
import * as c from './calculos'
import type { Serie, Sesion } from './tipos'

const ej = (id: string) => CATALOGO.find(e => e.id === id)!
const s = (peso: number | null, reps: number, hecha = true): Serie => ({ peso, reps, hecha })
const ses = (id: string, inicio: number, ejercicioId: string, series: Serie[]): Sesion =>
  ({ id, nombre: id, rutinaId: null, inicio, fin: inicio + 1, items: [{ ejercicioId, repsMin: 6, repsMax: 10, descanso: 90, series }] })
const HOY = new Date(2026, 11, 10, 12).getTime()
const pesos = [{ fecha: '2026-12-01', kg: 80 }, { fecha: '2026-10-01', kg: 70 }]

describe('cálculos', () => {
  it('estima el máximo', () => {
    expect(c.maximoEstimado(100, 1)).toBe(100)
    expect(c.maximoEstimado(90, 10)).toBeCloseTo(120)
    expect(c.maximoEstimado(50, 30)).toBe(c.maximoEstimado(50, 12))
  })
  it('usa el peso corporal de la fecha', () => {
    expect(c.pesoEn(pesos, HOY)).toBe(80)
    expect(c.pesoEn(pesos, new Date(2026, 10, 5).getTime())).toBe(70)
    expect(c.pesoEn(pesos, new Date(2026, 0, 1).getTime())).toBe(70)
    expect(c.pesoEn([], HOY)).toBeNull()
  })
  it('convierte la proporción en puntaje', () => {
    const u = [0.5, 1, 1.5, 2, 2.5]
    expect([0, 0.25, 0.5, 0.75, 2.5, 9].map(r => c.puntaje(r, u))).toEqual([0, 0.5, 1, 1.5, 5, 5])
  })
  it('asigna nivel, ignora series sin marcar y sesiones viejas', () => {
    const todas = [ses('a', HOY - c.DIA, 'press-banca', [s(60, 1), s(200, 1, false)]), ses('b', HOY - 100 * c.DIA, 'press-banca', [s(150, 1)])]
    const n = c.nivelesPorMusculo(todas, CATALOGO, pesos, HOY).pecho!
    expect(n.nivel).toBe(2)
    expect(n.siguiente).toBeCloseTo(96)
  })
  it('suma el peso corporal en dominadas, también sin lastre', () => {
    const n = c.nivelesPorMusculo([ses('a', HOY - 1, 'dominadas', [s(null, 6)])], CATALOGO, pesos, HOY).espalda!
    expect(n.maximo).toBeCloseTo(96)
  })
  it('detecta récords solo si había marca previa', () => {
    const a = ses('a', HOY - 2 * c.DIA, 'sentadilla', [s(100, 5)]), b = ses('b', HOY, 'sentadilla', [s(105, 5)])
    expect(c.records(a, [a, b], CATALOGO, pesos)).toHaveLength(0)
    expect(c.records(b, [a, b], CATALOGO, pesos)).toHaveLength(1)
  })
  it('sugiere subir solo al completar el tope en todas las series', () => {
    const item = ses('x', HOY, 'press-banca', [s(null, 0), s(null, 0)]).items[0]
    expect(c.pesoSugerido([s(60, 10), s(60, 10)], item, ej('press-banca'))).toBe(62.5)
    expect(c.pesoSugerido([s(60, 10), s(60, 9)], item, ej('press-banca'))).toBeNull()
    expect(c.pesoSugerido([s(60, 10)], item, ej('press-banca'))).toBeNull()
  })
  it('carga la barra', () => {
    expect(c.discosPorLado(102.5, 20)).toEqual({ discos: [25, 15, 1.25], falta: 0 })
    expect(c.discosPorLado(61, 20)).toEqual({ discos: [20], falta: 1 })
    expect(c.discosPorLado(15, 20)).toBeNull()
  })
  it('cuenta las dos mancuernas en el volumen', () => {
    expect(c.volumen(ses('a', 1, 'curl-manc', [s(10, 10)]), CATALOGO)).toBe(200)
  })
  it('lee decimales con coma', () => {
    expect(['62,5', '62.5', '', 'x', '1,2,3'].map(c.leerNumero)).toEqual([62.5, 62.5, null, null, null])
  })
  it('el catálogo es coherente', () => {
    const ids = new Set(CATALOGO.map(e => e.id))
    expect(ids.size).toBe(CATALOGO.length)
    for (const r of RUTINAS_INICIALES) for (const i of r.items) expect(ids.has(i.ejercicioId)).toBe(true)
    for (const e of CATALOGO) if (e.umbrales) expect([...e.umbrales].sort((a, b) => a - b)).toEqual(e.umbrales)
  })
})
