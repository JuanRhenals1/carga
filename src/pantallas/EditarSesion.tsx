import { useEffect, useRef, useState } from 'react'
import type { Todo, Vista } from '../App'
import { kg, pesoSugerido, serieValida, ultimaVez } from '../calculos'
import { db } from '../db'
import { Barra, Confirmar, ElegirEjercicio, Numero } from '../piezas'
import type { Serie, Sesion } from '../tipos'

const CLAVE = 'carga-descanso'
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
export const pesoBarra = () => Number(localStorage.getItem('carga-barra')) || 20

// iOS solo permite sonido si el audio se creó al tocar la pantalla
let audio: AudioContext | null = null
function prepararAudio() { try { audio ??= new AudioContext(); void audio.resume() } catch { /* sin sonido */ } }
function avisar() {
  navigator.vibrate?.([200, 100, 200])
  if (!audio) return
  for (const i of [0, 0.25]) {
    const o = audio.createOscillator(), g = audio.createGain()
    o.frequency.value = 880; g.gain.value = 0.15
    o.connect(g).connect(audio.destination); o.start(audio.currentTime + i); o.stop(audio.currentTime + i + 0.15)
  }
}

function Descanso({ fin, cambiar }: { fin: number; cambiar: (f: number) => void }) {
  const [ahora, setAhora] = useState(Date.now())
  const avisado = useRef(fin <= Date.now())
  useEffect(() => {
    avisado.current = fin <= Date.now()
    setAhora(Date.now())
    const t = setInterval(() => {
      const n = Date.now(); setAhora(n)
      if (n >= fin && !avisado.current) { avisado.current = true; avisar() }
    }, 250)
    return () => clearInterval(t)
  }, [fin])
  const resta = Math.max(0, Math.ceil((fin - ahora) / 1000))
  return (
    <div className="descanso" role="timer">
      <p>{resta ? <>Descanso <b>{mmss(resta)}</b></> : <b>A la siguiente serie</b>}</p>
      {resta > 0 && <button onClick={() => cambiar(fin + 30_000)}>+30 s</button>}
      <button onClick={() => cambiar(0)}>{resta ? 'Saltar' : 'Cerrar'}</button>
    </div>
  )
}

