import { useState } from 'react'
import type { Todo } from '../App'
import { fechaLocal } from '../calculos'
import { exportar, leerCopia, restaurar } from '../db'
import { Confirmar } from '../piezas'
import { pesoBarra } from './EditarSesion'

export default function Datos({ todo }: { todo: Todo }) {
  const [copia, setCopia] = useState<ReturnType<typeof leerCopia> | null>(null)
  const [msj, setMsj] = useState('')
  const [barra, setBarra] = useState(pesoBarra)
  const guardar = async () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([await exportar()], { type: 'application/json' }))
    a.download = `carga-${fechaLocal(Date.now())}.json`
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
  }
  return (
    <>
      <h1>Datos</h1>
      <h2>Copia de seguridad</h2>
      <p>Todo se guarda solo en este dispositivo: {todo.sesiones.length} sesiones, {todo.pesos.length} registros de peso y tus comidas. Descarga una copia de vez en cuando, sobre todo antes de cambiar de celular.</p>
      <button className="principal" onClick={guardar}>Descargar copia</button>
      <label className="secundario archivo">Restaurar copia
        <input type="file" accept="application/json,.json" onChange={async e => {
          const f = e.target.files?.[0]; e.target.value = ''
          if (!f) return
          try { setCopia(leerCopia(await f.text())); setMsj('') } catch (x) { setMsj((x as Error).message) }
        }} /></label>
      <p role="status">{msj}</p>
      <h2>Barra</h2>
      <label className="campo">Peso de la barra vacía
        <select value={barra} onChange={e => { setBarra(Number(e.target.value)); localStorage.setItem('carga-barra', e.target.value) }}>
          {[20, 15, 10, 7.5].map(k => <option key={k} value={k}>{String(k).replace('.', ',')} kg</option>)}</select></label>
      {copia && <Confirmar titulo="¿Restaurar copia?" texto={`La copia tiene ${copia.sesiones.length} sesiones. Reemplaza todo lo que hay ahora en este dispositivo.`} accion="Restaurar copia" cerrar={() => setCopia(null)}
        si={async () => { try { await restaurar(copia); setMsj('Copia restaurada.') } catch { setMsj('No se pudo restaurar. Tus datos siguen como estaban.') } }} />}
    </>
  )
}
