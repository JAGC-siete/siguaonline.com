# Webycitas + Sigua Online

Una sola app Next.js con dos productos. El host decide cuál se muestra:

- **Webycitas**: lead magnet + motor de maquetas + suite del dueño. El dueño de cada site es `leads.id` (`sites.lead_id`).
- **Sigua Online**: directorio de negocios de Siguatepeque. Registro básico gratis; inscripción destacada L. 1,500 al año. Antes vivía en el repo `mercado-sigua`, archivado desde el 22 de diciembre de 2026.

No hay `company_id`, companies, planilla ni SuperAdmin de RRHH. `humanosisu.net` queda para Planilla (`/app/admin`) y no comparte sesión con esta app.

## Hosts

| Host | Producto | Notas |
| --- | --- | --- |
| `webycitas.humanosisu.net` (y el dominio de Railway, `localhost`) | Webycitas | Magnet en `/`, operador en `/admin`, dueño en `/app` |
| `sigua-online.humanosisu.net` | Directorio | Host canónico hoy (`NEXT_PUBLIC_MERCADO_SITE_URL=https://sigua-online.humanosisu.net`). Cuando el canónico pase a `sigua-online.com`, 301 allá salvo `/api/*` |
| `mercado.humanosisu.net` | Directorio | Host viejo: 301 al canónico salvo `/api/*`. Al 24 de diciembre de 2026 no tiene registro DNS: hay que crear el CNAME y agregar el dominio en Railway para que redirija |
| `sigua-online.com`, `www.sigua-online.com` | Directorio | Todavía sin DNS. `sigua-online.com` será el canónico; `www.` hace 301 |
| `sigua.localhost` | Directorio en local | `http://sigua.localhost:3000` |

Cómo funciona: `middleware.ts` llama a `routeForHost` (`lib/hosts.ts`).

- En un host del directorio reescribe cada ruta a `pages/sigua/*` y cada API a `pages/api/sigua/*`. La URL pública nunca lleva `/sigua`; si alguien la escribe, 301 a la ruta limpia.
- En cualquier otro host, `/sigua/*` y `/api/sigua/*` dan 404, y las rutas de la copia vieja del directorio (`/mercadosanpablosigua*`, `/mercado*`, `/app/mercado/*`) van con 301 al directorio. Sin `NEXT_PUBLIC_MERCADO_SITE_URL` dan 404.
- `router.pathname` del directorio sí trae `/sigua`: para comparar rutas usa `stripSiguaPrefix` (`lib/mercado/paths.ts`).
- Cookies por host (sin `Domain=`): el directorio y Webycitas nunca comparten cookie de sesión.

Corte hecho el 22 de diciembre de 2026: este servicio pasó a atender el directorio, y el servicio `mercado-sigua` quedó sin despliegue (su repo está archivado). Falta `sigua-online.com`.

Para pasar a `sigua-online.com`:

1. Conecta el DNS y agrega `sigua-online.com` y `www.sigua-online.com` como custom domains (ver Railway). Deja `sigua-online.humanosisu.net` en Railway para que siga redirigiendo.
2. Cambia `NEXT_PUBLIC_MERCADO_SITE_URL` a `https://sigua-online.com`.
3. Haz un nuevo deploy (es build ARG).
4. En Supabase Auth, agrega `https://sigua-online.com/auth/update-password**` a la Redirect Allow List.
5. En Search Console, da de alta el dominio nuevo y envía `https://sigua-online.com/sitemap.xml`.

Negocios de muestra: `npm run seed:directory` agrega cinco fichas y `npm run seed:directory -- --delete` las borra. Fuera de localhost exige además `-- --remote`.

Orden en producción: migración, deploy y al final las fichas de muestra. El código anterior no entiende una ficha sin WhatsApp (mostraría el número de soporte), así que bórralas antes de volver a un deploy viejo.

### GTM: dos productos, un solo puente

