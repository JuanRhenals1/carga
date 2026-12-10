import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { CATALOGO } from './catalogo'
import { db } from './db'
import type { Ejercicio, PesoCorporal, Rutina, Sesion } from './tipos'
import Entrenar from './pantallas/Entrenar'
import EditarSesion from './pantallas/EditarSesion'
import EditarRutina from './pantallas/EditarRutina'
import Musculos from './pantallas/Musculos'
import Progreso from './pantallas/Progreso'
import Comida from './pantallas/Comida'
import Datos from './pantallas/Datos'
import Resumen from './pantallas/Resumen'

export interface Todo { sesiones: Sesion[]; rutinas: Rutina[]; ejercicios: Ejercicio[]; pesos: PesoCorporal[] }
export type Vista = { en: 'inicio' } | { en: 'sesion' | 'rutina' | 'resumen'; id: string }

const PESTANAS = [
  ['entrenar', 'Entrenar', 'M2 12h20M6 6v12M18 6v12M3 9v6M21 9v6'],
  ['comida', 'Comida', 'M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-2 0-3-2-3-5.500S15 3 17 3z'],
  ['musculos', 'Músculos', 'M12 3a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5M5 10c4 1 10 1 14 0M9 10.8V21M15 10.8V21M9 15h6'],
  ['progreso', 'Progreso', 'M3 20h18M4 15l5-5 4 3 7-8'],
  ['datos', 'Datos', 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4'],
] as const

export default function App() {
  const todo = useLiveQuery<Todo>(async () => {
    const [sesiones, rutinas, propios, pesos] = await Promise.all([
      db.sesiones.orderBy('inicio').reverse().toArray(), db.rutinas.orderBy('orden').toArray(),
      db.propios.toArray(), db.pesos.orderBy('fecha').toArray()])
    return { sesiones, rutinas, pesos, ejercicios: [...CATALOGO, ...propios] }
  })
  const [pestana, setPestana] = useState<(typeof PESTANAS)[number][0]>('entrenar')
  const [vista, setVista] = useState<Vista>({ en: 'inicio' })

  // El botón "atrás" del celular vuelve al inicio en vez de cerrar la app
  useEffect(() => {
    const atras = () => setVista({ en: 'inicio' })
    addEventListener('popstate', atras)
    return () => removeEventListener('popstate', atras)
  }, [])
  const ir = (v: Vista) => {
    if (v.en === 'inicio') { history.state?.dentro ? history.back() : setVista(v) }
    else {
      history.state?.dentro ? history.replaceState({ dentro: true }, '') : history.pushState({ dentro: true }, '')
      setVista(v)
    }
    scrollTo(0, 0)
  }

  if (!todo) return null
  if (vista.en === 'sesion') {
    const s = todo.sesiones.find(x => x.id === vista.id)
    if (s) return <EditarSesion key={s.id} inicial={s} todo={todo} ir={ir} />
  }
  if (vista.en === 'rutina') {
    const r = todo.rutinas.find(x => x.id === vista.id)
    if (r) return <EditarRutina key={r.id} inicial={r} todo={todo} ir={ir} />
  }
  if (vista.en === 'resumen') {
    const s = todo.sesiones.find(x => x.id === vista.id)
    if (s) return <Resumen sesion={s} todo={todo} ir={ir} />
  }
  return (
    <>
      <main>
        {pestana === 'entrenar' && <Entrenar todo={todo} ir={ir} />}
        {pestana === 'comida' && <Comida todo={todo} />}
        {pestana === 'musculos' && <Musculos todo={todo} />}
        {pestana === 'progreso' && <Progreso todo={todo} ir={ir} />}
        {pestana === 'datos' && <Datos todo={todo} />}
      </main>
      <nav className="pestanas" aria-label="Secciones">
        {PESTANAS.map(([id, nombre, d]) => (
          <button key={id} aria-current={pestana === id ? 'page' : undefined} onClick={() => { setPestana(id); scrollTo(0, 0) }}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>{nombre}
          </button>
        ))}
      </nav>
    </>
  )
}
