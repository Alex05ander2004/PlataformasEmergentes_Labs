import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'
import path from 'node:path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    babel({
      presets: [reactCompilerPreset()],
      plugins: [
        ['@babel/plugin-proposal-decorators', { legacy: true }],
        ['@babel/plugin-proposal-class-properties', { loose: true }]
      ]
    }),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'icons/*.png'],
      manifest: {
        name: 'Ánimo — diario de estado de ánimo',
        short_name: 'Ánimo',
        description:
          'Diario de estado de ánimo y ejercicios de respiración guiada. Funciona sin conexión y guarda todo en el dispositivo.',
        lang: 'es',
        dir: 'ltr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f8fafc',
        theme_color: '#f8fafc',
        categories: ['health', 'lifestyle'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        // El binario de sql.js pesa más que el umbral por defecto y tiene que
        // entrar en la precarga: sin él la aplicación no abre la base sin red.
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,wasm}'],
        cleanupOutdatedCaches: true,
        // Estrategia «cache-first» pura: no hay peticiones a terceros que
        // atender, así que todo se sirve de la precarga.
        navigateFallback: 'index.html'
      },
      devOptions: {
        enabled: false
      }
    })
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, './src')
    }
  },
  build: {
    rollupOptions: {
      output: {
        advancedChunks: {
          groups: [
            {
              // sql.js y TypeORM son grandes y cambian poco: en su propio
              // trozo sobreviven a los despliegues sin invalidar el resto
              // de la caché del service worker.
              name: 'database',
              test: /node_modules[\\/](sql\.js|typeorm|localforage)[\\/]/
            }
          ]
        }
      }
    }
  }
})
