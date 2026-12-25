# Sigua Online: que la encuentren en Google y que el dueño inscriba su negocio

Estado: aprobado por Jorge el 23 de diciembre de 2026. Rama de integración: `sigua-seo-inscripcion`.

## Qué y para quién

- **Cliente final**: busca "restaurantes en Siguatepeque" en Google, llega a una categoría o a una ficha, y llama o escribe al negocio.
- **Dueño de PYME**: registra su negocio gratis o reclama la ficha que ya existe.
- **Operador (Jorge)**: recibe solicitudes y reclamos en la bandeja y por correo.

## Criterios de aceptación

### Google

1. `/sitemap.xml` en el host del directorio responde 200 con home, inscripción, `/mercado-san-pablo`, las categorías con al menos un negocio activo y las fichas activas. Todas las URL son absolutas. `lastmod` sale de `updated_at`, no de la fecha de hoy; una página sin fecha real no lleva `lastmod`.
2. `/robots.txt` del directorio apunta al sitemap con URL absoluta.
3. Con `NEXT_PUBLIC_MERCADO_SITE_URL=https://sigua-online.com`, `sigua-online.humanosisu.net/x` responde 301 a `https://sigua-online.com/x` sin tocar código. Con la variable de hoy, ese host responde 200 y no redirige. `/api/*` nunca redirige.
4. Todo `/app/*` y `/auth/*` del directorio responde con `X-Robots-Tag: noindex`, y `robots.txt` deja que Google lo lea. Si se bloquea el rastreo, Google no ve el `noindex`.
5. `/categoria/<slug>` existe para cada categoría menos "otros", con título, descripción, H1 y canonical propios. Sin negocios activos responde 200 con `noindex` y el CTA de inscripción. Un slug desconocido da 404. `/?categoria=x` lleva a `/categoria/<slug>`.
6. Cada ficha activa tiene `title` y `description` únicos, con el rubro y "Siguatepeque".
7. El JSON-LD de una ficha incluye solo lo que la ficha tiene. Un negocio fuera del mercado no menciona San Pablo ni usa sus coordenadas. "Lun–Vie 7:30–18:00, Sáb 7:30–16:00" produce dos tramos y el domingo no aparece.
8. Lighthouse SEO móvil ≥ 95 en la home, en una categoría y en una ficha.

### Dueño

9. "Registra tu negocio gratis" se ve sin abrir menús en el header a 375 px y a 1280 px, y al final de la home, las categorías y las fichas.
10. Una ficha no reclamada muestra "¿Es tu negocio? Actualiza tus datos" y abre `/inscripcion?negocio=<slug>` con el nombre ya puesto. También ofrece pedir que la quiten, por WhatsApp a soporte.
11. La comparación de planes dice solo lo que hace el código: los dos tienen ficha propia y botón de contacto; Destacado sale antes que los Básicos en la lista, por un año.
12. La página dice que no hay cobro en línea y que el pago del Destacado se coordina por WhatsApp.
13. El formulario pide "Dirección o ubicación", no "puesto o pasillo". Cada campo tiene label, los errores salen junto al campo y el foco va al primero que falla.
14. Al enviar, el dueño ve los pasos que siguen. Sin plazo decidido por Jorge, la página no promete fecha.
15. La solicitud queda en `mercado_vendor_applications` y dispara el correo de aviso. Si es un reclamo, la bandeja y el correo nombran la ficha reclamada.
16. Un reclamo nunca cambia la ficha por sí solo: solo el operador lo aprueba, y al hacerlo la ficha deja de estar "no reclamada".

### Datos

17. Sin horario, la ficha no muestra horario. Sin WhatsApp, muestra "Llamar" y nunca manda al número de soporte. Sin formas de pago confirmadas, no muestra esa sección.
18. Las 5 fichas de muestra entran como Básico y no reclamadas, cada dato con fuente y fecha. Correr el seed dos veces deja 5. Un solo comando las borra y no toca otras, ni las que un dueño ya reclamó.
19. `anon` no puede leer las fuentes, el correo del dueño ni las solicitudes.

## Fuera de alcance

- Cobro en línea, insignia pública para Destacado y apagado automático al vencer.
- Webycitas, dominios de clientes, Planilla, login y sesiones.
- Rediseño de la home o de `/mercado-san-pablo`.

## Migración (se aplica a la base remota solo con ok de Jorge)

Agrega columnas o afloja reglas, así que el código que hoy está en producción sigue funcionando. Va **antes** del deploy: el código nuevo lee columnas nuevas y sin ellas el build falla, así que sigue publicada la versión anterior.

