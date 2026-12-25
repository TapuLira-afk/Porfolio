# Diseño: fichas de caso de estudio en el portafolio

**Fecha:** 2026-12-25
**Estado:** aprobado (decisiones confirmadas por el usuario; contenido de `PORTFOLIO.md` revisado)
**Repos:** `TapuLira-afk/info-github`, `TapuLira-afk/Porfolio`, `TapuLira-afk/tdsgt`, `TapuLira-afk/Project-2026`

## Intención y por qué

El portafolio muestra cada proyecto con una tarjeta genérica (descripción, tecnologías,
enlaces). Dos proyectos insignia —**tdsgt** (microservicios + Kafka + motor de decisiones)
y **Project-2026** (TaskBoard, stack completo de producción)— tienen una historia rica que
merece una ficha de caso de estudio de verdad: problema, rol, arquitectura con diagrama,
servicios, endpoints, despliegue y resultados.

Además, `ProjectPage` hoy usa solo `projects.json`, y **tdsgt no está ahí** (vive en
`proyectos.json`): abrir la ficha de tdsgt da «Proyecto no encontrado». Este diseño arregla
eso de paso.

## Objetivos

- Un fichero **`PORTFOLIO.md`** curado por repo (plantilla ya acordada; tdsgt y
  Project-2026 ya tienen contenido aprobado).
- La API **info-github** expone el caso de estudio como campo nuevo **`caseStudy`**
  (markdown o `null`), y lo traduce con DeepL cuando `lang≠es`, **sin tocar los bloques de
  código** (mermaid, config).
- `ProjectPage` renderiza el caso de estudio: markdown con tablas GFM + diagramas mermaid
  temeados con la paleta del portafolio; un **callout de «Avisos»** extraído del documento;
  y la **demo en iframe bajo demanda** (placeholder + botón «cargar vista previa»).
- El default de `useProjects()` **fusiona** `projects.json` + `proyectos.json`
  (prioridad a `proyectos.json` en duplicados) → tdsgt abre desde su ficha.
- Todo degrada sin error: sin `PORTFOLIO.md` → sin caso de estudio; sin clave DeepL →
  texto original en español; mermaid que falla al renderizar → fallback a bloque de código.

## No-objetivos

- No generar `PORTFOLIO.md` automáticamente (es contenido curado, ya aprobado).
- No renderizar HTML crudo desde markdown (react-markdown no lo hace; se queda así).
- No traducir diagramas mermaid ni bloques de código.
- No modificar el workflow `update-projects.yml` (el campo fluye solo por DTO→Jackson→JSON;
  solo se verifica).
- No tocar `src/data/projectsData.test.ts` (rojo preexistente aceptado).

## Restricciones

- Commits en **inglés**, estilo conventional; autor `TapuLira-afk <tapulira21@gmail.com>`;
  **nunca hacer push** sin decisión explícita del usuario.
- TDD obligatorio (rojo → verde → commit) para cambios de comportamiento.
- El fallo `src/data/projectsData.test.ts` es preexistente: vitest debe quedar verde
  **excepto** ese fichero.
- La UI del portafolio usa **CSS propio en `src/styles/*.css`** (Tailwind está instalado
  pero la UI real no lo usa); componentes con export default.
- Tests info-github: desde `github/` con `GH_API_TOKEN=dummy ./mvnw test`.
- Batería Porfolio: `npx tsc --noEmit`, `npx vitest run`, `npm run build`,
  `npx oxfmt --check .`.
- Capturas con **puppeteer-core** (el headless estándar se cuelga en el loader); dev server
  ya corriendo en `http://localhost:8443/Porfolio/`; ruta `#/proyecto/<slug>`.
- La API solo ve `PORTFOLIO.md` **después de push a GitHub** (tdsgt, Project-2026); el push
  es decisión del usuario. El secret `TRANSLATION_API_KEY` aún no existe: sin él, los `.en`
  salen en español sin error.
