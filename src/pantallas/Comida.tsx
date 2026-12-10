import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Todo } from '../App'
import { ALIMENTOS, MOMENTOS, PLATOS } from '../alimentos'
import { DIA, fechaLocal, kg1, pesoEn } from '../calculos'
import { db, nuevoId } from '../db'
import { aporte, cambioSugerido, describir, meta, plazo, sumar, type Macros } from '../nutricion'
import { Hoja, Numero } from '../piezas'
import type { Alimento, Momento, Perfil, Plato, Registro } from '../tipos'

const n0 = (n: number) => Math.round(n).toLocaleString('es-CO')
const plano = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const mediodia = (f: string) => new Date(f + 'T12:00').getTime()
const registro = (a: Alimento, gramos: number, fecha: string, momento: Momento): Registro =>
  ({ id: nuevoId(), fecha, momento, alimentoId: a.id, nombre: a.nombre, gramos, ...aporte(a, gramos) })

function Medida({ nombre, v, m }: { nombre: string; v: number; m: number }) {
  return <div><span>{nombre}</span><b>{n0(v)} <small>/ {n0(m)} g</small></b><u><s style={{ width: `${Math.min(100, v / m * 100)}%` }} /></u></div>
}

function FormPerfil({ perfil, peso, cerrar }: { perfil?: Perfil; peso: number | null; cerrar: () => void }) {
  const [f, setF] = useState({ sexo: perfil?.sexo ?? 'h', edad: perfil?.edad ?? null, estatura: perfil?.estatura ?? null, dias: perfil?.dias ?? 4, objetivo: perfil?.objetivo ?? 'subir', pesoMeta: perfil?.pesoMeta ?? null } as Omit<Perfil, 'id' | 'ajuste' | 'ajustadoEl' | 'edad' | 'estatura'> & { edad: number | null; estatura: number | null })
  const [kg, setKg] = useState(peso)
  const ok = f.edad !== null && f.edad >= 18 && f.edad <= 90 && f.estatura !== null && f.estatura >= 130 && f.estatura <= 220 && kg !== null && kg >= 35 && kg <= 250
  const hoy = fechaLocal(Date.now())
  // Al cambiar de objetivo se empieza de cero con el ajuste
  const sigue = perfil?.objetivo === f.objetivo
  const nuevo = ok ? { ...f, id: 'yo', ajuste: sigue ? perfil.ajuste : 0, ajustadoEl: sigue ? perfil.ajustadoEl : hoy } as Perfil : null
  return (
    <Hoja titulo="Tu meta" cerrar={cerrar}>
      <div className="dos">
        <label className="campo">Objetivo<select value={f.objetivo} onChange={e => setF({ ...f, objetivo: e.target.value as Perfil['objetivo'] })}><option value="subir">Subir de peso</option><option value="mantener">Mantenerme</option></select></label>
        <label className="campo">Sexo<select value={f.sexo} onChange={e => setF({ ...f, sexo: e.target.value as Perfil['sexo'] })}><option value="h">Hombre</option><option value="m">Mujer</option></select></label>
      </div>
      <div className="tres">
        <label className="campo">Edad<Numero entero etiqueta="Edad" valor={f.edad} cambiar={edad => setF({ ...f, edad })} /></label>
        <label className="campo">Estatura, cm<Numero entero etiqueta="Estatura en centímetros" valor={f.estatura} cambiar={estatura => setF({ ...f, estatura })} /></label>
        <label className="campo">Peso, kg<Numero etiqueta="Peso en kilos" valor={kg} cambiar={setKg} /></label>
      </div>
      {f.objetivo === 'subir' && <label className="campo">Peso al que quieres llegar, kg (opcional)<Numero etiqueta="Peso objetivo en kilos" valor={f.pesoMeta ?? null} cambiar={pesoMeta => setF({ ...f, pesoMeta })} /></label>}
      <label className="campo">Días con gimnasio o deporte por semana<select value={f.dias} onChange={e => setF({ ...f, dias: Number(e.target.value) })}>{[0, 1, 2, 3, 4, 5, 6, 7].map(d => <option key={d}>{d}</option>)}</select></label>
      {nuevo ? <p>Tu meta es de <b>{n0(meta(nuevo, kg!).kcal)} kcal</b> al día.</p> : <p className="nota">Completa edad (desde 18), estatura y peso para calcular la meta.</p>}
      <button className="principal" disabled={!nuevo} onClick={async () => {
        await db.perfil.put(nuevo!)
        if (kg !== peso) await db.pesos.put({ fecha: hoy, kg: kg! })
        cerrar()
      }}>Guardar meta</button>
      <p className="nota">Es una estimación para adultos sanos. Si tienes una condición médica, consúltala con un nutricionista.</p>
    </Hoja>
  )
}

