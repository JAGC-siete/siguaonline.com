# Auditoría SEO de Sigua Online (29 de diciembre de 2026)

Sitio: https://sigua-online.humanosisu.net (canónico hoy; pasará a `sigua-online.com`).
Método: rastreo del sitemap en producción (14 URL), lectura del HTML servido y búsquedas web. Sin Search Console ni herramientas de volumen: los niveles de demanda son estimados.

## Resumen

- **Base técnica: sólida.** Cada página tiene canonical propio, un solo H1, meta description, Open Graph, `lang="es"`, robots y sitemap completos. Todas las fichas tienen datos estructurados de negocio local con teléfono, dirección y breadcrumb.
- **El problema no es técnico, es de volumen:** 6 fichas y 5 categorías. Un directorio rankea por cantidad de negocios con datos únicos (fotos, horarios, dirección).
- **No hay un directorio local competidor.** Las búsquedas "negocios en Siguatepeque" muestran Google Maps, TripAdvisor, Wanderlog y RestaurantGuru, que tienen datos pobres o desactualizados de la ciudad.
- **No encontramos el sitio indexado** en una búsqueda por su dominio. Hay que confirmarlo en Search Console.

Prioridades:

1. Dar de alta el sitio en Search Console y enviar el sitemap.
2. Decidir pronto el cambio a `sigua-online.com`: mientras menos autoridad junte el subdominio, menos se pierde al mudarse.
3. Llegar a unas 50 fichas con foto en las categorías con más búsquedas.

## Lista técnica

| Revisión | Estado | Detalle |
| --- | --- | --- |
| HTTPS | Bien | Todo el sitio. |
| robots.txt | Bien | Permite todo salvo `/api/`. Declara el sitemap. |
| Sitemap | Bien | 14 URL: home, inscripción, Mercado San Pablo, 5 categorías y 6 fichas. |
| Canonical | Bien | Propio en cada página, en el host canónico. |
| H1 | Bien | Uno por página. |
| Títulos | Bien | De 38 a 65 caracteres, con "Siguatepeque". |
| Meta descriptions | Bien | De 104 a 154 caracteres. |
| Open Graph / Twitter | Bien | En todas. Las categorías no declaran el tamaño de `og:image` (detalle menor). |
| Datos estructurados | Bien | `WebSite` + `ItemList` en la home, `ItemList` + `BreadcrumbList` en categorías, negocio local + `BreadcrumbList` en fichas, `ShoppingCenter` en el Mercado. |
| 404 | Bien | Una ficha que no existe responde 404. |
| Imágenes | Aviso | Ninguna sin alt, pero 5 de las 6 fichas no tienen ni foto ni logo. |
| Dominio | Aviso | `sigua-online.com` y `mercado.humanosisu.net` todavía no tienen DNS. |
| Indexación | Por confirmar | Sin Search Console no se sabe qué páginas tiene Google. |

## Problemas por página