- `mercado_vendors`: `address`, `phone`, `latitude`, `longitude`, `is_unclaimed` (con permiso de lectura para `anon`) y `data_sources` (sin permiso para `anon`). `whatsapp` pasa a opcional, `payment_methods` puede ir vacío, y se suman las categorías `ferreteria`, `salud`, `belleza` y `hospedaje`.
- `mercado_vendor_applications`: `claim_vendor_id`, y `stall_number` acepta hasta 120 caracteres.

## Tareas

Ningún archivo aparece en dos tareas de la misma ola.

### Ola 1: base, en serie, en la rama de integración

- Migración, `lib/mercado/{schema,vendors-db,categories,category-icons,paths,stall-status,revalidate,sitemap}.ts`, seed y su comando, `tests/fixtures/vendors.ts`, `tests/mercado-{schema,vendors-db}.test.ts` y `package.json`.
- Deja creados y registrados los tests nuevos (`mercado-sitemap`, `mercado-categories`, `mercado-listing`, `mercado-claim`), para que nadie más toque `package.json`.
- Ajusta lo mínimo en otros archivos para que compile.
- Comprueba si `res.revalidate` llega a `/sigua/*`. Parece purgar las rutas de Webycitas, y entonces un cambio del operador tarda hasta 60 s en verse.

### Ola 2: cinco agentes, cada uno en su worktree

| Tarea | Archivos | Modelo | Criterios |
| --- | --- | --- | --- |
| A. Hosts e indexación | `lib/hosts.ts`, `middleware.ts`, `pages/sigua/sitemap.xml.tsx`, `public/sigua-robots.txt`, `.env.example`, `README.md`, `tests/hosts.test.ts`, `tests/mercado-sitemap.test.ts` | Sonnet | 1 a 4 |
| B. Ficha y JSON-LD | `VendorLanding`, `VendorCard`, `VendorWhatsAppButton`, `ClaimListingCta` (nuevo), `lib/mercado/{jsonld,meta,buy-flow,whatsapp}.ts`, `pages/sigua/negocios/[slug].tsx`, `tests/mercado-jsonld.test.ts`, `tests/mercado-listing.test.ts` | Sonnet | 6, 7, 10, 17 |
| C. Categorías, home y CTA | `pages/sigua/categoria/[slug].tsx`, `pages/sigua/index.tsx`, `MercadoPublicShell`, `MercadoFooter`, `InscriptionCta`, `lib/mercado/home.ts`, `lib/mercado/category-meta.ts` (nuevo), `mercado.module.css`, `tests/mercado-public-shell.test.ts`, `tests/mercado-categories.test.ts` | Sonnet | 5, 9 |
| D. Inscripción pública | `InscriptionForm`, `PlanComparison` (nuevo), `pages/sigua/inscripcion.tsx`, `pages/api/sigua/mercado/inscriptions.ts`, `lib/mercado/inscription-{schema,email}.ts`, `tests/mercado-inscription.test.ts` | Opus | 10 a 15 |
| E. Panel del operador | `pages/api/sigua/admin/mercado/{applications,vendors}.ts`, `pages/sigua/app/mercado/{solicitudes,fichas/*}.tsx`, `VendorForm`, `tests/mercado-claim.test.ts` | Opus | 15, 16, 17 |

D y E van en Opus porque tocan un endpoint público y permisos de operador.

Corren máximo 3 a la vez (primero A, B y D; luego C y E): la máquina tiene 16 GB de RAM y 14 GB libres de disco, y Supabase local ya ocupa parte.

### Ola 3: integración y review

1. Juntar las cinco ramas en `refs/heads/sigua-seo-inscripcion` (local, sin push).
2. Typecheck, tests, `next build` y recorrido de los 19 criterios a 1280 y 375 px.
3. Lighthouse, validación del JSON-LD y revisión del sitemap.
4. `/code-review high` y `/security-review` con contexto fresco. Lo que salga vuelve a la tarea afectada.

## Verificación

- Todo corre contra Supabase **local** (Docker). El `.env.local` del repo apunta a la base real: probar ahí el formulario crearía solicitudes de verdad.
- Los correos no salen en local. Se revisa el HTML generado, y el envío real queda por probar después del deploy.
- Máximo 3 intentos por fallo; después, el agente para y reporta el error exacto.

## Prohibido para los agentes

Push, PR, merge, migraciones remotas, deploy, cambios en Railway o DNS y recursos pagos.