- Bundle: react-markdown + remark-gfm se cargan **diferidos** (solo si hay caso de
  estudio); mermaid.js (~300KB gzip) se importa **dinámicamente solo si hay bloque
  mermaid**.

## Enfoques considerados

### Render del caso de estudio

- **A (elegido): react-markdown + remark-gfm + mermaid.js diferido.** Tablas GFM nativas,
  sin HTML crudo, integración directa con React; mermaid solo se descarga si el documento
  contiene un bloque mermaid.
- **B: pre-renderizar markdown a HTML** (en la API o el workflow). Descartado: más piezas
  móviles y el HTML vendría como string enorme en el JSON.
- **C: markdown-it/marked.** Descartado: mismo resultado que A pero sin el ecosistema
  remark (plugins GFM, componentes React).

### Sección «Avisos»

- **A (elegido): extraer `## Avisos` del markdown** con regex de encabezado (aceptando
  también `## Notices`/`## Warnings`, que produce la traducción EN) → callout junto a la
  zona de demo; si no existe el encabezado, se renderiza el documento completo.
- **B: campo aparte en la API.** Descartado: sobre-ingeniería; el aviso ya vive en el doc.

### Fusión de fuentes de datos

- **A (elegido): fusión en el default de `useProjects()`.** `projects.json` +
  `proyectos.json`, con `proyectos.json` teniendo prioridad por `name`. `Exercises` filtra
  por nombre (los que están en proyectos se excluyen), así que no se ve afectado.
- **B: generar un `all.json` extra en el workflow.** Descartado: un fichero más y lógica
  extra en el workflow.
- **C: que `ProjectPage` pida los dos ficheros por separado.** Descartado: duplica la
  lógica del hook y las peticiones.

### Traducción

- **A (elegido): DeepL en la API** (`buildInfoList` cuando `lang≠es`), protegiendo los
  bloques de código cercados con ` ``` `. Sin clave, `TranslationService` ya devuelve el
  original (comportamiento existente).
- **B: traducir en el navegador.** Descartado: la API ya integra DeepL.
- **C: no traducir el caso de estudio.** Descartado: el toggle ES/EN debe cubrir todo lo
  visible.

### Demo en iframe

- **A (elegido): bajo demanda** (placeholder + botón). Evita cargar una app entera
  (Project-2026 es una SPA de Angular) en cada visita a la ficha.
- **B: mantener el iframe automático actual.** Descartado: pesado y ya no encaja con la
  ficha extendida.

## Diseño (la parte del "cómo" decidida)

### 1. Plantilla `PORTFOLIO.md` (ya acordada y aprobada)

```
# Nombre
(línea de problema)
## Avisos          ← justo tras el problema
## Reto y rol
## Stack
## Arquitectura    ← puede contener bloques ```mermaid
## Servicios
## Endpoints       ← tablas GFM curadas a mano
## Despliegue
## Resultados
## Limitaciones y siguientes pasos
(opcionales: ## Vídeo, ## Imagen)
```

La demo y el código **no** van en el fichero (ya son campos `enlaceDemo`/`enlacePage` del
JSON). El H1 inicial se descarta al renderizar (la página ya muestra el título del
proyecto).

### 2. Backend `info-github`

- `Info`: campo `caseStudy` con `@Setter` (mutable como `description`) y constructor de
  **9 argumentos** (`caseStudy` el último).
- `GithubInfoResponseDto` (record): **10 componentes**, `caseStudy` el último.
- `GitHubInfoMapper.toInfo`: `@Mapping(target = "caseStudy", ignore = true)`; `toDto` se
  resuelve solo por nombre.
- `GithubInfoFactoryImpl`:
  - `leerPortafolio(repo)`: replica el patrón `leer()` de `TecnologiaDetectorImpl`
    (`repo.getFileContent("PORTFOLIO.md")`; IOException→`log.debug`+null;
    RuntimeException→`log.warn`+null; **nunca lanza**). Se llama en `buildInfo`.
  - `buildInfoList`: si hay que traducir y `caseStudy` no está vacío, traduce el markdown
    **segmento a segmento protegiendo los fences** ` ```...``` ` (los diagramas mermaid y
    bloques de código quedan intactos byte a byte).

### 3. Workflow `update-projects.yml`

Sin cambios: el record DTO serializa `caseStudy` automáticamente (incluido `null`) y el
workflow ya copia los cuatro JSON. Se verifica con el `jsonPath` del test de controller.

### 4. Frontend `Porfolio`

- `types/projects.ts`: `ProjectJson` gana `caseStudy?: string | null`.
- `useProjects(file?: string)`: el **default** (sin argumento) fusiona
  `["projects.json", "proyectos.json"]` (Map por `name`, el último gana; reordenar por
  nivel). Cada fichero conserva su resolución `.en` con fallback al base. Un argumento
  explícito mantiene el comportamiento actual (fichero único). `retry` limpia las claves de
  caché de ambos ficheros.
- `src/components/case-study/parseCaseStudy.ts`: `splitAvisos(md)` →
  `{ avisos: string | null; body: string }` (extrae hasta el siguiente `## `; acepta
  `Avisos|Notices|Warnings`; sin encabezado → `{ avisos: null, body: md }`).
