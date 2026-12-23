# Etapa 1: build
# El build context es la raíz de este repo.
FROM node:20-alpine AS builder
WORKDIR /app

# Las dependencias se copian antes que el código: mientras el package-lock no
# cambie, Docker reusa la capa del npm ci y el build no vuelve a instalar nada.
COPY package*.json ./
RUN npm ci

COPY . .

# Inyectar la URL de la API como build arg
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL
# Dominio público para canonical, OG y sitemap. Vacío = el default de src/config/siteUrl.ts.
ARG VITE_SITE_URL=
ENV VITE_SITE_URL=$VITE_SITE_URL

RUN npm run build

# Etapa 2: servidor estático con nginx
#
# Acá está el punto de la imagen multi-stage: node y los node_modules (cientos
# de MB) se quedan en la etapa `builder` y NO viajan. Lo único que cruza es el
# dist/ compilado. Imagen final: ~76 MB en vez de ~500 MB.
#
# La imagen `unprivileged` corre el master Y los workers como uid 101. La
# oficial arranca el master como root (solo para poder bindear puertos <1024) y
# recién los workers bajan a 101.
#
# Como uid 101 no puede bindear puertos privilegiados, el contenedor escucha
# SIEMPRE en 8080 y el puerto del host se elige aparte, en el compose
# (FRONTEND_PORT). Eso además desacopla las dos cosas: FRONTEND_PORT=80 sigue
# funcionando, porque quien bindea el 80 del host es el daemon de Docker.
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runner

COPY --from=builder /app/dist /usr/share/nginx/html

# Plantilla de nginx: el entrypoint oficial corre envsubst sobre los .template
# de /etc/nginx/templates antes de arrancar. Acá se sustituye ${BACKEND_PORT}.
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY nginx-headers.conf /etc/nginx/snippets/headers.conf

# Puerto del backend al que apunta el proxy_pass — se sobreescribe desde el compose
ENV BACKEND_PORT=3001

EXPOSE 8080

# busybox wget viene en la base alpine. `--spider` no descarga el body.
HEALTHCHECK --interval=15s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:8080/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