| Producto | Host | Funnel | Precio |
| --- | --- | --- | --- |
| **Webycitas** | `webycitas.humanosisu.net` | Magnet → lead → site `/p/[slug]` → suite owner | Página L. 375/mes, cada módulo + L. 250, todo incluido L. 1,250; el año vale 10 meses (`WEBYCITAS_PRICES`) |
| **Sigua Online** | `sigua-online.com` (hoy `sigua-online.humanosisu.net`) | Directorio de negocios de Siguatepeque | Inscripción básica gratis · destacada L. 1,500/año |

Comparten app y base de datos (Supabase `webycitas`). Antes cada producto tenía su base y la regla era no cruzar nada; desde el 29 de diciembre de 2026 hay un puente, y solo uno:

| Qué | Cómo |
| --- | --- |
| Ficha ↔ página | `mercado_vendors.site_id` → `sites.id` (índice único: una ficha por site). La crea un `super_admin` desde la página publicada: en Sigua Online con «¿Ya es cliente de Webycitas?» en Nueva ficha, o desde `/admin/sites`. |
| Quién escribe el puente | Solo el servidor: lee el site y guarda `site_id` y `website_url` (https). El body del formulario no puede ponerlos. `anon` solo lee `website_url`; nadie más tiene UPDATE. |
| Qué se copia | Lo que la página ya muestra al público (nombre, lema, WhatsApp, teléfono, logo https, dirección, horario). Del lead, nada: ni correo, ni teléfono, ni nombre del dueño. |
| Actualizar | «Traer datos de su página» en la ficha, a mano. Cada guardado recalcula `website_url`. |

Lo que sigue separado:

- Tablas: fuera del puente, `mercado_*` no son `sites`/`leads`. Una ficha no crea un lead y un lead no crea una ficha solo.
- Sesiones: cookies por host, cada producto con su login (ver Login).
- Ads y píxeles: los del magnet no apuntan al directorio, ni al revés.
- Precios: el Destacado se vende en Sigua Online y los planes de Webycitas en Webycitas.
- CTAs: Sigua Online → Webycitas solo con el CTA para dueños (`?ref=sigua-online`) y «Ver su página web» en cada ficha.

Atribución: `/?ref=` acepta solo los valores de `WEBYCITAS_LEAD_REFS` (`lib/magnet/demo-local.ts`); cualquier otro se ignora. El valor se guarda en `leads.source` (por defecto `webycitas`) y `/admin` muestra el origen de cada lead y cuántos vienen de sigua-online.com.

## Login

Un solo login (`lib/auth/*`) para los dos hosts: misma tabla `site_user_profiles`, mismo Supabase Auth, misma sesión (`user_sessions` con token, TTL 12 h, inactividad 90 min). `createLoginHandler(product)` (`lib/auth/login-handler.ts`) atiende `POST /api/auth/login` en cada host; cada host tiene su página de login y su cookie.

| Producto | Roles que entran (`PRODUCT_ROLES`) | Requisito | Llega a |
| --- | --- | --- | --- |
| Webycitas | `super_admin`, `owner` | owner: un lead no rechazado (`leads.auth_user_id`, claim por correo) | `/admin` / `/app` |
| Directorio | `super_admin`, `vendor` | vendor: una ficha activa (`mercado_vendors.auth_user_id`, claim por `contact_email`) | `/app/mercado` / `/app` |

- Cada cuenta tiene un solo rol: el mismo correo no puede ser dueño en Webycitas y en el directorio a la vez. Invitar en el directorio un correo que ya es `owner` o `super_admin` responde 409 y no cambia su rol.
- Las APIs de operador de los dos productos usan `requireSuperAdmin(req, res, action, resource)`: piden el token de sesión (`opsFetch` lo manda) y quedan en `audit_logs` con `resource` `ops` o `mercado`.
- Páginas del directorio: `lib/mercado/page-auth.ts`. URL del sitio y remitente del directorio: `lib/mercado/site.ts` y `lib/mercado/resend-from.ts`.

