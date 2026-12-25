# Plan — Rediseño dinámico de la ficha de caso de estudio

Fecha: 2026-12-25 · Repo: Porfolio · Ramas: feature → main (mismo flujo que el caso anterior)

## Contexto

La ficha de caso de estudio (tdsgt y Project-2026) mete todo el markdown en un único
cuadro blanco gigante al principio de la página; el demo queda enterrado al final y
los chips de tecnologías también. Feedback del usuario (traducido y concretado):

1. Romper el monolito: arriba va **lo importante — la visualización/demo del proyecto**.
2. **Avisos** justo después, con **otro color para resaltar** → confirmado: **ámbar/dorado** (`--gold #f4c46a`).
3. **Tecnologías** (chips con iconos) suben, justo después de avisos.
4. **Servicios + endpoints juntos, en dos columnas por API**, con breve explicación →
   confirmado: **tarjeta por API** (izq: servicio+explicación, der: endpoints).
5. **Los servicios llevan un color según la API** → paleta del sitio por índice de API.
6. Después, **lo demás** (reto, stack, arquitectura, despliegue, resultados, limitaciones).
7. Hero de tdsgt (sin demo pública) → confirmado: **diagrama mermaid de arquitectura**.

Orden final de la página (proyecto con caseStudy):
`Título + desc → Hero (demo o mermaid) → Avisos (ámbar) → { tecnologías } → APIs (tarjetas) → resto numerado 01..N`

## Decisiones de diseño (confirmadas por el usuario)

- Color de avisos: `--gold` (ámbar), borde grueso + fondo tintado + heading dorado.
- Formato APIs: tarjeta por API con dos columnas internas; los servicios de apoyo
  (frontend, kafka, laya, database…) salen como chips compactos con su color.
- Hero sin demo: mermaid de la sección Arquitectura (extraído del markdown).
- Colores de método HTTP (chips): GET=`--juice`, POST=`--gold`, PUT=`--floor`,
  DELETE=`--hp`, resto=`--grey`.
- Color de tarjeta por API: ciclo `[--floor, --juice, --gold, --lilac, --hp]` por índice.
- Fuentes de contenido: sigue siendo el markdown de `PORTFOLIO.md` (caseStudy JSON).
  El frontend parsea `## Servicios`/`## Endpoints`/`## Arquitectura`; cero cambios en
  la pipeline info-github/DeepL. ES e EN comparten parser (aliases de heading).
- Reveal al scroll: solo CSS (`animation-timeline: view()`) con guarda
  `@supports` + `@media (prefers-reduced-motion: no-preference)`; sin JS, degrada solo.

## Datos reales que debe soportar el parser

**tdsgt** (ES e EN):
- `## Servicios`: párrafo introductorio + tabla `Servicio|Puerto|Persistencia|Interfaz|Rol`
  (5 filas: frontend, tickets-service, decisiones-service, kafka, laya).
- `## Endpoints`: dos subtablas etiquetadas con párrafos en negrita
  `**`tickets-service` (REST, base ...):**` y `**`decisiones-service` (...):**`,
  cada una `Método|Ruta|Descripción`; al final un párrafo de cola (documentación).
- `## Arquitectura`: prosa + bloque ```mermaid``` + más prosa.

**Project-2026**:
- `## Servicios`: intro + tabla `Componente|Rol` (5 filas; la última "Traefik / MinIO /…").
- `## Endpoints`: **una sola tabla sin grupos** `Recurso|Endpoints`, celdas como
  `` `GET/POST /api/tasks` `` separadas por coma. Fallback: las entradas se enganchan
  a la primera fila de servicios (backend) con subencabezados por recurso.

**Headings EN (DeepL)**: `Services`, `Endpoints`, `Architecture`, `Notes` (ya cubierto
por splitAvisos). Aliases nuevos: `(Servicios|Services)`, `(Arquitectura|Architecture)`.

## Arquitectura de código

