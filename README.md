# Portafolio — Frontend

SPA en React + TypeScript + Vite del portfolio de Augusto Freire. Estética de
terminal impresa sobre papel: JetBrains Mono, hairlines, sellos tipográficos.

Este repo contiene **solo el frontend**. El backend, la base y el
`docker-compose.yml` que levanta todo viven en
[portafolio-backend](https://github.com/Guss-dev-py/portafolio-backend).

> **Para levantar el portfolio completo no uses este repo**: cloná
> `portafolio-backend` y corré `./deploy.sh`. Ese script se encarga de traer
> este repo y construir la imagen.

---

## Desarrollo local

Necesita el backend corriendo en `http://localhost:3001`.

```bash
cp .env.example .env    # opcional: sin VITE_API_URL, `vite dev` usa http://localhost:3001
npm install
npm run dev             # → http://localhost:5173
```

```bash
npm run build           # tsc + vite build
npm run lint            # eslint
npx vitest --run        # todos los tests
npx vitest --run src/path/to/file.test.tsx   # un archivo
```

---

## Imagen Docker

Multi-stage, y ese es el punto: `node:20-alpine` compila el `dist/`, y la etapa
final es `nginx-unprivileged:1.27-alpine` que solo sirve estáticos. Node y los
`node_modules` se quedan en la etapa de build y no viajan.

**Imagen final: ~76 MB.**

```bash
docker build --build-arg VITE_API_URL=/api -t portafolio-frontend .
docker run --rm -p 8080:8080 portafolio-frontend
```

Dos cosas a tener en cuenta:

- **`VITE_API_URL` es build-time, no runtime.** Vite lo inlinea en el bundle, así
  que cambiarlo exige reconstruir la imagen. En el stack completo vale `/api`,
  porque nginx proxea al backend desde el mismo origen.
- **El contenedor escucha en 8080 fijo.** Corre como uid 101, que no puede
  bindear puertos <1024. El puerto elegible es el del host, y lo decide el
  compose del repo del backend (`FRONTEND_PORT`); por eso `FRONTEND_PORT=80`
  sigue siendo válido.

`nginx.conf` es una plantilla: el entrypoint de nginx corre `envsubst` sobre ella
y sustituye `${BACKEND_PORT}` antes de arrancar. Además del fallback de SPA para
React Router, resuelve el `X-Robots-Tag` de `/admin` y el cache de assets. Las
cabeceras de seguridad están en `nginx-headers.conf`, iguales a las de `vercel.json`.

---

## Producción en Vercel

Importar el repo en Vercel: detecta Vite solo y `vercel.json` hace lo que en
Docker hace nginx:

- `/api/*` se reenvía a la API en Render (rewrite externo). El navegador ve un
  solo dominio, así que no hay CORS, y las imágenes de `/api/uploads/*` quedan
  en el CDN de Vercel (el backend las marca inmutables).
- `/cv.pdf` sale también de la API, que sirve el CV publicado desde el panel
  ([ADR 0015](https://github.com/Guss-dev-py/portafolio-backend/blob/main/docs/adr/0015-cv-en-la-base-con-historial.md)).
  `public/cv-inicial.pdf` se usa mientras no se subió ninguno.
- Fallback de SPA a `index.html`, `X-Robots-Tag: noindex` en `/admin`, caché de
  un año en `/assets/` (llevan hash) y headers de seguridad, incluida una CSP que
  solo permite scripts propios ([ADR 0014](docs/adr/0014-token-en-localstorage-con-csp.md)).

La URL de Render está en el `destination` de los dos primeros rewrites de
`vercel.json`: si se vuelve a crear el servicio, hay que cambiarla en ambos. La guía completa (Supabase, Render, monitor)
está en el README del backend.

Variable de entorno en Vercel: **`VITE_SITE_URL`**, el dominio público.
`VITE_API_URL` no hace falta: sin ella, un build de producción usa `/api`.

Las visitas se cuentan con Vercel Web Analytics, solo en ese dominio y sin el
panel (`src/components/VisitStats`).

---

## Dominio público (`VITE_SITE_URL`)

El canonical, Open Graph, el JSON-LD, `sitemap.xml`, `robots.txt` y `llms.txt`
llevan el dominio en el HTML/archivo crudo, porque los crawlers de IA no
ejecutan JavaScript y Google puede quedarse con el canonical del HTML crudo.
`vite/siteUrlPlugin.ts` lo escribe en el build:

- `index.html` y las plantillas de `seo/` llevan la marca `__SITE_URL__`.
- Sin variable, el dominio es el de `src/config/siteUrl.ts`.
- Una URL que no sea un origen `https` sin ruta **corta el build**: un canonical
  roto no da ningún error visible, solo deja de indexarse el sitio.

`robots.txt`, `sitemap.xml` y `llms.txt` viven en `seo/` y no en `public/`:
`public/` se copia tal cual, sin pasar por el plugin.

---

## Stack

React 19 · TypeScript · Vite · Framer Motion ·
CSS Modules con tokens de diseño · Vitest + fast-check