## Contrato: host de Webycitas

| Ruta | Qué hace |
| --- | --- |
| `/` | Magnet (antes `/webycitas`) |
| `POST /api/leads` | Inserta `leads` y publica `sites` |
| `/p/[slug]` | Render público (anon + GRANT por columna) |
| `POST /api/inquiries` | Formulario de la maqueta → `site_inquiries` |
| `/app/login` | Login unificado (super_admin + owner) |
| `/app/forgot-password` | Recuperación de contraseña |
| `/auth/update-password` | Alta/cambio de password (invite o recovery) |
| `/app` | Dashboard del owner (citas hoy, alertas, accesos rápidos) |
| `/app/reservas` | Agenda día/semana, citas manuales, bloqueos |
| `/app/reservas/equipo` | Staff, horarios y servicios |
| `/app/sitio` | Mini CMS: servicios, negocio, galería, publicar |
| `/app/clientes` | Mini CRM (servicio `crm`): alta, notas y export CSV |
| `/app/inventario` | Productos y saldo. El saldo cambia con movimientos, no editando la celda |
| `/app/ventas` | Ventas del día (descuenta inventario; anular devuelve). Módulo `inventario` |
| `/app/contabilidad` | Plan de cuentas, asientos (`/asientos`, `/asientos/[id]`), `/cuentas` y `/reportes` |
| `/app/landings` | Editor de páginas (`/[id]/edit`). Solo `super_admin` |
| `/admin/login` | 301 → `/app/login?redirect=/admin` |
| `/admin` | Leads + métricas (`received` / `reviewed` / `rejected`). Solo `super_admin` |
| `/admin/sites` | Sites y enlace a `/p/[slug]`. Un site publicado se lista en Sigua Online con «Publicar en Sigua Online» (`mercado_vendors.site_id`, una ficha por site) |
| `/admin/inquiries` | Consultas de los sites |
| `/admin/users` | Operadores `super_admin` (activar/desactivar) |

301: `/webycitas` y `/demo-local` → `/`.

### Módulos del dueño

Lo que ve cada dueño sale de `leads.services` (`lib/suite/modules.ts`): el sidebar, el guard del servidor y la UI leen de ahí.

| Servicio | Módulo | Precio (`WEBYCITAS_MODULE_PRICES`) |
| --- | --- | --- |
| `landing` | `/app/sitio` | L. 375/mes |
| `booking` | `/app/reservas` | + L. 250/mes |
| `inventory` | `/app/inventario`, `/app/ventas` | + L. 250/mes |
| `accounting` | `/app/contabilidad` | + L. 250/mes |
| `crm` | `/app/clientes` | + L. 250/mes |

La migración `crm_service` sumó `crm` a todo lead que ya tenía `booking`, para que no perdiera Clientes.

No hay cobro dentro de la app. Para activar un módulo, el dueño escribe por WhatsApp (`lib/suite/upgrade.ts`) y un operador actualiza `leads.services`.

## Contrato: host del directorio

Rutas públicas (el archivo vive en `pages/sigua/<ruta>`, la API en `pages/api/sigua/<ruta>`):

