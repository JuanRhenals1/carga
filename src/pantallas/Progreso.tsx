import { useState } from 'react'
import type { Todo, Vista } from '../App'
import { fechaLocal, kg1, mejorDeItems, pesoEn, volumen } from '../calculos'
import { db } from '../db'
import { Linea, Numero } from '../piezas'

export default function Progreso({ todo, ir }: { todo: Todo; ir: (v: Vista) => void }) {
  const { sesiones, ejercicios, pesos } = todo
  const hechas = sesiones.filter(s => s.fin)
  const usados = ejercicios.filter(e => hechas.some(s => s.items.some(i => i.ejercicioId === e.id)))
  const [elegido, setElegido] = useState('')
  const [peso, setPeso] = useState<number | null>(null)
  const [cuantas, setCuantas] = useState(10)
  const ej = usados.find(e => e.id === elegido) ?? usados[0]
  const puntos = ej ? [...hechas].reverse().map(s => ({ t: s.inicio, v: mejorDeItems(s.items, ej, pesoEn(pesos, s.inicio)) })).filter(p => p.v > 0) : []
  const valido = peso !== null && peso >= 25 && peso <= 350
  return (
    <>
      <h1>Progreso</h1>
      <h2>Fuerza</h2>
      {ej ? <>
        <select aria-label="Ejercicio" value={ej.id} onChange={e => setElegido(e.target.value)}>{usados.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}</select>
        <Linea key={ej.id} puntos={puntos} unidad="kg" titulo={`Máximo estimado de ${ej.nombre}`} />
        <p className="nota">Máximo estimado a una repetición.</p>
      </> : <p className="vacio">Termina tu primera sesión para ver cómo avanzan tus marcas.</p>}

      <h2>Peso corporal</h2>
      <form className="peso" onSubmit={e => { e.preventDefault(); if (valido) { void db.pesos.put({ fecha: fechaLocal(Date.now()), kg: peso }); setPeso(null) } }}>
        <Numero etiqueta="Peso de hoy en kilos" valor={peso} cambiar={setPeso} pista={pesos.length ? kg1(pesos.at(-1)!.kg) : 'kg'} />
        <button className="secundario" disabled={!valido}>Guardar peso de hoy</button>
      </form>
      {pesos.length > 0 && <Linea puntos={pesos.map(p => ({ t: new Date(p.fecha + 'T12:00').getTime(), v: p.kg }))} unidad="kg" titulo="Peso corporal" />}

      {hechas.length > 0 && <><h2>Sesiones</h2>
        <ul className="lista">{hechas.slice(0, cuantas).map(s => <li key={s.id}><button onClick={() => ir({ en: 'sesion', id: s.id })}>
          <b>{s.nombre}</b><span>{new Date(s.inicio).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}, {Math.round(volumen(s, ejercicios)).toLocaleString('es-CO')} kg</span></button></li>)}</ul>
        {hechas.length > cuantas && <button className="secundario" onClick={() => setCuantas(cuantas + 20)}>Ver más sesiones</button>}</>}
    </>
  )
}
