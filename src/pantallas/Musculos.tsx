import { useState } from 'react'
import type { Todo } from '../App'
import { NIVELES, kg1, nivelesPorMusculo } from '../calculos'
import { MUSCULOS } from '../catalogo'
import { Cuerpo } from '../Cuerpo'
import { Hoja } from '../piezas'
import type { Musculo } from '../tipos'

export default function Musculos({ todo }: { todo: Todo }) {
  const [sel, setSel] = useState<Musculo | null>(null)
  const n = nivelesPorMusculo(todo.sesiones, todo.ejercicios, todo.pesos, Date.now())
  const color = (m: Musculo) => n[m] ? NIVELES[n[m].nivel].color : '#5f6e7e'
  const orden = (Object.keys(MUSCULOS) as Musculo[]).sort((a, b) => (n[b]?.puntaje ?? -1) - (n[a]?.puntaje ?? -1))
  const d = sel && n[sel]
  return (
    <>
      <h1>Músculos</h1>
      <div className="mapa">
        <Cuerpo color={color} tocar={setSel} etiqueta="Nivel de cada músculo, de frente y de espalda. El detalle está en la lista." />
      </div>
      {!todo.pesos.length && <p className="aviso">Anota tu peso corporal en Progreso. El nivel compara lo que levantas con lo que pesas.</p>}
      <ul className="lista niveles">
        {orden.map(m => <li key={m}><button onClick={() => setSel(m)}>
          <b>{MUSCULOS[m]}</b><span>{n[m] ? NIVELES[n[m].nivel].nombre : 'Sin datos'}</span>
          <i aria-hidden="true">{[0, 1, 2, 3, 4].map(k => <u key={k}><s style={{ width: `${Math.max(0, Math.min(1, (n[m]?.puntaje ?? 0) - k)) * 100}%`, background: color(m) }} /></u>)}</i>
        </button></li>)}
      </ul>
      {sel && <Hoja titulo={MUSCULOS[sel]} cerrar={() => setSel(null)}>
        {d ? <>
          <p><b>{NIVELES[d.nivel].nombre}</b>, por tu {d.ejercicio.nombre.toLowerCase()}: máximo estimado de {kg1(d.maximo)} kg{d.ejercicio.equipo === 'corporal' && ', contando tu peso'}.</p>
          {d.siguiente ? <p>Para llegar a {NIVELES[d.nivel + 1].nombre.toLowerCase()} necesitas cerca de {kg1(d.siguiente)} kg.</p> : <p>Es el nivel más alto.</p>}
        </> : <p>Para ver tu nivel, registra alguno de estos: {todo.ejercicios.filter(e => e.musculo === sel && e.umbrales).map(e => e.nombre.toLowerCase()).join(', ')}.</p>}
        <p className="nota">Cuenta tu mejor marca de los últimos 90 días. Los niveles son una referencia aproximada.</p>
      </Hoja>}
    </>
  )
}
