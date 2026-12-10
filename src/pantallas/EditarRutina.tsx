import { useState } from 'react'
import type { Todo, Vista } from '../App'
import { db } from '../db'
import { Confirmar, ElegirEjercicio, Numero } from '../piezas'
import type { ItemRutina, Rutina } from '../tipos'

export default function EditarRutina({ inicial, todo, ir }: { inicial: Rutina; todo: Todo; ir: (v: Vista) => void }) {
  const [r, setR] = useState(inicial)
  const [agregar, setAgregar] = useState(false)
  const [borrar, setBorrar] = useState(false)
  const cambiar = (d: Partial<Rutina>) => { const n = { ...r, ...d }; setR(n); void db.rutinas.put({ ...n, nombre: n.nombre.trim() || 'Rutina sin nombre' }) }
  // Un campo vacío o en cero no se guarda: queda el último valor válido
  const item = (i: number, d: Partial<ItemRutina>) => cambiar({ items: r.items.map((x, k) => k === i ? { ...x, ...d } : x) })
  const mover = (i: number) => { const a = [...r.items]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; cambiar({ items: a }) }
  return (
    <main>
      <header className="cabeza"><button className="suave" onClick={() => ir({ en: 'inicio' })}>Volver</button><h1>Editar rutina</h1></header>
      <label className="campo">Nombre<input className="texto" value={r.nombre} maxLength={40} onChange={e => cambiar({ nombre: e.target.value })} /></label>
      {r.items.map((x, i) => {
        const nombre = todo.ejercicios.find(e => e.id === x.ejercicioId)?.nombre ?? 'Ejercicio borrado'
        return (
          <section className="ejercicio" key={x.ejercicioId + i} aria-label={nombre}>
            <h2>{nombre}</h2>
            <div className="cuatro">
              <label>Series<Numero entero etiqueta={`Series de ${nombre}`} valor={x.series} cambiar={n => n && item(i, { series: Math.min(n, 20) })} /></label>
              <label>Reps mín.<Numero entero etiqueta={`Repeticiones mínimas de ${nombre}`} valor={x.repsMin} cambiar={n => n && item(i, { repsMin: n })} /></label>
              <label>Reps máx.<Numero entero etiqueta={`Repeticiones máximas de ${nombre}`} valor={x.repsMax} cambiar={n => n && item(i, { repsMax: n })} /></label>
              <label>Descanso, s<Numero entero etiqueta={`Descanso en segundos de ${nombre}`} valor={x.descanso} cambiar={n => n && item(i, { descanso: n })} /></label>
            </div>
            {x.repsMax < x.repsMin && <p className="error">El máximo de repeticiones es menor que el mínimo.</p>}
            <div className="acciones">
              {i > 0 && <button className="suave" onClick={() => mover(i)}>Subir</button>}
              <button className="suave" onClick={() => cambiar({ items: r.items.filter((_, k) => k !== i) })}>Quitar</button>
            </div>
          </section>
        )
      })}
      {!r.items.length && <p className="vacio">Agrega los ejercicios en el orden en que los haces.</p>}
      <button className="secundario" onClick={() => setAgregar(true)}>Agregar ejercicio</button>
      <button className="suave rojo" onClick={() => setBorrar(true)}>Borrar rutina</button>
      {agregar && <ElegirEjercicio ejercicios={todo.ejercicios} cerrar={() => setAgregar(false)} elegir={e => {
        setAgregar(false); cambiar({ items: [...r.items, { ejercicioId: e.id, series: 3, repsMin: 8, repsMax: 12, descanso: 90 }] })
      }} />}
      {borrar && <Confirmar titulo="¿Borrar rutina?" texto="Las sesiones que ya hiciste con ella se conservan." accion="Borrar rutina" cerrar={() => setBorrar(false)}
        si={async () => { ir({ en: 'inicio' }); await db.rutinas.delete(r.id) }} />}
    </main>
  )
}