| Ruta | Qué hace |
| --- | --- |
| `/` | Directorio de negocios |
| `/inscripcion` | Inscripción → `mercado_vendor_applications` |
| `/categoria/[slug]` | Negocios de una categoría (`/categoria/restaurantes`). Sin negocios responde 200 con `noindex`. `/?categoria=x` lleva aquí |
| `/negocios/[slug]` | Ficha de negocio |
| `/mercado-san-pablo` | Página del Mercado Municipal San Pablo (visita física) |
| `/app/login` | Login del directorio (super_admin + vendor) |
| `/app/forgot-password` | Recuperación de contraseña |
| `/auth/update-password` | Set/reset password (invite / recovery) |
| `/app` | Home del dueño del negocio |
| `/app/mercado` | Home operador (stats) |
| `/app/mercado/fichas` | Admin de fichas (`/nueva`, `/[id]`) |
| `/app/mercado/solicitudes` | Bandeja de inscripciones |
| `/app/mercado/configuracion` | Cierre forzado, horario, WhatsApp soporte |
| `/app/mercado/login` | 301 → `/app/login?redirect=/app/mercado` |
| `POST /api/auth/login` | Login (rate limit, role gate, claim vendor) |
| `POST /api/mercado/inscriptions` | Alta pública de solicitud, con hasta 4 fotos JPEG que el navegador ya redujo |
| `/api/admin/mercado/*` | APIs de operador (JWT `super_admin`, service role). `application-photo` copia una foto de la solicitud al bucket público |
| `/robots.txt` | Lo genera `middleware.ts`: bloquea `/api/` y anuncia el sitemap con URL absoluta. `/app/*` y `/auth/*` se pueden rastrear, pero responden `X-Robots-Tag: noindex` |
| `/sitemap.xml` | Home, inscripción, `/mercado-san-pablo`, categorías con negocios y fichas activas. 503 si la base falla |

301 de la marca anterior (un solo salto):

| Antes | Ahora |
| --- | --- |
| `/mercadosanpablosigua`, `/mercado` | `/` |
| `/mercadosanpablosigua/inscripcion`, `/mercado/inscripcion` | `/inscripcion` |
| `/mercadosanpablosigua/[slug]`, `/mercado/[slug]` | `/negocios/[slug]` |
| `/mercadosanpablosiguav2` | `/mercado-san-pablo` |

Los archivos de `/mercado/*.png` no se redirigen: también los usan las plantillas de Webycitas (`lib/landings/retail-visit.ts`).

RLS: `anon` lee fichas `status='active'` (GRANT por columna). El dueño autenticado lee y actualiza su ficha vía `current_vendor_id()`. `mercado_vendor_applications` no tiene policy pública: insert solo service role. Storage: bucket `mercado-san-pablo`, lectura pública, escritura service role. Las fotos de las solicitudes van a `mercado-solicitudes`, un bucket privado: solo las ve el operador, con enlaces firmados de una hora, hasta que las usa en una ficha.

## Destinos (aislados de Planilla)

- GitHub: https://github.com/JAGC-siete/siguaonline.com (antes `JAGC-siete/webycitas`; GitHub redirige el nombre viejo)
- Supabase: proyecto `cthzofskbfpcgapdauac` (us-east-2; en el panel se llama "sigua-online.com"). Tiene las tablas de los dos productos y también las `profe_*` de Profe App.
- Railway: project `handsome-forgiveness` (`d41dc0fb-8441-457b-8f83-77b7ffdd1416`), servicio `webycitas`, URL https://webycitas-production.up.railway.app

El Postgres que Railway añadió en ese project **no se usa**. La app habla solo con Supabase.

Migraciones: `supabase/migrations` reconstruye la base de los dos productos. Las del directorio (`20260930221500_user_profiles_sessions_vendors_auth`, `20261001043215_superadmin_pareto_suite`) vienen de `mercado-sigua` con su fecha original: en producción se aplicaron a mano y no figuran en el historial de Supabase (tampoco `perfumeria_template` ni `rename_user_profiles_to_site_user_profiles`). Las funciones de sesión que crea la del directorio las borra después `p0_ops_hardening`; los dos productos usan las de Webycitas, con token. `20261123190000_site_user_profiles_vendor_role` agrega el rol `vendor` (aplicada en producción el 26 de noviembre de 2026). `20261226180000_mercado_application_details` va antes del deploy que la usa: sin ella fallan la inscripción y la bandeja de solicitudes. `20261229200237_leads_email_optional` (aplicada en producción el 29 de diciembre de 2026) deja `leads.email` opcional para el formulario nuevo de la home.

## Arranque