function Cantidad({ a, inicial, accion, hacer, quitar, cerrar }: { a: Alimento; inicial: number; accion: string; hacer: (g: number) => void; quitar?: () => void; cerrar: () => void }) {
  const [g, setG] = useState<number | null>(inicial)
  const m = aporte(a, g ?? 0)
  return (
    <Hoja titulo={a.nombre} cerrar={cerrar}>
      <div className="dos">{[0.5, 1, 1.5, 2].map(k => <button key={k} className="secundario" aria-pressed={g === a.gramos * k} onClick={() => setG(a.gramos * k)}>{k.toLocaleString('es-CO')} × {a.porcion}</button>)}</div>
      <label className="campo">Gramos o mililitros<Numero etiqueta="Gramos" valor={g} cambiar={setG} /></label>
      <p><b>{n0(m.kcal)} kcal</b>, {n0(m.p)} g de proteína, {n0(m.c)} g de carbohidratos y {n0(m.g)} g de grasa.</p>
      <button className="principal" disabled={!g} onClick={() => { hacer(g!); cerrar() }}>{accion}</button>
      {quitar && <button className="suave rojo" onClick={() => { quitar(); cerrar() }}>Quitar</button>}
    </Hoja>
  )
}

function CrearAlimento({ nombre, listo, cerrar }: { nombre: string; listo: (a: Alimento) => void; cerrar: () => void }) {
  const [m, setM] = useState<{ [k in keyof Macros]: number | null }>({ kcal: null, p: null, c: null, g: null })
  const [gramos, setGramos] = useState<number | null>(100)
  const ok = Object.values(m).every(v => v !== null) && m.kcal! <= 900 && m.p! + m.c! + m.g! <= 101 && !!gramos
  const campos: [keyof Macros, string][] = [['kcal', 'Calorías'], ['p', 'Proteína, g'], ['c', 'Carbohidratos, g'], ['g', 'Grasa, g']]
  return (
    <Hoja titulo={nombre} cerrar={cerrar}>
      <p>Copia de la etiqueta los valores por 100 g o 100 ml.</p>
      <div className="dos">{campos.map(([k, t]) => <label className="campo" key={k}>{t}<Numero etiqueta={t} valor={m[k]} cambiar={v => setM({ ...m, [k]: v })} /></label>)}</div>
      <label className="campo">Gramos de una porción<Numero etiqueta="Gramos de una porción" valor={gramos} cambiar={setGramos} /></label>
      {!ok && Object.values(m).every(v => v !== null) && <p className="error">Revisa los valores: no pueden pasar de 900 kcal ni sumar más de 100 g.</p>}
      <button className="principal" disabled={!ok} onClick={async () => {
        const a = { id: 'a-' + nuevoId(), nombre, ...m, porcion: 'porción', gramos } as Alimento
        await db.alimentos.add(a); listo(a)
      }}>Crear alimento</button>
    </Hoja>
  )
}