export default function EditarSesion({ inicial, todo, ir }: { inicial: Sesion; todo: Todo; ir: (v: Vista) => void }) {
  const [s, setS] = useState(inicial)
  const [agregar, setAgregar] = useState(false)
  const [borrar, setBorrar] = useState(false)
  const [terminar, setTerminar] = useState(false)
  const [descanso, setDescanso] = useState(() => Number(localStorage.getItem(CLAVE)) || 0)
  const enCurso = !inicial.fin

  // Cada cambio se guarda al instante: si el celular se apaga no se pierde nada
  const cambiar = (n: Sesion) => { setS(n); void db.sesiones.put(n) }
  const cambiarItem = (i: number, f: (it: Sesion['items'][0]) => Sesion['items'][0]) =>
    cambiar({ ...s, items: s.items.map((it, k) => k === i ? f(it) : it) })
  const cambiarSerie = (i: number, j: number, d: Partial<Serie>) =>
    cambiarItem(i, it => ({ ...it, series: it.series.map((x, k) => k === j ? { ...x, ...d } : x) }))
  const poner = (f: number) => { setDescanso(f); f ? localStorage.setItem(CLAVE, String(f)) : localStorage.removeItem(CLAVE) }

  useEffect(() => { // pantalla encendida mientras entrenas
    if (!enCurso || !('wakeLock' in navigator)) return
    let w: WakeLockSentinel | null = null, vivo = true
    const pedir = () => { if (document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(x => { vivo ? w = x : void x.release() }).catch(() => {}) }
    pedir(); document.addEventListener('visibilitychange', pedir)
    return () => { vivo = false; document.removeEventListener('visibilitychange', pedir); void w?.release() }
  }, [enCurso])

  const hechas = s.items.flatMap(i => i.series).filter(serieValida).length
  const faltan = s.items.flatMap(i => i.series).length - hechas
  const acabar = async () => {
    const fin: Sesion = { ...s, fin: Date.now(), items: s.items.map(i => ({ ...i, series: i.series.filter(serieValida) })).filter(i => i.series.length) }
    await db.sesiones.put(fin); poner(0); ir({ en: 'resumen', id: s.id })
  }
  // La barra dibujada es la de la primera serie pendiente de toda la sesión
  const actual = s.items.findIndex(i => i.series.some(x => !x.hecha))

  return (
    <main className={descanso ? 'con-descanso' : ''}>
      <header className="cabeza">
        <button className="suave" onClick={() => ir({ en: 'inicio' })}>Volver</button>
        <h1>{s.nombre}</h1>
        <p>{new Date(s.inicio).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      </header>

      {s.items.map((it, i) => {
        const ej = todo.ejercicios.find(e => e.id === it.ejercicioId)
        if (!ej) return null
        const previas = ultimaVez(ej.id, todo.sesiones, s.inicio)
        const sugerido = pesoSugerido(previas, it, ej)
        const corporal = ej.equipo === 'corporal'
        const pista = (j: number) => {
          const p = previas?.[Math.min(j, previas.length - 1)]
          const anterior = it.series.slice(0, j).findLast(x => x.hecha)
          return { peso: anterior?.peso ?? sugerido ?? p?.peso ?? null, reps: sugerido !== null ? it.repsMin : p?.reps ?? null }
        }
        const pend = it.series.findIndex(x => !x.hecha)
        const pesoPend = pend >= 0 ? it.series[pend].peso ?? pista(pend).peso : null
        return (
          <section className="ejercicio" key={i} aria-label={ej.nombre}>
            <h2>{ej.nombre}</h2>
            <p className="meta">{it.repsMin}–{it.repsMax} repeticiones{ej.equipo === 'mancuernas' && ', peso de cada mancuerna'}{corporal && ', anota solo el lastre'}</p>
            {enCurso && sugerido !== null && <p className="sube">La última vez completaste todo. Prueba con {kg(sugerido)} kg.</p>}
            {enCurso && i === actual && ej.equipo === 'barra' && pesoPend !== null && <Barra total={pesoPend} barra={pesoBarra()} />}
            <div className="series">
              <div className="fila titulos" aria-hidden="true"><span>Serie</span><span>Anterior</span><span>{corporal ? 'Lastre' : 'Kg'}</span><span>Reps</span><span /></div>
              {it.series.map((x, j) => {
                const p = pista(j), prev = previas?.[j]
                const reps = x.reps ?? p.reps, peso = x.peso ?? p.peso
                const lista = !!reps && (corporal || peso !== null)
                return (
                  <div className={'fila' + (x.hecha ? ' hecha' : '')} key={j}>
                    <span>{j + 1}</span>
                    <span>{prev ? `${kg(prev.peso ?? 0)} × ${prev.reps}` : '–'}</span>
                    <Numero etiqueta={`Peso, serie ${j + 1} de ${ej.nombre}`} valor={x.peso} pista={p.peso === null ? '' : kg(p.peso)} cambiar={n => cambiarSerie(i, j, { peso: n })} />
                    <Numero entero etiqueta={`Repeticiones, serie ${j + 1} de ${ej.nombre}`} valor={x.reps} pista={p.reps === null ? '' : String(p.reps)} cambiar={n => cambiarSerie(i, j, { reps: n })} />
                    <button className="marca" aria-pressed={x.hecha} aria-label={`Serie ${j + 1} de ${ej.nombre} hecha`} disabled={!x.hecha && !lista}
                      onClick={() => {
                        if (x.hecha) return cambiarSerie(i, j, { hecha: false })
                        cambiarSerie(i, j, { peso: peso ?? 0, reps, hecha: true })
                        if (enCurso) { prepararAudio(); poner(Date.now() + it.descanso * 1000) }
                      }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5L19 7" /></svg></button>
                  </div>
                )
              })}
            </div>
            <div className="acciones">
              <button className="suave" onClick={() => cambiarItem(i, v => ({ ...v, series: [...v.series, { peso: null, reps: null, hecha: false }] }))}>Agregar serie</button>
              {it.series.length > 0 && !it.series.at(-1)!.hecha && <button className="suave" onClick={() => it.series.length > 1
                ? cambiarItem(i, v => ({ ...v, series: v.series.slice(0, -1) }))
                : cambiar({ ...s, items: s.items.filter((_, k) => k !== i) })}>{it.series.length > 1 ? 'Quitar serie' : 'Quitar ejercicio'}</button>}
            </div>
          </section>
        )
      })}
      {!s.items.length && <p className="vacio">Agrega el primer ejercicio para empezar a anotar series.</p>}

      <button className="secundario" onClick={() => setAgregar(true)}>Agregar ejercicio</button>
      {enCurso && <button className="principal" disabled={!hechas} onClick={() => faltan ? setTerminar(true) : acabar()}>Terminar sesión</button>}
      <button className="suave rojo" onClick={() => setBorrar(true)}>{enCurso ? 'Descartar sesión' : 'Borrar sesión'}</button>

      {descanso > 0 && enCurso && <Descanso fin={descanso} cambiar={poner} />}
      {agregar && <ElegirEjercicio ejercicios={todo.ejercicios} cerrar={() => setAgregar(false)} elegir={e => {
        setAgregar(false)
        cambiar({ ...s, items: [...s.items, { ejercicioId: e.id, repsMin: 8, repsMax: 12, descanso: 90, series: Array.from({ length: enCurso ? 3 : 1 }, () => ({ peso: null, reps: null, hecha: false })) }] })
      }} />}
      {terminar && <Confirmar titulo="¿Terminar sesión?" texto={`Quedan ${faltan} series sin marcar. No se van a guardar.`} accion="Terminar sesión" si={acabar} cerrar={() => setTerminar(false)} />}
      {borrar && <Confirmar titulo={enCurso ? '¿Descartar sesión?' : '¿Borrar sesión?'} texto="Se pierden las series anotadas y no se puede deshacer." accion={enCurso ? 'Descartar sesión' : 'Borrar sesión'} cerrar={() => setBorrar(false)}
        si={async () => { poner(0); ir({ en: 'inicio' }); await db.sesiones.delete(s.id) }} />}
    </main>
  )
}
