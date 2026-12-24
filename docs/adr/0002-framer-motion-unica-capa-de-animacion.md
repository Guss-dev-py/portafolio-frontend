# ADR 0002 — framer-motion como única capa de animación, con tokens propios

- **Estado:** aceptada
- **Fecha de la decisión:** original del proyecto (documentada retroactivamente el 2026-07-29)

## Contexto

El sitio necesita animaciones de entrada por scroll, micro-interacciones y (a futuro) gestos con física. Las opciones típicas son GSAP, framer-motion, CSS puro o la View Transition API.

## Decisión

**framer-motion** es la única librería de animación del proyecto, y toda animación se compone desde `src/motion/`:

- `tokens.ts` — duraciones, curvas de easing, configuraciones de spring, staggers, offsets.
- `variants.ts` — variantes reutilizables construidas *desde* los tokens.
- `hooks/useInView.ts`, `hooks/useReducedMotion.ts`.

**Está prohibido hardcodear una duración o una curva en un componente.**

## Fundamento

1. **Una sola librería.** Mezclar GSAP y framer-motion significa dos motores de animación, dos modelos mentales y dos veces el peso.
2. **framer-motion encaja con React.** Es declarativa y basada en estado; GSAP es imperativa y requiere refs y limpieza manual.
3. **Los tokens hacen la coherencia obligatoria en vez de opcional.** Si cada componente elige su duración, el sitio termina con quince timings distintos.
4. **`motion/` es una capa hoja.** No importa de ningún otro módulo del proyecto, así que puede evolucionar sin arrastrar nada.

## Consecuencias

**Positivas:** motion coherente por construcción; un único lugar donde ajustar la personalidad del movimiento; sin conflicto entre motores.

**Negativas:** las recetas y ejemplos basados en GSAP quedan **inaplicables**. Los efectos de scroll muy elaborados (pinning, scrub horizontal) son más trabajosos en framer-motion que en ScrollTrigger.

**Deuda conocida (2026-07-29):** los tokens están casi sin usar. No hay una sola animación de salida (`AnimatePresence`), ni `whileHover`/`whileTap` en todo el proyecto, y `HeroSection` no usa framer-motion en absoluto. Es el objeto de la Fase 2 del plan.

## Alternativas descartadas

- **GSAP + ScrollTrigger** — imperativa, pesada, y duplicaría motores.
- **Solo CSS** — no cubre gestos, interrupción ni física de springs.
- **View Transition API** — ver ADR 0007.

## Actualización (2026-12-16): carga diferida con `LazyMotion`

framer-motion era el 29 % del chunk inicial (motion-dom, framer-motion y motion-utils: unos 266 kB sin comprimir de 925). Ahora la app monta `<LazyMotion features={…} strict>` en `App.tsx` y los componentes usan `m.div` en vez de `motion.div`. El componente `m` es chico y va en la carga inicial; las features de animación (`domMax`, porque el Toast usa `layout`) viven en `src/motion/features.ts` y llegan en un chunk aparte apenas arranca la app.

- Chunk inicial: de 129,3 kB a 101,5 kB con gzip. Las features pesan 27,3 kB y no bloquean el primer render.
- `strict` hace fallar en runtime a cualquier `motion.*` que se cuele, y `vite/__tests__/lazyMotion.test.ts` lo detecta antes: un solo `motion.div` vuelve a meter el paquete entero en la carga inicial.
- Los hooks (`useInView`, `useReducedMotion`) y `AnimatePresence` se siguen importando de `framer-motion`: son livianos y funcionan igual con `m`.

## Actualización (2026-12-24): los despliegues animan `height`

La regla es animar solo `transform` y `opacity`. Los contenidos que se despliegan (`components/Unfold`, variante `unfold`) son la excepción: lo que está debajo tiene que correrse junto con el borde, y con `transform` saltaría de golpe. Cuesta recalcular el layout en cada cuadro, durante 0,45 s y solo cuando alguien toca un botón. Ninguna otra animación puede tocar propiedades de layout.