### Nuevo/modified — `src/components/case-study/parseCaseStudy.ts`

Conservar `splitAvisos` tal cual (tests existentes). Añadir funciones puras:

```ts
export type CaseStudySection = { heading: string; body: string };
export function splitSections(md: string): CaseStudySection[];
// Parte por /^## /m; el heading conserva el texto sin ###; los H3 quedan dentro del body.

export type GfmTable = { headers: string[]; rows: string[][] };
export function parseTable(md: string): GfmTable | null;
// Primera tabla GFM del texto (líneas que empiezan por |). Celdas = texto crudo
// (se conservan backticks/inline md; se recortan espacios y separadores ---).

export type EndpointEntry = {
  methods: string[];      // ["GET"], ["GET","POST"] desde "GET/POST"
  route: string;          // `/api/tickets/{id}`
  desc: string | null;    // columna Descripción (shape A) o null (shape B)
  group: string | null;   // recurso (shape B: "Tareas") o null
};
export function parseEndpointEntries(table: GfmTable): EndpointEntry[];
// Shape A: headers [Método, Ruta, Descripción] (case-insensitive) → methods/ruta/desc.
// Shape B: headers [Recurso, Endpoints] → por celda Endpoints separar por ", ";
// cada fragmento `METODO RUTA` → methods+route; group = celda Recurso (sin ** ni `).
// Otros encabezados → null (el llamante decide fallback).

export type EndpointGroup = { name: string; intro: string; entries: EndpointEntry[] };
export function parseEndpointSection(md: string):
  { groups: EndpointGroup[]; tail: string; plain: EndpointEntry[] };
// Grupos: párrafos en negrita /^\*\*(.+?)\*\*/ seguidos de una tabla.
// name = texto del bold sin backticks. intro = texto entre el bold y la tabla.
// plain = entradas de una tabla sin grupos previos (shape Project-2026).
// tail = texto después de la última tabla (documentación interactiva…).

export type ApiCardData = {
  name: string;
  badges: string[];        // celdas extra de la fila de servicio (puerto, persistencia…)
  rol: string | null;      // columna Rol/Descripción o intro del grupo
  entries: EndpointEntry[];
  groups: string[];        // subencabezados de recurso presentes (shape B), orden único
};
export type SupportService = { name: string; badges: string[]; rol: string | null };
export function buildApiSections(
  servicesBody: string,
  endpointsBody: string,
): { cards: ApiCardData[]; support: SupportService[] } | null;
// 1) parseTable(servicesBody) → filas de servicio (1ª columna = nombre sin backticks).
//    Sin tabla → null (el llamante degrada a tablas normales).
// 2) parseEndpointSection(endpointsBody).
// 3) Cada grupo cuyo name coincida (case-insensitive, sin backticks) con una fila →
//    card de esa fila: badges = celdas 2..n excepto la de rol si existe columna
//    "Rol"/"Role"; rol = esa celda. Si hay grupos sin casar y hay filas de servicio,
//    sus entries + groups se anexan a la PRIMERA card (backend de Project-2026).
//    Si no hay tabla de servicios → una card sintetizada por grupo no casado.
// 4) Filas de servicio sin grupo → support.
// 5) Si endpoints no aporta nada (sin grupos ni plain) → cards = [] y support = todas.

export function extractMermaid(sectionBody: string):
  { code: string | null; rest: string };
