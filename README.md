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
cp .env.example .env    # VITE_API_URL=http://localhost:3001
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
React Router, resuelve el `X-Robots-Tag` de `/admin` y el cache de assets.

---

## Stack

React 19 · TypeScript · Vite · Framer Motion · Three.js (partículas del fondo) ·
CSS Modules con tokens de diseño · Vitest + fast-check
