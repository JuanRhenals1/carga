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

/** Valores por 100 g (o 100 ml). */
export interface Alimento { id: string; nombre: string; kcal: number; p: number; c: number; g: number; porcion: string; gramos: number }
export type Momento = 'desayuno' | 'manana' | 'almuerzo' | 'merienda' | 'cena'
/** Guarda los valores ya calculados: corregir un alimento no cambia los días pasados. */
export interface Registro { id: string; fecha: string; momento: Momento; alimentoId: string; nombre: string; gramos: number; kcal: number; p: number; c: number; g: number }
export interface Plato { id: string; nombre: string; momento: Momento; items: { alimentoId: string; gramos: number }[] }
export interface Perfil {
  id: 'yo'; sexo: 'h' | 'm'; edad: number; estatura: number; dias: number; objetivo: 'subir' | 'mantener'
  /** Kcal sumadas o restadas según cómo responde el peso, y cuándo se cambió por última vez. */
  ajuste: number; ajustadoEl: string
  /** Peso al que quiere llegar, en kilos. */
  pesoMeta?: number | null
}
