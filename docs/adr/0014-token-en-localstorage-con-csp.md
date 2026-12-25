# ADR 0014 — El token del panel sigue en `localStorage`, con una CSP estricta

- **Estado:** aceptada, con condición de reevaluación
- **Fecha de la decisión:** 2026-12-23

## Contexto

El panel guarda el JWT de la sesión en `localStorage`. Cualquier script que corra en la página puede leerlo, así que un XSS alcanza para llevarse la sesión. Hasta esta fecha el HTML salía sin `Content-Security-Policy`: nada limitaba qué scripts podían correr ni a dónde podían mandar datos.

La alternativa habitual es una cookie `HttpOnly`, que JavaScript no puede leer.

## Decisión

1. El token se queda en `localStorage`.
2. Todas las respuestas llevan una CSP con `script-src 'self'` y `connect-src 'self'`, sin `'unsafe-inline'` ni dominios externos en scripts. Se define en `vercel.json` (producción) y en `nginx-headers.conf` (Docker).
3. `vite/__tests__/securityHeaders.test.ts` comprueba que las dos copias sean iguales, que no aparezcan scripts en línea y que ningún bloque de nginx pierda las cabeceras.

## Fundamento

1. **La CSP corta el ataque antes.** Sin scripts en línea ni de terceros, un texto malicioso guardado en la base no llega a ejecutarse; y si algo se ejecutara, `connect-src 'self'` le impide mandar el token afuera por `fetch`. La cookie protege el token pero no evita que ese script use la sesión abierta.
2. **La cookie no es gratis.** Suma protección contra CSRF, un endpoint de cierre de sesión y otra forma de renovar el token, para un panel con una sola persona.
3. **La superficie es chica.** React escapa todo lo que viene de la API, no hay `dangerouslySetInnerHTML` y no se cargan scripts de terceros.

## Consecuencias

- Agregar un widget o un script de otro dominio exige tocar la CSP en los dos archivos, a propósito. Lo que se sirva desde el dominio propio pasa sin tocarla (ver la revisión del 2026-12-25).
- `style-src` sí lleva `'unsafe-inline'`: `404.html` trae sus estilos adentro para no depender de ningún archivo.
- `img-src` acepta cualquier `https:` porque la imagen de un proyecto puede ser una URL externa. Es la vía que queda abierta para sacar datos.
- El build tiene que hablar con la API en su mismo dominio (`/api`). Con un `VITE_API_URL` de otro dominio, el navegador bloquea los pedidos hasta sumarlo a `connect-src`.
- Un robo del token por fuera del navegador (una extensión, el equipo sin bloquear) sigue siendo posible.

**Reevaluar** si el panel pasa a tener más de una persona o si hace falta cargar un script de terceros.

## Revisión del 2026-12-25: estadísticas de visitas

Se suma Vercel Web Analytics. Su script lo escribe Vercel, pero sale de `/_vercel/insights/` en el mismo dominio, así que `script-src 'self'` lo deja pasar sin cambios.

La decisión se mantiene:

- Vercel ya entrega todo el JavaScript del sitio: el script no suma a nadie nuevo en quien confiar.
- `VisitStats` se monta solo en el sitio público. El panel se abre con una carga nueva de la página, sin el script.
- Queda un caso: volver al sitio desde el login y tocar «atrás» llega al panel sin recargar, con el script presente. Podría leer el token; `skipAdmin` solo evita que esas pantallas se cuenten.
