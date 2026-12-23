# Design rules

Short, checkable rules for Webycitas UI. They apply to the magnet (`/`) and should guide the owner suite. Each one fixed a real problem.

## Text

- No eyebrows: no small uppercase label above a title or a card.
- Say a fact once per section. "Maps incluido" lives in pricing and in the form, not in every card.
- Button labels say where they go ("Ver precios"), never a vague verb ("Activar").
- No text glyphs as icons (`×`, `→`, `·` as decoration).

## Type

- One sans family (Tailwind default stack).
- Marketing sizes: H1 `text-3xl → lg:text-5xl`, H2 `text-2xl sm:text-3xl`, H3 `text-lg`, body `text-sm`/`text-base`, small `text-xs`. All H2 the same size.
- Nothing below 12px: no `text-[11px]`.
- Badges in sentence case, no `uppercase tracking-wide`.
- Form labels: `text-sm font-medium text-white/75`, sentence case.
- No gradient text on headings.

## Color (dark surfaces)

- Text levels: `text-white` (primary), `text-white/75` (secondary), `text-white/60` (tertiary). Never below `white/55`. No `slate-*` text on the magnet.
- One action color: green (`bg-green-600 hover:bg-green-700`) for every primary button, form submit included.
- Amber only for the "Incluido", "Opcional" and "Más pedido" badges.
- Red/rose only for real errors, never as decoration.
- Icon chips and step numbers are neutral (`border-white/10 bg-white/5`).

## Shape

- Nested corners: outer radius = inner radius + padding between them.

## Icons

- Heroicons only (`@heroicons/react/24/outline`), `h-5 w-5` next to text.

## Motion

- Animate state changes only (submit, success, open/close), 150–250ms, and skip it under `prefers-reduced-motion` (`useReducedMotion`).
- No scroll-reveal on static content, no shine sweeps, no spinning borders.

## Embedded previews

- A site mock rendered inside a page (`LivePreview`) sits in a container with `transform`, so the mock's `position: fixed` bars stay inside the frame.

## Owner panel (`/app`)

- Sizes: `text-xl` (20px) page title and stat values, `text-base` (16px) section headings, `text-sm` (14px) labels and body. `text-xs` only for timestamps.
- Every section heading of the same level uses the same size.
- Brand blue only for the main action of a screen and the active nav item. Stat values are white, not an accent.
- One card per question: a secondary number (last 24 h) goes as a `text-sm` hint under the main one, not as its own card.
- Hide a stat that would read "0 min" or similar because the feature is off that day.
- Tap targets in the nav and header are at least 40px tall (`min-h-10`).
- Icons from `@heroicons/react/24/outline` at `h-4 w-4` inside text links.
