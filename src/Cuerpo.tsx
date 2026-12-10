import type { Musculo } from './tipos'

// Media figura con x=0 en el eje del cuerpo; la otra mitad es el reflejo
const CUERPO = 'M0,46 L9,48 C10,60 14,64 26,68 C42,70 52,78 54,94 C56,110 59,122 62,140 C66,158 70,175 72,196 C76,204 75,218 69,221 C62,221 61,208 60,198 C55,182 49,166 45,148 C42,136 41,128 40,118 C39,134 35,146 33,158 C32,170 37,180 40,196 C44,218 42,246 38,270 C36,280 36,288 38,300 C40,320 35,345 30,368 C29,378 34,386 35,392 C31,398 19,397 16,392 C17,380 18,368 17,350 C14,330 13,312 14,296 C15,280 11,262 8,240 C6,224 4,214 0,208 Z'
const HOMBRO = 'M32,71 C45,72 52,81 52,96 C52,102 50,106 47,108 C43,98 41,87 31,79 Z'
const BRAZO = 'M43,109 C49,109 53,117 56,131 C57,139 56,145 53,147 C48,142 44,131 42,119 Z'
const FRENTE: [Musculo, string][] = [
  ['hombros', HOMBRO], ['biceps', BRAZO],
  ['pecho', 'M1.5,79 C10,73 22,73 31,82 C38,90 38,101 30,106 C20,111 8,110 1.5,104 Z'],
  ['abdomen', 'M1.5,111 H14 V125 H1.5 Z M1.5,128 H14 V142 H1.5 Z M1.5,145 H14 V159 H1.5 Z M1.5,162 H15 C13,176 8,188 1.5,194 Z M18,112 C26,111 31,108 34,106 C35,124 31,140 29,158 L19,166 Z'],
  ['cuadriceps', 'M10,208 C18,196 28,188 36,192 C42,216 40,244 35,264 C28,273 19,271 15,262 C11,244 8,226 10,208 Z'],
]
const ESPALDA: [Musculo, string][] = [
  ['hombros', HOMBRO], ['triceps', BRAZO],
  ['espalda', 'M1.5,56 C8,64 18,69 29,74 L20,93 L1.5,120 Z M23,94 C31,91 37,98 39,112 C38,130 32,144 28,154 C17,148 8,138 3,124 Z'],
  ['gluteos', 'M1.5,176 C12,166 28,168 35,178 C40,192 38,206 31,211 C20,216 8,214 1.5,207 Z'],
  ['isquios', 'M9,219 C18,221 31,219 39,212 C41,232 39,252 35,268 C28,274 20,272 16,266 C12,250 8,234 9,219 Z'],
  ['pantorrillas', 'M17,290 C22,281 33,281 36,294 C38,312 34,330 29,343 C24,345 20,340 18,334 C15,318 15,304 17,290 Z'],
]

export function Cuerpo({ color, tocar, etiqueta }: { color: (m: Musculo) => string; tocar?: (m: Musculo) => void; etiqueta: string }) {
  const figura = (x: number, partes: [Musculo, string][]) => (
    <g transform={`translate(${x} 0)`}>
      <ellipse cx="0" cy="27" rx="16" ry="21" fill="#3a4654" />
      {[1, -1].map(l => <g key={l} transform={`scale(${l} 1)`}>
        <path d={CUERPO} fill="#3a4654" style={{ stroke: '#3a4654' }} />
        {partes.map(([m, d]) => <path key={m} d={d} fill={color(m)} onClick={tocar && (() => tocar(m))} />)}
      </g>)}
    </g>
  )
  return <svg viewBox="0 0 340 404" role="img" aria-label={etiqueta}>{figura(87, FRENTE)}{figura(253, ESPALDA)}</svg>
}