function Agregar({ momento, alimentos, platos, recientes, poner, cerrar }: { momento: Momento; alimentos: Alimento[]; platos: Plato[]; recientes: Alimento[]; poner: (l: [Alimento, number][]) => void; cerrar: () => void }) {
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<Alimento | null>(null)
  const [crear, setCrear] = useState(false)
  const b = plano(q.trim())
  const de = (p: Plato) => p.items.flatMap(i => { const a = alimentos.find(x => x.id === i.alimentoId); return a ? [[a, i.gramos] as [Alimento, number]] : [] })
  const verPlatos = platos.filter(p => b ? plano(p.nombre).includes(b) : p.momento === momento)
  const verAlimentos = b ? alimentos.filter(a => plano(a.nombre).includes(b)) : recientes.length ? recientes : alimentos
  if (sel) return <Cantidad a={sel} inicial={sel.gramos} accion={`Agregar a ${MOMENTOS[momento].toLowerCase()}`} hacer={g => poner([[sel, g]])} cerrar={cerrar} />
  if (crear) return <CrearAlimento nombre={q.trim()} listo={setSel} cerrar={cerrar} />
  return (
    <Hoja titulo={MOMENTOS[momento]} cerrar={cerrar}>
      <input className="texto" type="search" aria-label="Buscar alimento" placeholder="Busca un alimento" value={q} onChange={e => setQ(e.target.value)} />
      {verPlatos.length > 0 && <><h3>Comidas frecuentes</h3><ul className="lista">{verPlatos.map(p => <li key={p.id} className="con-borrar">
        <button onClick={() => { poner(de(p)); cerrar() }}><b>{p.nombre}</b><span>{n0(sumar(de(p).map(([a, g]) => aporte(a, g))).kcal)} kcal</span></button>
        {!p.id.startsWith('b-') && <button className="suave borrar" aria-label={`Borrar ${p.nombre}`} onClick={() => db.platos.delete(p.id)}>Borrar</button>}</li>)}</ul></>}
      {verAlimentos.length > 0 && <><h3>{b || !recientes.length ? 'Alimentos' : 'Recientes'}</h3>
        <ul className="lista">{verAlimentos.map(a => <li key={a.id}><button onClick={() => setSel(a)}><b>{a.nombre}</b><span>{n0(a.kcal * a.gramos / 100)} kcal por {a.porcion}</span></button></li>)}</ul></>}
      {b.length > 2 && !alimentos.some(a => plano(a.nombre) === b) && <button className="secundario" onClick={() => setCrear(true)}>Crear «{q.trim()}»</button>}
    </Hoja>
  )
}