| Página | Problema | Gravedad | Arreglo |
| --- | --- | --- | --- |
| Todo el sitio | Sin Search Console no sabemos si Google lo indexa | Crítica | Dar de alta la propiedad del dominio y enviar `/sitemap.xml`. |
| Fichas con sitio propio (Ville's Essence) | El JSON-LD no enlaza su página (`villesessence.com`) | Media | Agregar `sameAs: [websiteUrl]` al negocio. Ayuda a Google a unir la ficha con el sitio. |
| Home | El H1 "Mira qué ofrece Siguatepeque" no dice "negocios" ni "directorio" | Media | Por ejemplo "Negocios de Siguatepeque, en un solo lugar". El título ya tiene la palabra clave. |
| Fichas de Salud (Sonrident) | El título dice "Sonrident Siguatepeque: Salud", genérico | Media | Gancho de categoría más buscado ("Clínica") o un tipo por ficha ("Clínica dental"). |
| 5 de 6 fichas | Sin foto ni logo: Google y WhatsApp muestran la foto genérica del directorio | Media | Pedir una foto a cada negocio, o subir la portada de su perfil de Google con permiso. |
| Fichas | Unas 250 a 290 palabras, mucho de eso compartido entre fichas | Baja | Normal en un directorio. Lo que suma es horario, dirección, productos y fotos propias. |
| Ville's Essence | Sin horario ni dirección: no aparece en búsquedas "cerca de mí" | Baja | Es decisión del negocio (trabaja con entregas). Si tiene horario de atención, agregarlo. |

## Palabras clave locales

Demanda y dificultad estimadas: no hay herramienta de volumen conectada.

| Palabra clave | Dificultad | Oportunidad | Hoy | Intención | Página |
| --- | --- | --- | --- | --- | --- |
| restaurantes en siguatepeque | Media | Alta | Categoría existe | Comercial | `/categoria/restaurantes` |
| hoteles en siguatepeque | Media | Alta | Categoría existe | Comercial | `/categoria/hoteles` |
| mercado san pablo siguatepeque | Baja | Alta | Página existe | Navegacional | `/mercado-san-pablo` |
| horario mercado siguatepeque | Baja | Alta | En la página del Mercado | Informativa | `/mercado-san-pablo` |
| ferreterías en siguatepeque | Baja | Alta | Categoría existe | Comercial | `/categoria/ferreterias` |
| clínicas en siguatepeque | Media | Alta | Categoría existe | Comercial | `/categoria/salud` |
| dentista en siguatepeque | Baja | Alta | Solo 1 ficha | Comercial | Categoría o página "Dentistas" cuando haya 3+ |
| cafeterías en siguatepeque / café de siguatepeque | Media | Alta | No hay categoría | Comercial | Nueva categoría (la ciudad es conocida por su café) |
| salones de belleza en siguatepeque | Baja | Media | Dentro de Belleza | Comercial | `/categoria/belleza` |
| barberías en siguatepeque | Baja | Media | Dentro de Belleza | Comercial | `/categoria/belleza` |
| perfumes en siguatepeque / decants honduras | Baja | Media | Ficha de Ville's | Comercial | Ficha |
| supermercados en siguatepeque | Media | Media | Abarrotes sin página | Comercial | Categoría cuando haya fichas |
| farmacias en siguatepeque | Media | Media | No hay | Comercial | Categoría nueva o dentro de Salud |
| talleres mecánicos en siguatepeque | Baja | Media | No hay | Comercial | Servicios |
| qué hacer en siguatepeque | Media | Media | No hay | Informativa | Guía (atrae visitas; no vende fichas) |
| dónde comer en siguatepeque | Baja | Media | No hay | Comercial | Guía que enlace la categoría de restaurantes |
| registrar mi negocio en google siguatepeque | Baja | Media | `/inscripcion` | Transaccional | Inscripción |
| [nombre del negocio] + siguatepeque | Baja | Alta | Cada ficha | Navegacional | Fichas: es donde más se gana al principio |

## Competencia

| Dimensión | Sigua Online | Google Maps | TripAdvisor / Wanderlog / RestaurantGuru |
| --- | --- | --- | --- |
| Negocios de Siguatepeque | 6 | Cientos | Pocos, sobre todo restaurantes y hoteles |
| Datos al día y en español de Honduras | Sí | Depende del dueño | Pobres, a veces en inglés |
| Contacto directo por WhatsApp | Sí | A veces | No |
| Autoridad del dominio | Nueva | Máxima | Alta |
| Datos estructurados | Completos | n/a | Parciales |

El que gana el clic: Google Maps. Dónde ganar: búsquedas de categoría ("ferreterías en siguatepeque"), nombre del negocio y el Mercado San Pablo, donde no hay buena página competidora.

## Plan

Rápido (esta semana):

1. Search Console: dar de alta, enviar el sitemap, revisar qué está indexado. Impacto alto, 30 min. Lo haces tú: requiere tu cuenta de Google.
2. `sameAs` con el sitio propio en el JSON-LD de las fichas enlazadas. Impacto medio, 30 min de código.
3. H1 de la home con "negocios de Siguatepeque". Impacto medio, 15 min.
4. Gancho de Salud más específico en el título. Impacto bajo-medio, 15 min.

Estratégico (este trimestre):

1. Mudar a `sigua-online.com` antes de crecer: DNS, 301 del subdominio, "cambio de dirección" en Search Console (pasos en el README). Impacto alto, medio día. Depende de comprar o conectar el dominio.
2. Llegar a unas 50 fichas con foto, empezando por restaurantes, cafeterías, hoteles, salud y ferreterías. Impacto alto, varios días.
3. Abrir la categoría Cafeterías (café de Siguatepeque). Impacto medio, medio día más fichas.
4. Pedir que cada negocio enlace su ficha desde su Instagram o su perfil de Google: son los primeros enlaces externos del sitio. Impacto medio, continuo.
5. Una guía "Dónde comer en Siguatepeque" que enlace la categoría y las fichas, cuando haya 10+ restaurantes. Impacto medio, medio día.