// Primer fence ```mermaid … ``` → code; rest = body con ese fence eliminado.
```

### Nuevo — `src/components/project/DemoFrame.tsx` (extracción de ProjectPage)

Mismo markup que hoy (`figure.project-frame > div.project-screen` + botón de carga /
iframe / `noDemo`), con estado `carga` interno. Props:
`{ prettyName: string; enlacePage?: string | null; desplegado: boolean }`.
Si `!desplegado` → `null`. Los tests de ProjectPage que usan clases `.project-frame`
y el botón de carga deben seguir pasando SIN cambios (misma estructura/clases).

### Nuevo — `src/components/project/TechSection.tsx` (extracción de ProjectPage)

Mismo markup de hoy (`div.project-tech` con `h2 { tech }`, `ul` + ApiTechIcon o
fallback lenguajes, enlace «ver demo» si `desplegado && enlacePage`, enlace «ver
código» si `enlaceDemo`). Props: `{ project: Project }`. Usa `useLanguage` dentro.

### Nuevo — `src/components/case-study/ApiCard.tsx`

Props: `{ card: ApiCardData; index: number }`.
- Color: `style={{ "--api-color": API_COLORS[index % API_COLORS.length] }}`
  (array exportado con los hex de tokens; el CSS lo consume vía var).
- Estructura:
  ```
  article.api-card (data-api=name)
    header: h3 (nombre) + ul.api-card__badges (badges)
    div.api-card__cols
      div.api-card__rol      → ReactMarkdown(rol) si hay rol
      div.api-card__endpoints
        por grupo presente: h4.api-card__resource (grupo)
        por entry: div.api-endpoint
          span.api-method--get/post/put/delete (methods)
          code (route)
          span.api-endpoint__desc (desc)
  ```
- `SupportList` (en el mismo archivo o inline en CaseStudy): `ul.api-support` con
  `li > span.api-dot` (color cíclico) + nombre + badges unidos por " · ".

### Reescrito — `src/components/case-study/CaseStudy.tsx`

Props: `{ markdown: string; project: Project }` (ProjectPage ya tiene el objeto).
Flujo:
1. Quitar H1 (como hoy) → `splitAvisos` → `splitSections(body)`.
2. Localizar secciones por alias: servicios `(Servicios|Services)`, endpoints
   `Endpoints`, arquitectura `(Arquitectura|Architecture)`.
3. **Hero**: si `project.desplegado !== false && project.enlacePage` → `<DemoFrame>`;
   si no y arquitectura trae mermaid → `figure.case-study__hero` con `<Mermaid>`
   (aria-label i18n). Ninguna de las dos → sin hero.
4. **Avisos**: aside existente (clase `case-study__avisos`), recolor ámbar en CSS.
5. **Tech**: `<TechSection project={project} />`.
6. **APIs**: `buildApiSections(...)`; si devuelve cards → `section.case-study__apis`
   con `h2 {t.detail.apis}` + ApiCards + SupportList + tail (párrafo de documentación
   como ReactMarkdown bajo las tarjetas). Si `null` → degradación: esas secciones
   siguen su curso en el resto.
7. **Resto**: secciones restantes (excluyendo servicios/endpoints consumidos y
   arquitectura si quedó vacía tras extractMermaid) numeradas 01..N:
   `section.case-study__section > h2 > span.case-study__num + heading` + ReactMarkdown.
   Arquitectura conserva su prosa (sin el fence del mermaid).
8. Wrapper raíz `div.case-study` (ya sin caja: solo layout/gap).

### Modify — `src/pages/ProjectPage.tsx`

- Ruta caseStudy: `<CaseStudy markdown={...} project={project} />` (lazy como hoy).
  El demo y las tech DEJAN de renderizarse fuera (viven dentro de CaseStudy).
- Ruta sin caseStudy: `<DemoFrame>` + `<TechSection>` (extracciones; clases idénticas).
- El estado `demoCarga` sale de ProjectPage (pasa a DemoFrame); el `useEffect` de reset
  por slug desaparece.

### Modify — `src/i18n/es.ts` / `en.ts` (bloque `detail`)

- `apis: "apis"` / `apis: "apis"`.
- `heroDiagram: "diagrama de arquitectura"` / `"architecture diagram"`.
- (Opcional) nada más; el resto de strings existentes se reutiliza.

### Modify — `src/styles/case-study.css`

- `.case-study`: fuera fondo/borde/sombra → wrapper (`display: grid; gap: 1.6rem`).
- `.case-study__avisos`: borde 4px `--gold`, fondo `rgb(244 196 106 / 7%)`,
  sombra `6px 6px 0 rgb(244 196 106 / 25%)`, h2 en `--gold`, `::before` con "▲!" o
  similar tipográfico (decidir al implementar; el heading i18n se conserva).
- `.case-study__hero`: panel con el lenguaje de `.project-screen` (void, borde, sombra).
- `.api-card`: borde 3px `var(--api-color)`, sombra desplazada, h3 en el color;
  `.api-card__cols`: `grid-template-columns: minmax(0, 2fr) minmax(0, 3fr)`;
  <720px → 1 columna.
- `.api-method--get/post/put/delete`: chips con color de método (texto/borde, fondo sutil).
- `.api-support`, `.api-dot`: puntos de color cíclico.
- `.case-study__num`: número pixel grande y sutil detrás/al lado del h2.
- Reveal: `@supports (animation-timeline: view())` + `prefers-reduced-motion: no-preference`
  → `animation: cs-reveal linear both; animation-timeline: view();` en secciones.
- Mantener estilos de tablas/markdown existentes (siguen usándose en el resto y en
  la degradación).

## Pasos de implementación (TDD: test rojo → verde por paso)

Rama: `2026-12-25-case-study-redesign` desde main. Commits en inglés, conventional,
autor `TapuLira-afk <tapulira21@gmail.com>` (ya configurado).

1. **Parser** (`parseCaseStudy.ts` + tests nuevos en `parseCaseStudy.test.ts`):
   splitSections, parseTable, parseEndpointEntries (shape A y B), parseEndpointSection
   (grupos + plain + tail), buildApiSections (fixtures tdsgt y Project-2026 reales),
   extractMermaid. Commit `feat(case-study): parse services/endpoints/architecture sections`.
2. **Extracciones** DemoFrame y TechSection (refactor puro; los tests actuales de
   ProjectPage deben seguir verdes sin cambios). Commit `refactor(project): extract DemoFrame and TechSection`.
3. **ApiCard** + tests (`ApiCard.test.tsx`): nombre, badges, chips de método con clase
   por verbo, rol, grupos de recurso, colores vía `--api-color`; SupportList.
   Commit `feat(case-study): per-API service cards with colored endpoints`.
4. **CaseStudy reescrito** + tests (`CaseStudy.test.tsx` actualizado): orden hero →
   avisos → tech → apis → resto numerado; hero demo vs mermaid; degradación sin
   secciones parseables; mermaid fuera del resto. Commit `feat(case-study): dynamic page layout`.
5. **ProjectPage** + tests (`ProjectPage.test.tsx`: actualizar el test de caseStudy —
   la ficha ya no va "entre descripción y demo"; el resto igual). Commit `refactor(project-page): delegate case-study layout`.
6. **CSS** (ámbar, tarjetas, chips, numeración, reveal) + **i18n** ES/EN.
   Commit `style(case-study): amber notices, API cards and scroll reveal`.
7. **Batería**: `npx tsc --noEmit`, `npx vitest run` (aceptar el fallo preexistente de
   `projectsData.test.ts`), `npm run build`, `npx oxfmt --check .` (aceptar los 2 docs).
8. **Verificación visual**: build + servidor estático estricto-404 (puerto libre, no
   8443); capturas puppeteer tdsgt ES/EN + Project-2026 ES (desktop 1366 + móvil 390);
   Vi3ion para comprobar color ámbar de avisos y chips por verbo.
9. **Merge a main + push** y monitorizar CI; verificación live de las 3 rutas.

## Fuera de alcance

- No tocar `update-projects.yml`, `TechLogo.tsx`, ni `projectsData.test.ts`.
- No se modify la pipeline de datos (info-github/DeepL): el parseo es solo frontend.
- El contenido (markdown) no cambia: solo su presentación.