export default function Comida({ todo }: { todo: Todo }) {
  const [fecha, setFecha] = useState(() => fechaLocal(Date.now()))
  const [abrir, setAbrir] = useState<Momento | null>(null)
  const [editar, setEditar] = useState<Registro | null>(null)
  const [verPerfil, setVerPerfil] = useState(false)
  const [guardar, setGuardar] = useState<Momento | null>(null)
  const [nombre, setNombre] = useState('')
  const d = useLiveQuery(async () => {
    const [comidas, propios, platos, perfil] = await Promise.all([
      db.comidas.where('fecha').between(fechaLocal(Date.now() - 30 * DIA) < fecha ? fechaLocal(Date.now() - 30 * DIA) : fecha, '9').toArray(), db.alimentos.toArray(), db.platos.toArray(), db.perfil.get('yo')])
    return { comidas, alimentos: [...propios, ...ALIMENTOS], platos: [...platos, ...PLATOS], perfil }
  }, [fecha])
  if (!d) return null

  const hoy = fechaLocal(Date.now())
  const peso = pesoEn(todo.pesos, Date.now())
  const m = d.perfil && peso ? meta(d.perfil, peso) : null
  const dia = d.comidas.filter(r => r.fecha === fecha), t = sumar(dia)
  const cambio = d.perfil && fecha === hoy ? cambioSugerido(d.perfil, todo.pesos, Date.now()) : 0
  const recientes = [...new Set([...d.comidas].sort((a, b) => b.fecha.localeCompare(a.fecha)).map(r => r.alimentoId))].slice(0, 12).flatMap(id => d.alimentos.find(a => a.id === id) ?? [])
  const mover = (n: number) => setFecha(fechaLocal(mediodia(fecha) + n * DIA))
  const alimentoDe = (r: Registro): Alimento => d.alimentos.find(a => a.id === r.alimentoId)
    ?? { id: r.alimentoId, nombre: r.nombre, porcion: 'porción', gramos: 100, kcal: r.kcal / r.gramos * 100, p: r.p / r.gramos * 100, c: r.c / r.gramos * 100, g: r.g / r.gramos * 100 }
  const destino = d.perfil?.objetivo === 'subir' && peso ? d.perfil.pesoMeta : null
  const meses = (i: 0 | 1) => Math.max(1, Math.round(plazo(peso!, destino!)[i] / 4.345))
  const resta = m ? m.kcal - t.kcal : 0

  return (
    <>
      <h1>Comida</h1>
      <div className="dias">
        <button className="secundario" aria-label="Día anterior" onClick={() => mover(-1)}>‹</button>
        <b>{fecha === hoy ? 'Hoy' : new Date(mediodia(fecha)).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'short' })}</b>
        <button className="secundario" aria-label="Día siguiente" disabled={fecha >= hoy} onClick={() => mover(1)}>›</button>
      </div>
      {m ? (
        <section className="destacada">
          <div className="total"><p><strong>{n0(t.kcal)}</strong> de {n0(m.kcal)} kcal</p><u><s style={{ width: `${Math.min(100, t.kcal / m.kcal * 100)}%` }} /></u>
            <p className="nota">{resta > 50 ? `Te faltan ${n0(resta)} kcal.` : 'Completaste la meta del día.'}</p></div>
          <div className="macros"><Medida nombre="Proteína" v={t.p} m={m.p} /><Medida nombre="Carbohidratos" v={t.c} m={m.c} /><Medida nombre="Grasa" v={t.g} m={m.g} /></div>
          {destino && (peso! >= destino ? <p>Llegaste a {kg1(destino)} kg. Cambia tu objetivo a mantenerte o pon uno nuevo.</p>
            : <p>Vas en <b>{kg1(peso!)} kg</b> y faltan {kg1(destino - peso!)} para {kg1(destino)}. A buen ritmo, entre {meses(0)} y {meses(1)} meses.</p>)}
          <button className="suave" onClick={() => setVerPerfil(true)}>Cambiar meta</button>
        </section>
      ) : (
        <section className="destacada"><h2>Calcula tu meta</h2><p>Con tu edad, estatura, peso y actividad estimo cuánto necesitas comer. Los datos se quedan en este celular.</p>
          <button className="principal" onClick={() => setVerPerfil(true)}>Calcular meta</button></section>
      )}
      {cambio !== 0 && <div className="aviso"><p>{cambio > 0 ? 'Tu peso va por debajo del ritmo esperado' : 'Tu peso sube más rápido de lo esperado'} en las últimas dos semanas. Prueba con {Math.abs(cambio)} kcal {cambio > 0 ? 'más' : 'menos'} al día.</p>
        <button className="secundario" onClick={() => db.perfil.put({ ...d.perfil!, ajuste: d.perfil!.ajuste + cambio, ajustadoEl: hoy })}>{cambio > 0 ? 'Subir' : 'Bajar'} la meta {Math.abs(cambio)} kcal</button></div>}

      {(Object.keys(MOMENTOS) as Momento[]).map(k => {
        const l = dia.filter(r => r.momento === k)
        return (
          <section className="momento" key={k} aria-label={MOMENTOS[k]}>
            <header><h2>{MOMENTOS[k]}</h2>{l.length > 0 && <span>{n0(sumar(l).kcal)} kcal</span>}</header>
            {l.length > 0 && <ul className="lista">{l.map(r => <li key={r.id}><button onClick={() => setEditar(r)}><b>{r.nombre}</b><span>{describir(alimentoDe(r), r.gramos)}</span></button></li>)}</ul>}
            <div className="acciones"><button className="suave" onClick={() => setAbrir(k)}>Agregar {l.length ? 'más' : MOMENTOS[k].toLowerCase()}</button>
              {l.length > 1 && <button className="suave" onClick={() => { setNombre(''); setGuardar(k) }}>Guardar como frecuente</button>}</div>
          </section>
        )
      })}
      <p className="nota">Los valores de los alimentos son aproximados. En los empacados, guíate por la etiqueta.</p>

      {verPerfil && <FormPerfil perfil={d.perfil} peso={peso} cerrar={() => setVerPerfil(false)} />}
      {abrir && <Agregar momento={abrir} alimentos={d.alimentos} platos={d.platos} recientes={recientes} cerrar={() => setAbrir(null)} poner={l => void db.comidas.bulkAdd(l.map(([a, g]) => registro(a, g, fecha, abrir)))} />}
      {editar && <Cantidad a={alimentoDe(editar)} inicial={editar.gramos} accion="Guardar cantidad" cerrar={() => setEditar(null)} quitar={() => void db.comidas.delete(editar.id)}
        hacer={g => void db.comidas.put({ ...editar, gramos: g, ...aporte(alimentoDe(editar), g) })} />}
      {guardar && <Hoja titulo="Guardar como frecuente" cerrar={() => setGuardar(null)}>
        <label className="campo">Nombre<input className="texto" value={nombre} maxLength={50} placeholder="Por ejemplo, almuerzo de la U" onChange={e => setNombre(e.target.value)} /></label>
        <button className="principal" disabled={!nombre.trim()} onClick={async () => {
          await db.platos.add({ id: nuevoId(), nombre: nombre.trim(), momento: guardar, items: dia.filter(r => r.momento === guardar).map(r => ({ alimentoId: r.alimentoId, gramos: r.gramos })) }); setGuardar(null)
        }}>Guardar comida</button></Hoja>}
    </>
  )
}
