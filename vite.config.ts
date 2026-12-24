import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { appShellPlugin } from './vite/appShellPlugin'
import { siteUrlPlugin } from './vite/siteUrlPlugin'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // VITE_SITE_URL: dominio público (canonical, OG, sitemap). Ver vite/siteUrlPlugin.ts.
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const api = (env.VITE_API_URL ?? '').replace(/\/api\/?$/, '') || 'http://localhost:3001'
  return {
    // En producción lo reenvían vercel.json y nginx.conf.
    server: {
      proxy: {
        '/cv.pdf': { target: api, rewrite: () => '/api/cv' },
      },
    },
    plugins: [
      react(),
      appShellPlugin(),
      siteUrlPlugin({
        siteUrl: env.VITE_SITE_URL,
        templatesDir: fileURLToPath(new URL('./seo', import.meta.url)),
      }),
    ],
  }
})
