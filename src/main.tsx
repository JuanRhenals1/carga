import { createRoot } from 'react-dom/client'
import App from './App'
import './estilos.css'

navigator.storage?.persist?.().catch(() => {}) // pide al navegador que no borre los datos
createRoot(document.getElementById('root')!).render(<App />)
