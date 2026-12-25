import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import tailwindcss from '@tailwindcss/vite'

/** Origem (esquema + host + porta) da API, usada para liberar o connect-src. */
function apiOrigin(value: string | undefined): string {
  try {
    return new URL(value?.trim() || 'http://localhost:8000').origin
  } catch {
    return 'http://localhost:8000'
  }
}

/**
 * Content-Security-Policy gerada no build, com a origem real da API (VITE_API_URL).
 *
 * O GitHub Pages não permite definir headers HTTP, então a política vai em <meta>. O <meta>
 * ignora `frame-ancestors`, por isso essa diretiva não é usada.
 *
 * O build do Vite não gera scripts nem estilos inline, então `script-src` e `style-src`
 * ficam em 'self'. Só roda no `vite build`: o servidor de desenvolvimento precisa de HMR.
 */
function contentSecurityPolicy(api: string): Plugin {
  const directives = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src 'self' ${api}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ]
  const policy = directives.join('; ')

  return {
    name: 'ocean-csp',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: () => [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: policy },
          injectTo: 'head-prepend',
        },
      ],
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    base: '/ocean-frontend/',
    plugins: [
      react(),
      tailwindcss(),
      contentSecurityPolicy(apiOrigin(env.VITE_API_URL || process.env.VITE_API_URL)),
    ],
  }
})