- `src/components/case-study/CaseStudy.tsx`: quita el H1 inicial, extrae avisos con
  `splitAvisos`, pinta el callout de avisos (título i18n) + el body con react-markdown +
  remark-gfm; los bloques `language-mermaid` se renderizan con un componente `Mermaid` que
  hace `import("mermaid")` dinámico, `mermaid.initialize({ theme: "base", themeVariables })`
  mapeado a los tokens de `tokens.css` (nodo `--void`, borde `--space`, texto `--ink`,
  aristas `--lilac`, fuente `--font-pixel`/`--font-hand`), y si el render falla muestra el
  código en un `<pre>`.
- `ProjectPage`: `React.lazy` de `CaseStudy` (solo se descarga si `caseStudy` existe); el
  caso de estudio se pinta **entre la descripción y la zona de demo**; el iframe pasa a
  carga bajo demanda (placeholder + botón `cargar vista previa`); sin Pages (tdsgt) no hay
  iframe ni placeholder.
- i18n (`detail`): claves nuevas `avisos` («avisos»/«notices»), `loadDemo`
  («cargar vista previa»/«load preview») y `diagramLoading` («cargando diagrama…»/
  «loading diagram…»). `en.ts` declara `Dict` → TypeScript fuerza la paridad.
- CSS nuevo en `src/styles/case-study.css` (importado desde `index.css`).

### 5. Tests

- **info-github**: mapper (toDto lleva `caseStudy`), controller (jsonPath), factory (lee
  PORTFOLIO.md; ausente→null; traduce protegiendo fences; EN no traduce).
- **Porfolio**: hook (fusión, prioridad en duplicados, `.en` por fichero con fallback,
  retry), `parseCaseStudy` (Avisos/Notices/Warnings, sin encabezado, fin de fichero),
  CaseStudy (markdown+tablas, callout, mermaid mockeado, fallback de error), ProjectPage
  (caso de estudio sí/no, demo bajo demanda, sin Pages sin placeholder).

### 6. Orden de implementación

1. `info-github` (campo + lectura + traducción), tests en verde.
2. Commitear los `PORTFOLIO.md` aprobados en tdsgt y Project-2026 (push: decisión del
   usuario; la API los verá tras el push).
3. `Porfolio` (deps+tipos, hook, componentes, página, verificación visual con capturas).
4. El workflow no cambia; los JSON reales con `caseStudy` se regeneran cuando la API esté
   desplegada y los `PORTFOLIO.md` pusheados (fuera de este plan, manual).

## Qué queda para quien implemente

- La mecánica exacta del split de fences y del regex de avisos (con tests que lo fijen).
- El mapeo concreto de `themeVariables` de mermaid a los tokens (ajuste fino visual).
- El CSS exacto del callout, el placeholder de demo y la tipografía del markdown.
- La reescrita de los tests de `useProjects` afectados por la fusión (mock de fetch
  consciente de URL).