1. Las migraciones de `supabase/migrations` van al proyecto Supabase `cthzofskbfpcgapdauac`. No a Planilla.
2. Copiar `.env.example` → `.env.local`. Llenar URL/keys de **ese** proyecto, no las de Planilla.
3. Seed one-shot del primer `super_admin` (env, nunca en el repo):
   `WEBYCITAS_SUPERADMIN_EMAIL` + `WEBYCITAS_SUPERADMIN_PASSWORD` (o el trio viejo `WEBYCITAS_ADMIN_*` solo para el corte).
   `npm run seed:super-admin`
4. En Supabase Auth → URL configuration: Site URL `https://webycitas.humanosisu.net` (nunca localhost). Redirect Allow List con `https://webycitas.humanosisu.net/auth/update-password**` y la misma ruta en el host del directorio. En Railway, `NEXT_PUBLIC_SITE_URL` debe ser la URL pública de Webycitas y `NEXT_PUBLIC_MERCADO_SITE_URL` la del directorio.
5. En Supabase Auth → Password security: activar **Leaked password protection** (HaveIBeenPwned) en el proyecto `cthzofskbfpcgapdauac`.
6. `npm install && npm test && npm run dev`. Webycitas en `http://localhost:3000`, directorio en `http://sigua.localhost:3000`.
7. Tras verificar login JWT, borrar `WEBYCITAS_ADMIN_EMAIL` / `WEBYCITAS_ADMIN_PASSWORD` / `WEBYCITAS_ADMIN_SESSION_SECRET` de Railway.

## Variables

Las de `.env.example`:

| Variable | Uso |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | URL pública de Webycitas. Build ARG |
| `NEXT_PUBLIC_MERCADO_SITE_URL` | URL pública del directorio (hoy `https://sigua-online.humanosisu.net`, luego `https://sigua-online.com`). Canonical, correos, sitemap, robots y 301. Build ARG |
| `RESEND_FROM` | Remitente de Webycitas. No “SISU Nómina” |
| `MERCADO_RESEND_FROM` | Remitente del directorio. Hoy `noreply@humanosisu.net`, el mismo dominio verificado en Resend que usa Webycitas |
| `NOTIFY_EMAIL` / `MERCADO_INSCRIPTION_NOTIFY_EMAIL` | Destino de avisos internos y de inscripción |
| `MERCADO_HOSTS` / `MERCADO_LEGACY_HOSTS` | Hosts extra del directorio / del dominio viejo (coma) |
| `MERCADO_ADMIN_*` | Login HMAC viejo del operador, ya retirado (responde 410). No hace falta en Railway |
| `WEBYCITAS_SUPERADMIN_EMAIL` / `WEBYCITAS_SUPERADMIN_PASSWORD` | Solo seed. No quedan en `.env.example` |

`NEXT_PUBLIC_*` también como build ARG en Railway. `SUPABASE_SERVICE_ROLE_KEY` y los secretos de operador solo en el dashboard, nunca en el repo.

## Railway

Servicio `webycitas` en el project `handsome-forgiveness`. Un solo proceso Node para los dos productos.

Custom domains (CNAME al host de Railway, DNS en Cloudflare sin proxy):

- `webycitas.humanosisu.net`
- `sigua-online.humanosisu.net`
- `mercado.humanosisu.net` (falta: ver Hosts)

Para agregar otro dominio, por ejemplo `sigua-online.com` y `www.`:

1. Ejecuta `railway domain <dominio>` sobre este servicio.
2. Pon el CNAME que indique Railway.
3. Pon también el TXT `_railway-verify.<host>` que Railway pide para verificar la propiedad. El CLI no lo muestra; aparece en el panel del dominio, y sin él Railway no emite el certificado aunque el CNAME ya apunte bien.

El servicio `mercado-sigua` (project `comfortable-possibility`) quedó sin despliegue después del corte. Se conserva un tiempo por si hay que volver atrás.

`humanosisu.net` no se mueve. Sigue en el servicio de Planilla.

## Fuera de este MVP

Cobro self-serve: planes y activación de módulos siguen siendo manuales (WhatsApp + operador).
