import { describe, expect, it } from 'vitest'
import { ALIMENTOS, MOMENTOS, PLATOS } from './alimentos'
import { DIA, fechaLocal } from './calculos'
import { leerCopia } from './db'
import { aporte, cambioSugerido, meta, plazo, ritmo, sumar } from './nutricion'
import type { Perfil } from './tipos'

const HOY = new Date(2026, 11, 30, 12).getTime()
const f: Perfil = { id: 'yo', sexo: 'h', edad: 30, estatura: 175, dias: 4, objetivo: 'subir', ajuste: 0, ajustadoEl: '2026-12-01' }
const serie = (v: (d: number) => number) => Array.from({ length: 21 }, (_, d) => ({ fecha: fechaLocal(HOY - d * DIA), kg: v(d) }))

describe('nutrición', () => {
  it('calcula la meta y los macros suman las calorías', () => {
    const m = meta(f, 70) // reposo 1648,75 × 1,65 × 1,12 = 3046,9
    expect(m.kcal).toBe(3050)
    expect(Math.abs(m.p * 4 + m.c * 4 + m.g * 9 - m.kcal)).toBeLessThan(5)
    expect(meta({ ...f, ajuste: 200 }, 70).kcal).toBe(3250)
  })
  it('los alimentos son coherentes con sus macros', () => {
    expect(new Set(ALIMENTOS.map(a => a.id)).size).toBe(ALIMENTOS.length)
    for (const a of ALIMENTOS) expect(Math.abs(4 * a.p + 4 * a.c + 9 * a.g - a.kcal), a.nombre).toBeLessThan(Math.max(9, a.kcal * 0.13))
  })
  it('el menú ronda las 2.850 kcal al día', () => {
    const platos = PLATOS.map(p => ({ momento: p.momento, ...sumar(p.items.map(i => aporte(ALIMENTOS.find(a => a.id === i.alimentoId)!, i.gramos))) }))
    const dia = Object.keys(MOMENTOS).reduce((t, m) => { const l = platos.filter(p => p.momento === m); return t + sumar(l).kcal / l.length }, 0)
    expect(dia).toBeGreaterThan(2700); expect(dia).toBeLessThan(3000)
  })
  it('mide el ritmo y sugiere cambios', () => {
    const quieto = serie(() => 70), bien = serie(d => 70 - d * 0.035), rapido = serie(d => 70 - d * 0.12)
    expect(ritmo(quieto, HOY)).toBe(0)
    expect(ritmo([], HOY)).toBeNull()
    expect(cambioSugerido(f, quieto, HOY)).toBe(200)
    expect(cambioSugerido(f, bien, HOY)).toBe(0)
    expect(cambioSugerido(f, rapido, HOY)).toBe(-150)
    expect(cambioSugerido({ ...f, ajustadoEl: '2026-12-25' }, quieto, HOY)).toBe(0)
  })
  it('estima el plazo', () => {
    const [a, b] = plazo(70, 77)
    expect(70 * 1.005 ** a).toBeGreaterThanOrEqual(77); expect(70 * 1.005 ** (a - 1)).toBeLessThan(77)
    expect(b).toBeGreaterThan(a)
  })
  it('lee copias de la versión anterior', () => {
    expect(leerCopia('{"app":"carga","version":1,"rutinas":[],"sesiones":[],"propios":[],"pesos":[]}').comidas).toEqual([])
    expect(() => leerCopia('{"app":"carga","version":3}')).toThrow()
  })
})
