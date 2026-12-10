import { useEffect, useRef, useState, type ReactNode } from 'react'
import { MUSCULOS } from './catalogo'
import { discosPorLado, kg, kg1, leerNumero } from './calculos'
import { db, nuevoId } from './db'
import type { Ejercicio, Equipo, Musculo } from './tipos'

export function Hoja({ titulo, cerrar, children }: { titulo: string; cerrar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} className="hoja" aria-label={titulo} onClose={cerrar} onClick={e => { if (e.target === ref.current) cerrar() }}>
      <div className="hoja-dentro">
        <header><h2>{titulo}</h2><button className="suave" onClick={cerrar}>Cerrar</button></header>
        {children}
      </div>
    </dialog>
  )
}

export function Confirmar(p: { titulo: string; texto: string; accion: string; si: () => void; cerrar: () => void }) {
  return (
    <Hoja titulo={p.titulo} cerrar={p.cerrar}>
      <p>{p.texto}</p>
      <button className="principal peligro" onClick={() => { p.cerrar(); p.si() }}>{p.accion}</button>
    </Hoja>
  )
}

/** Guarda el texto tal como se escribe para que "62," no se borre antes de terminar. */
export function Numero({ valor, cambiar, etiqueta, pista, entero }: {
  valor: number | null; cambiar: (n: number | null) => void; etiqueta: string; pista?: string; entero?: boolean
}) {
  const [texto, setTexto] = useState(valor === null ? '' : String(valor).replace('.', ','))
  useEffect(() => {
    setTexto(t => leerNumero(t) === valor ? t : valor === null ? '' : String(valor).replace('.', ','))
  }, [valor])
  return (
    <input className="numero" inputMode={entero ? 'numeric' : 'decimal'} autoComplete="off" aria-label={etiqueta} placeholder={pista}
      value={texto} onFocus={e => e.target.select()} onChange={e => {
        const t = e.target.value.replace(entero ? /\D/g : /[^\d.,]/g, '').slice(0, 6)
        const n = leerNumero(t)
        if (t !== '' && n === null && t !== ',' && t !== '.') return
        setTexto(t); cambiar(n)
      }} />
  )
}

const COLOR: Record<number, [string, number]> = {
  25: ['var(--rojo)', 52], 20: ['var(--azul)', 52], 15: ['var(--amarillo)', 44], 10: ['var(--verde)', 37],
  5: ['var(--blanco)', 29], 2.5: ['var(--rojo)', 23], 1.25: ['var(--acero)', 18],
}

export function Barra({ total, barra }: { total: number; barra: number }) {
  const r = discosPorLado(total, barra)
  if (!r) return <p className="nota">La barra sola ya pesa {kg(barra)} kg.</p>
  let x = 46
  const texto = r.discos.length ? r.discos.map(kg).join(' + ') : 'solo la barra'
  return (
    <div className="barra">
      <svg viewBox="0 0 190 56" role="img" aria-label={`Por lado: ${texto}`}>
        <rect x="0" y="26" width="40" height="4" fill="var(--acero)" /><rect x="38" y="20" width="6" height="16" rx="1.5" fill="var(--acero)" />
        <rect x="44" y="24" width="142" height="8" rx="2" fill="#b4bfc9" />
        {r.discos.slice(0, 10).map((d, i) => {
          const [c, h] = COLOR[d], w = d >= 10 ? 13 : 9
          const el = <rect key={i} x={x} y={28 - h / 2} width={w} height={h} rx="3" fill={c} stroke="var(--piso)" strokeWidth="1" />
          x += w + 1
          return el
        })}
      </svg>
      <p><b>{texto}</b>{r.discos.length > 0 && ' por lado'}{r.falta > 0 && <span> (faltan {kg(r.falta)} kg)</span>}</p>
    </div>
  )
}

