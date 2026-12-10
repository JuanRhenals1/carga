import type { Ejercicio, Musculo, Rutina } from './tipos'

export const MUSCULOS: Record<Musculo, string> = {
  pecho: 'Pecho', espalda: 'Espalda', hombros: 'Hombros', biceps: 'Bíceps', triceps: 'Tríceps',
  abdomen: 'Abdomen', gluteos: 'Glúteos', cuadriceps: 'Cuádriceps', isquios: 'Isquios', pantorrillas: 'Pantorrillas',
}

/*
 * Umbrales de nivel: son aproximaciones para un hombre adulto, no una norma oficial.
 * Las máquinas y poleas cambian mucho de un gimnasio a otro. Ajústalos aquí si no te cuadran.
 */
export const CATALOGO: Ejercicio[] = [
  { id: 'press-banca', nombre: 'Press de banca', musculo: 'pecho', equipo: 'barra', umbrales: [0.5, 0.75, 1.2, 1.6, 2] },
  { id: 'press-inclinado', nombre: 'Press inclinado con mancuernas', musculo: 'pecho', equipo: 'mancuernas', umbrales: [0.15, 0.27, 0.42, 0.58, 0.75] },
  { id: 'press-maquina', nombre: 'Press de pecho en máquina', musculo: 'pecho', equipo: 'maquina', umbrales: [0.45, 0.75, 1.2, 1.7, 2.2] },
  { id: 'aperturas', nombre: 'Aperturas en polea', musculo: 'pecho', equipo: 'maquina' },
  { id: 'dominadas', nombre: 'Dominadas', musculo: 'espalda', equipo: 'corporal', umbrales: [1.03, 1.2, 1.4, 1.65, 1.9] },
  { id: 'jalon', nombre: 'Jalón al pecho', musculo: 'espalda', equipo: 'maquina', umbrales: [0.5, 0.75, 1, 1.35, 1.7] },
  { id: 'remo-barra', nombre: 'Remo con barra', musculo: 'espalda', equipo: 'barra', umbrales: [0.5, 0.75, 1.05, 1.4, 1.75] },
  { id: 'remo-polea', nombre: 'Remo en polea', musculo: 'espalda', equipo: 'maquina', umbrales: [0.5, 0.75, 1.1, 1.45, 1.8] },
  { id: 'press-militar', nombre: 'Press militar', musculo: 'hombros', equipo: 'barra', umbrales: [0.35, 0.55, 0.8, 1.05, 1.35] },
  { id: 'press-hombro-manc', nombre: 'Press de hombro con mancuernas', musculo: 'hombros', equipo: 'mancuernas', umbrales: [0.13, 0.22, 0.35, 0.5, 0.65] },
  { id: 'laterales', nombre: 'Elevaciones laterales', musculo: 'hombros', equipo: 'mancuernas', umbrales: [0.05, 0.1, 0.18, 0.28, 0.38] },
  { id: 'curl-barra', nombre: 'Curl con barra', musculo: 'biceps', equipo: 'barra', umbrales: [0.2, 0.4, 0.6, 0.85, 1.1] },
  { id: 'curl-manc', nombre: 'Curl con mancuernas', musculo: 'biceps', equipo: 'mancuernas', umbrales: [0.08, 0.15, 0.28, 0.42, 0.58] },
  { id: 'ext-triceps', nombre: 'Extensión de tríceps en polea', musculo: 'triceps', equipo: 'maquina', umbrales: [0.2, 0.38, 0.6, 0.85, 1.1] },
  { id: 'fondos', nombre: 'Fondos en paralelas', musculo: 'triceps', equipo: 'corporal', umbrales: [1.03, 1.25, 1.5, 1.8, 2.1] },
  { id: 'crunch-polea', nombre: 'Crunch en polea', musculo: 'abdomen', equipo: 'maquina', umbrales: [0.25, 0.5, 0.85, 1.25, 1.65] },
  { id: 'elev-piernas', nombre: 'Elevación de piernas colgado', musculo: 'abdomen', equipo: 'corporal' },
  { id: 'sentadilla', nombre: 'Sentadilla', musculo: 'cuadriceps', equipo: 'barra', umbrales: [0.75, 1.15, 1.6, 2.1, 2.6] },
  { id: 'prensa', nombre: 'Prensa de piernas', musculo: 'cuadriceps', equipo: 'maquina', umbrales: [1, 1.75, 2.75, 3.9, 5] },
  { id: 'ext-cuadriceps', nombre: 'Extensión de cuádriceps', musculo: 'cuadriceps', equipo: 'maquina', umbrales: [0.4, 0.75, 1.15, 1.6, 2.1] },
  { id: 'rumano', nombre: 'Peso muerto rumano', musculo: 'isquios', equipo: 'barra', umbrales: [0.7, 1.05, 1.5, 2, 2.5] },
  { id: 'curl-femoral', nombre: 'Curl femoral', musculo: 'isquios', equipo: 'maquina', umbrales: [0.3, 0.5, 0.8, 1.15, 1.5] },
  { id: 'hip-thrust', nombre: 'Hip thrust', musculo: 'gluteos', equipo: 'barra', umbrales: [0.6, 1.1, 1.8, 2.6, 3.4] },
  { id: 'peso-muerto', nombre: 'Peso muerto', musculo: 'gluteos', equipo: 'barra', umbrales: [1, 1.4, 1.95, 2.5, 3] },
  { id: 'pantorrilla', nombre: 'Elevación de pantorrillas en máquina', musculo: 'pantorrillas', equipo: 'maquina', umbrales: [0.5, 1, 1.65, 2.4, 3.2] },
]

const it = (ejercicioId: string, series: number, repsMin: number, repsMax: number, descanso: number) =>
  ({ ejercicioId, series, repsMin, repsMax, descanso })

/** Punto de partida; todo se edita desde la app. */
export const RUTINAS_INICIALES: Rutina[] = [
  { id: 'empuje', nombre: 'Empuje', orden: 1, items: [
    it('press-banca', 3, 6, 10, 150), it('press-inclinado', 3, 8, 12, 120), it('laterales', 3, 12, 15, 75), it('ext-triceps', 3, 10, 15, 75)] },
  { id: 'tiron', nombre: 'Tirón', orden: 2, items: [
    it('jalon', 3, 8, 12, 120), it('remo-barra', 3, 6, 10, 150), it('curl-barra', 3, 8, 12, 75), it('crunch-polea', 3, 10, 15, 75)] },
  { id: 'pierna', nombre: 'Pierna', orden: 3, items: [
    it('sentadilla', 3, 6, 10, 180), it('rumano', 3, 8, 12, 150), it('curl-femoral', 3, 10, 15, 90), it('pantorrilla', 3, 10, 15, 75)] },
]
