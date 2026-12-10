export type Musculo =
  | 'pecho' | 'espalda' | 'hombros' | 'biceps' | 'triceps'
  | 'abdomen' | 'gluteos' | 'cuadriceps' | 'isquios' | 'pantorrillas'

/** En 'mancuernas' el peso es el de UNA mancuerna. En 'corporal' es el lastre añadido. */
export type Equipo = 'barra' | 'mancuernas' | 'maquina' | 'corporal'

export interface Ejercicio {
  id: string
  nombre: string
  musculo: Musculo
  equipo: Equipo
  /** Máximo estimado / peso corporal necesario para cada uno de los 5 niveles. */
  umbrales?: [number, number, number, number, number]
}
export interface ItemRutina { ejercicioId: string; series: number; repsMin: number; repsMax: number; descanso: number }
export interface Rutina { id: string; nombre: string; orden: number; items: ItemRutina[] }
export interface Serie { peso: number | null; reps: number | null; hecha: boolean }
export interface ItemSesion extends Omit<ItemRutina, 'series'> { series: Serie[] }
export interface Sesion {
  id: string; nombre: string; rutinaId: string | null
  inicio: number
  /** 0 mientras la sesión está en curso. */
  fin: number
  items: ItemSesion[]
}
/** fecha: AAAA-MM-DD en hora local. */
export interface PesoCorporal { fecha: string; kg: number }
