# Architecture Decision Records — frontend

Decisiones de arquitectura del portfolio que viven en este repo (la SPA). Las de la API, la base y el despliegue están en [portafolio-backend/docs/adr](https://github.com/Guss-dev-py/portafolio-backend/tree/main/docs/adr); la numeración es una sola para los dos repos. El despliegue en Vercel está decidido en el [0013](https://github.com/Guss-dev-py/portafolio-backend/blob/main/docs/adr/0013-produccion-vercel-render-supabase.md).

Se escribieron entre el 2026-07-29 y el 2026-07-30, cuando el proyecto era un monorepo: donde un ADR dice `frontend/src/…`, hoy es `src/…` en la raíz de este repo.

| # | Decisión | Estado |
|---|---|---|
| [0001](0001-css-modules-sobre-tailwind.md) | CSS Modules y tokens CSS, no Tailwind | aceptada |
| [0002](0002-framer-motion-unica-capa-de-animacion.md) | framer-motion como única capa de animación, con tokens propios | aceptada |
| [0003](0003-tres-temas-independientes.md) | Tres temas independientes, con el admin aislado del público | aceptada |
| [0007](0007-react-19-estable-sin-canary.md) | React 19 estable; no se adopta el `<ViewTransition>` de React | aceptada, con condición de reevaluación |
| [0008](0008-estado-de-pagina-por-contexto.md) | Estado de página en un provider por contexto, no en props | aceptada |
| [0009](0009-code-splitting-en-el-limite-del-admin.md) | El code splitting corta en el límite del admin | aceptada |
| [0010](0010-app-shell-para-crawlers-sin-javascript.md) | Un app shell en el HTML para los crawlers que no ejecutan JavaScript | aceptada, con revisión declarada |
| [0011](0011-targets-tactiles-en-una-tabla-densa.md) | Los targets crecen sin aflojar la densidad de la tabla | aceptada, con revisión declarada |
| [0014](0014-token-en-localstorage-con-csp.md) | El token del panel sigue en `localStorage`, con una CSP estricta | aceptada, con condición de reevaluación |

## Cómo agregar uno

Numeración correlativa **compartida entre los dos repos** (el número siguiente es el más alto de cualquiera de los dos más uno), y siempre estas cuatro secciones: **Contexto** (qué fuerzas había en juego), **Decisión** (qué se hizo), **Fundamento** (por qué) y **Consecuencias** (lo bueno **y lo malo** — un ADR sin costos declarados no sirve). Sumar *Alternativas descartadas* cuando la opción rechazada sea la que un lector esperaría ver.

Escribir un ADR cuando la decisión sea **cara de revertir** o cuando alguien razonable, al leer el código, podría pensar que es un error.