export function Linea({ puntos, unidad, titulo }: { puntos: { t: number; v: number }[]; unidad: string; titulo: string }) {
  const [sel, setSel] = useState<number | null>(null)
  if (puntos.length < 2) return <p className="nota">La gráfica aparece cuando tengas dos registros.</p>
  const W = 340, H = 150, vs = puntos.map(p => p.v)
  const min = Math.min(...vs), max = Math.max(...vs), holgura = (max - min) * 0.15 || 1
  const t0 = puntos[0].t, dt = puntos.at(-1)!.t - t0 || 1
  const X = (t: number) => 10 + ((t - t0) / dt) * (W - 20), Y = (v: number) => H - 14 - ((v - min + holgura) / (max - min + 2 * holgura)) * (H - 28)
  const i = Math.min(sel ?? puntos.length - 1, puntos.length - 1), p = puntos[i]
  const fecha = (t: number) => new Date(t).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })
  const elegir = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W
    setSel(puntos.reduce((m, q, j) => Math.abs(X(q.t) - x) < Math.abs(X(puntos[m].t) - x) ? j : m, 0))
  }
  return (
    <figure className="linea">
      <figcaption><b>{kg1(p.v)} {unidad}</b> <span>{fecha(p.t)}</span></figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${titulo}: de ${kg1(vs[0])} a ${kg1(vs.at(-1)!)} ${unidad}`} onPointerDown={elegir} onPointerMove={elegir}>
        <line x1="10" x2={W - 10} y1={H - 4} y2={H - 4} stroke="var(--raya)" />
        <line x1={X(p.t)} x2={X(p.t)} y1="4" y2={H - 4} stroke="var(--raya)" />
        <polyline points={puntos.map(q => `${X(q.t)},${Y(q.v)}`).join(' ')} fill="none" stroke="var(--azul)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={X(p.t)} cy={Y(p.v)} r="5.5" fill="var(--azul)" stroke="var(--claro)" strokeWidth="2" />
      </svg>
      <div className="extremos"><span>{fecha(t0)}</span><span>{fecha(puntos.at(-1)!.t)}</span></div>
    </figure>
  )
}

export function ElegirEjercicio({ ejercicios, elegir, cerrar }: { ejercicios: Ejercicio[]; elegir: (e: Ejercicio) => void; cerrar: () => void }) {
  const [q, setQ] = useState('')
  const [musculo, setMusculo] = useState<Musculo>('pecho')
  const [equipo, setEquipo] = useState<Equipo>('maquina')
  const plano = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  const lista = ejercicios.filter(e => plano(e.nombre + ' ' + MUSCULOS[e.musculo]).includes(plano(q.trim())))
  const crear = async () => {
    const e: Ejercicio = { id: 'p-' + nuevoId(), nombre: q.trim(), musculo, equipo }
    await db.propios.add(e); elegir(e)
  }
  return (
    <Hoja titulo="Agregar ejercicio" cerrar={cerrar}>
      <input className="texto" type="search" aria-label="Buscar ejercicio" placeholder="Busca por nombre o músculo" value={q} onChange={e => setQ(e.target.value)} />
      <ul className="lista">
        {lista.map(e => <li key={e.id}><button onClick={() => elegir(e)}><b>{e.nombre}</b><span>{MUSCULOS[e.musculo]}</span></button></li>)}
      </ul>
      {q.trim().length > 2 && !ejercicios.some(e => plano(e.nombre) === plano(q.trim())) && (
        <div className="crear">
          <p>¿No está? Crea «{q.trim()}».</p>
          <div className="dos">
            <label>Músculo<select value={musculo} onChange={e => setMusculo(e.target.value as Musculo)}>
              {Object.entries(MUSCULOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label>Equipo<select value={equipo} onChange={e => setEquipo(e.target.value as Equipo)}>
              <option value="maquina">Máquina o polea</option><option value="barra">Barra</option>
              <option value="mancuernas">Mancuernas</option><option value="corporal">Peso corporal</option></select></label>
          </div>
          <button className="principal" onClick={crear}>Crear ejercicio</button>
        </div>
      )}
    </Hoja>
  )
}
