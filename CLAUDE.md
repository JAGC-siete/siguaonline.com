@README.md

# Webycitas

Reglas propias de este repo. Las generales están en `~/.claude/CLAUDE.md`; el contrato técnico, en `README.md`.

## Texto para el owner

- Nada de "Ledger", "Staff", "inyectan", "panel ops" ni estados crudos como `confirmed` o `no_show`.
- Contraste legible: texto tenue nunca por debajo de `white/55` (4.5:1).

## Límites

- Una app, dos productos por host (`lib/hosts.ts`). El directorio vive en `pages/sigua`, `pages/api/sigua`, `lib/mercado` y `components/mercado`; el login es uno solo (`lib/auth`); Webycitas en el resto. Nunca enlaces `/sigua/...` en una URL pública.
- Sigua Online y Webycitas comparten app y base de datos. El único puente de datos es `mercado_vendors.site_id` → `sites.id`: una ficha por site, creada por un `super_admin` a partir de la página publicada. El servidor escribe `site_id` y `website_url`; el público solo lee `website_url`. Del lead no se copia nada (ni correo, ni teléfono, ni nombre del dueño).
- Fuera de ese puente, las tablas no se mezclan: `mercado_*` no son `sites`/`leads`, una ficha no crea un lead y un lead no crea una ficha sola.
- Sigua Online → Webycitas: solo el CTA para dueños con `?ref=sigua-online` y el «Ver su página web» de cada ficha. No se cruzan cookies ni sesiones (cada host tiene las suyas), ni ads o píxeles, ni precios: el Destacado se vende en Sigua Online y los planes de Webycitas en Webycitas.
- Planilla (`humanosisu.net`) no se toca. Nada de `company_id`, `companies` ni su sesión.
- Supabase solo el proyecto `webycitas` (`cthzofskbfpcgapdauac`). El Postgres de Railway no se usa.

## Cómo trabajo aquí

- Reutilizo `components/ui` (`Button`, `dialog`) y `components/suite/useNotice` antes de crear algo nuevo.
- Dev server: `webycitas-dev`, puerto 3000.
- Formularios: validan antes de enviar, campos con label, acciones destructivas piden confirmación nombrando lo que se borra.
- Verificar: `npm run typecheck` y `npm test`. Un test nuevo se agrega a mano al script `test` de `package.json`, que los lista uno por uno.
