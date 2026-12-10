import type { Todo, Vista } from '../App'
import { kg1, records, volumen } from '../calculos'
import type { Sesion } from '../tipos'

export default function Resumen({ sesion: s, todo, ir }: { sesion: Sesion; todo: Todo; ir: (v: Vista) => void }) {
  const r = records(s, todo.sesiones, todo.ejercicios, todo.pesos)
  return (
    <main className="resumen">
      <h1>{s.nombre}, terminada</h1>
      <dl>
        <div><dt>Duración</dt><dd>{Math.max(1, Math.round((s.fin - s.inicio) / 60_000))} min</dd></div>
        <div><dt>Series</dt><dd>{s.items.flatMap(i => i.series).length}</dd></div>
        <div><dt>Kilos movidos</dt><dd>{Math.round(volumen(s, todo.ejercicios)).toLocaleString('es-CO')}</dd></div>
      </dl>
      {r.length > 0 && <><h2>{r.length === 1 ? 'Nuevo récord' : `${r.length} récords nuevos`}</h2>
        <ul className="lista quieta">{r.map(x => <li key={x.ejercicio.id}><b>{x.ejercicio.nombre}</b><span>{kg1(x.antes)} a {kg1(x.ahora)} kg</span></li>)}</ul>
        <p className="nota">Es tu máximo estimado a una repetición.</p></>}
      <button className="principal" onClick={() => ir({ en: 'inicio' })}>Listo</button>
    </main>
  )
}
