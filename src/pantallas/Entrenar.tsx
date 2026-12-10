import type { Todo, Vista } from '../App'
import { useState } from 'react'
import { Cuerpo } from '../Cuerpo'
import { MUSCULOS } from '../catalogo'
import { Hoja } from '../piezas'
import { db, nuevoId } from '../db'
import type { ItemSesion, Rutina, Sesion } from '../tipos'

const hace = (t: number) => {
  const a = new Date(t), b = new Date()
  const d = Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()).getTime() - new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime()) / 86_400_000)
  return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`
}

export default function Entrenar({ todo, ir }: { todo: Todo; ir: (v: Vista) => void }) {
  const { sesiones, rutinas, ejercicios } = todo
  const [opciones, setOpciones] = useState<Rutina | null>(null)
  const activa = sesiones.find(s => !s.fin)
  const nombre = (id: string) => ejercicios.find(e => e.id === id)?.nombre ?? 'Ejercicio borrado'
  const ultima = (r: Rutina) => sesiones.find(s => s.fin && s.rutinaId === r.id)
  // Toca la rutina que lleva más tiempo sin hacerse
  const sigue = rutinas.length ? rutinas.reduce((m, r) => (ultima(r)?.inicio ?? 0) < (ultima(m)?.inicio ?? 0) ? r : m) : null

  const empezar = async (r: Rutina | null) => {
    if (activa) return ir({ en: 'sesion', id: activa.id })
    const items: ItemSesion[] = (r?.items ?? []).map(i => ({ ...i, series: Array.from({ length: i.series }, () => ({ peso: null, reps: null, hecha: false })) }))
    const s: Sesion = { id: nuevoId(), nombre: r?.nombre ?? 'Sesión libre', rutinaId: r?.id ?? null, inicio: Date.now(), fin: 0, items }
    await db.sesiones.add(s); ir({ en: 'sesion', id: s.id })
  }
  const nueva = async () => {
    const r: Rutina = { id: nuevoId(), nombre: 'Rutina nueva', orden: Math.max(0, ...rutinas.map(x => x.orden)) + 1, items: [] }
    await db.rutinas.add(r); ir({ en: 'rutina', id: r.id })
  }

  const destacada = activa ? null : sigue
  const hoy = new Set(destacada?.items.map(i => ejercicios.find(e => e.id === i.ejercicioId)?.musculo))
  return (
    <>
      <h1>Entrenar</h1>
      {activa && (
        <section className="destacada">
          <h2>{activa.nombre} en curso</h2>
          <p>{activa.items.flatMap(i => i.series).filter(s => s.hecha).length} de {activa.items.flatMap(i => i.series).length} series hechas</p>
          <button className="principal" onClick={() => ir({ en: 'sesion', id: activa.id })}>Continuar sesión</button>
        </section>
      )}
      {destacada && (
        <section className="destacada">
          <h2>Hoy toca {destacada.nombre.toLowerCase()}</h2>
          <Cuerpo color={m => hoy.has(m) ? 'var(--tinta)' : '#4b5866'} etiqueta={`Músculos de hoy: ${[...hoy].flatMap(m => m ? MUSCULOS[m] : []).join(', ')}`} />
          <ul>{destacada.items.map((i, k) => <li key={k}><span>{nombre(i.ejercicioId)}</span><b>{i.series} × {i.repsMin}–{i.repsMax}</b></li>)}</ul>
          <button className="principal" onClick={() => empezar(destacada)}>Empezar sesión</button>
        </section>
      )}
      <h2>Rutinas</h2>
      <ul className="lista">
        {rutinas.map(r => <li key={r.id}><button onClick={() => setOpciones(r)}>
          <b>{r.nombre}</b><span>{ultima(r) ? hace(ultima(r)!.inicio) : 'sin hacer'}</span></button></li>)}
      </ul>
      <div className="dos">
        <button className="secundario" onClick={nueva}>Nueva rutina</button>
        {!activa && <button className="secundario" onClick={() => empezar(null)}>Sesión libre</button>}
      </div>
      {opciones && (
        <Hoja titulo={opciones.nombre} cerrar={() => setOpciones(null)}>
          <p>{opciones.items.map(i => nombre(i.ejercicioId)).join(', ') || 'Todavía no tiene ejercicios.'}</p>
          {activa ? <p className="nota">Termina la sesión en curso para empezar otra.</p>
            : <button className="principal" onClick={() => empezar(opciones)}>Empezar sesión</button>}
          <button className="secundario" onClick={() => ir({ en: 'rutina', id: opciones.id })}>Editar rutina</button>
        </Hoja>
      )}
    </>
  )
}
