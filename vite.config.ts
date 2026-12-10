import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './', // rutas relativas: funciona en un dominio, subdominio o subcarpeta
  build: { outDir: 'docs' }, // GitHub Pages puede publicar esta carpeta
  plugins: [
    react(),
    VitePWA({
      // La versión nueva se activa sola y se ve al abrir la app otra vez; nunca recarga a mitad de un entrenamiento
      registerType: 'autoUpdate',
      injectRegister: 'script',
      includeAssets: ['icono-180.png', 'icono.svg'],
      workbox: { skipWaiting: true, clientsClaim: true, globPatterns: ['**/*.{js,css,html,woff2,png,svg}'] },
      manifest: {
        name: 'Carga', short_name: 'Carga', lang: 'es', description: 'Registro personal de gimnasio y alimentación',
        start_url: './', scope: './', display: 'standalone',
        background_color: '#10151c', theme_color: '#10151c',
        icons: [
          { src: 'icono-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icono-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
