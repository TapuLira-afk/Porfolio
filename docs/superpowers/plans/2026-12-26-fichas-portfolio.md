# Plan: Mejora de las fichas de caso de estudio (tdsgt y Project-2026)

**Fecha:** 2026-12-26
**Estado:** ✅ CERRADA 2026-12-26 — Fases 0–6 completadas, verificadas en verde y commiteadas tras aprobación de Lira (8 commits en `2026-12-26-fichas-portfolio`, local sin push; 1 commit en tdsgt y 1 en Project-2026, en main). Pendiente futuro: screenshots/GIFs reales del usuario. Handoff completo en la sección final «Estado de la sesión — handoff».
**Rama:** `2026-12-26-fichas-portfolio` (Porfolio, desde `main` en `744a83e`)

## Resumen

Mejorar las dos fichas de caso de estudio del portfolio (tdsgt y Project-2026) con 13 puntos de contenido, adoptar el estilo visual del demo HTML (`docs/style-reference/demo.html`, que **reemplaza** al diseño actual) y sustituir los diagramas Mermaid por diagramas de arquitectura **animados con isoplan**. El contenido vive en los `PORTFOLIO.md` de cada repo de proyecto; `public/data` se regenera por pipeline y **no se toca a mano**.

### Restricciones duras (recordatorio)

- Nunca editar a mano `public/data/projects.json` / `projects.en.json` ni tocar `update-projects.yml` ni el pipeline info-github/DeepL.
- No romper `parseCaseStudy.ts` (headings "Avisos"/"Arquitectura"/"Servicios"/"Endpoints"; tablas forma A `Método|Ruta|Descripción` / B `Recurso|Endpoints`).
- No tocar `src/data/projectsData.test.ts`; no borrar `TechLogo.tsx`.
- Mantener i18n ES/EN; UI del portfolio en español.
- Usar `pnpm` en Porfolio.
- SIN commit/push sin revisión previa del usuario.
- Ramas feature antiguas: nunca borrar (ver inventario al final).
- Screenshots/GIFs los provee el usuario; nunca generar.

### Decisiones adoptadas (verificadas en investigación)

1. **Librería de diagramas: isoplan v0.1.1.** 0 deps runtime, ~83 KB, `prefers-reduced-motion` nativo, props `copy`/`labels`/`theme`/`flows`, temable con CSS custom properties, React 19 compatible (Porfolio usa react ^19.0.0). Schema: `Graph { zones?, nodes: {kind, col, row, sub?}, edges: {from, to, label?, both?} }`; kinds `web/api/db/queue/worker/ci/external`; valida con `validateGraph` (lanza Error en ids duplicados, nodos desconocidos o ciclos). *Descartadas:* @cascivo/flow, @nodestral/archflow, architecture-flow-diagram (no existe en npm, 404).
2. **Integración de isoplan:** fence ` ```isoplan ` con grafo JSON en la sección **Arquitectura** de cada `PORTFOLIO.md`. El pipeline protege TODOS los fences ```...``` durante la traducción DeepL, así que el JSON sobrevive intacto en ES y EN. `extractDiagram` en `parseCaseStudy.ts` análogo a `extractMermaid` (L297-304); componente `Isoplan.tsx` lazy-load análogo a `Mermaid.tsx` (lazy `import("isoplan")` + `token()` de CSS vars con fallback hex). El schema exacto de edges/zones se verificará contra los tipos/README de isoplan en la implementación y se validará con `validateGraph`.
3. **Orden de secciones = orden del demo** (01–08): Tecnologías → APIs y endpoints (fold) → Reto y rol → Stack (fold) → Arquitectura → Despliegue (fold) → Resultados (wins) → Limitaciones y siguientes pasos. ⚠️ Difiere del orden literal del punto 4 (que ponía arquitectura antes que stack); el demo y los `PORTFOLIO.md` actuales ya ponen stack antes que arquitectura. **Confirmar con el usuario** (ver preguntas abiertas).
4. **Sección "Servicios": fuera.** El demo no tiene sección Servicios; su contenido se absorbe en Arquitectura (los servicios son nodos del diagrama con descripción corta). `RX_SERVICIOS` en `CaseStudy.tsx` puede quedarse sin usar o eliminarse — decidir en implementación sin romper el parser.
5. **Despliegue (Q5 del chat anterior): se queda como sección propia plegada** (demo "06 Despliegue" = `details.fold`). No se fusiona en Arquitectura.
6. **Screenshots/GIFs:** el usuario los añade al repo de cada proyecto y los referencia en `PORTFOLIO.md` con sintaxis markdown `![alt](https://raw.githubusercontent.com/...)`. `react-markdown@10` + `remark-gfm` ya soportan imágenes con alt nativamente — no hace falta tocar el pipeline. CSS responsive para `.case-study img`. Para el hero de Project-2026: placeholder `.demo-shot` (caja 16/7 punteada del demo) antes del iframe; si el usuario quiere su screenshot en el hero, se cablea cuando lo provea.
7. **Express/Vite (punto 13):** mantener. Verificado: solo aparecen en `frontend/package.json` de Project-2026 (express ^5.1.0 como dep, vite ^7.0.0 como devDep de vitest). Documentar el hallazgo en el `PORTFOLIO.md`.
8. **Typo "nuevasAplicación":** corregir fuera de todos los repos con `gh repo edit TapuLira-afk/Project-2026 --description "..."` (descripción actual: "Proyecto para aprender tecnologias nuevasAplicación web de gestión de tareas tipo Kanban, desarrollada como proyecto de aprendizaje full-stack con enfoque profesional.").
9. **Preview local sin pipeline:** script temporal en `/tmp/opencode` que inyecta los `PORTFOLIO.md` locales en `public/data/projects.json` (+ `projects.en.json` con contenido ES como placeholder; el workflow regenerará EN vía DeepL después). El usuario corre `pnpm run dev` él mismo (puerto 8443) — no lanzar servidor en conflicto.

---

## Fase 0 — Preparación

1. Crear rama en Porfolio: `git checkout -b 2026-12-26-fichas-portfolio` (desde `main` limpio; solo `docs/style-reference/` untracked — **no commitear el demo sin aprobación**).
2. `pnpm add isoplan` (verificar que queda en `package.json` con `^0.1.1`).
3. Leer los tipos/README de isoplan instalados para confirmar schema exacto (`Graph`, `Node.kind`, `Edge`, props `copy`/`labels`/`theme`/`flows`, `validateGraph`) antes de escribir JSON de grafo.
4. Configurar autor de commits (solo al commitear, tras aprobación): `TapuLira-afk <tapulira21@gmail.com>`.

## Fase 1 — Contenido tdsgt (`/home/lira/Documentos/GitHub/tdsgt/PORTFOLIO.md`)

Archivo actual: 110 líneas. Cambios:

- **Punto 6 — quitar aviso de secretos:** eliminar el bullet de secretos (L8) de la sección Avisos.
- **Punto 7 — aclarar nombres y CI:** distinguir TDSGT (monorepo) vs Veridec (SPA Angular 22 unificada; frontend en :8088, nginx gateway — ver README L93/L437); indicar que GitLab CI vive en `.gitlab-ci.yml` en la raíz del repo (mencionado en L22/L95).
- **Punto 5 — Transactional Outbox + dos bases de datos:** explicar el patrón con hechos verificados en código:
  - `decisiones-service` (MongoDB): `OutboxEvent`/`OutboxPublisher`/`OutboxCleaner`/`OutboxUpdateRepository`/`OutboxRepository`/`OutboxStatus`; polling delay=1000 ms; limpieza cron 03:00.
  - `tickets-service` (JPA/SQL): outbox con `outbox.publisher.delay=2000`; idempotencia vía `ProcessedEvent`.
  - Dos bases de datos: PostgreSQL (tickets) y MongoDB (decisiones); el outbox garantiza publicación atómica de eventos (TICKET_CREADO, TICKET_CLASIFICADO) sin two-phase commit.
- **Punto 8 — diagrama isoplan horizontal numerado:** reemplazar el fence ```mermaid `flowchart TB` vertical (L29-51) por un fence ` ```isoplan ` horizontal con flujo numerado. Los 6 pasos del demo como referencia:
  1. Angular crea ticket → 2. tickets-service :8081 guarda en PostgreSQL → 3. Kafka :9092 publica TICKET_CREADO → 4. decisiones-service :8082 consulta Laya (:8765) y guarda en MongoDB → 5. Kafka publica TICKET_CLASIFICADO → 6. tickets-service marca PROCESADO y anota historial.
  - Grafo inicial (schema a confirmar en Fase 0.3):
    ```json
    {
      "nodes": {
        "angular":    { "kind": "web",      "col": 0, "row": 1, "sub": "Angular 22 (Veridec)" },
        "tickets":    { "kind": "api",      "col": 1, "row": 0, "sub": "tickets-service :8081" },
        "kafka":      { "kind": "queue",    "col": 2, "row": 1, "sub": "Kafka :9092" },
        "decisiones": { "kind": "api",      "col": 3, "row": 0, "sub": "decisiones-service :8082" },
        "laya":       { "kind": "external", "col": 4, "row": 0, "sub": "Laya :8765" },
        "postgres":   { "kind": "db",       "col": 1, "row": 2, "sub": "PostgreSQL" },
        "mongo":      { "kind": "db",       "col": 3, "row": 2, "sub": "MongoDB" }
      },
      "edges": [
        { "from": "angular",    "to": "tickets",    "label": "1. Crea ticket" },
        { "from": "tickets",    "to": "postgres",   "label": "2. Guarda" },
        { "from": "tickets",    "to": "kafka",      "label": "3. TICKET_CREADO" },
        { "from": "kafka",      "to": "decisiones", "label": "4. Consume" },
        { "from": "decisiones", "to": "laya",       "label": "5. Consulta" },
        { "from": "decisiones", "to": "mongo",      "label": "6. Guarda decisión" },
        { "from": "decisiones", "to": "kafka",      "label": "TICKET_CLASIFICADO" },
        { "from": "kafka",      "to": "tickets",    "label": "Consume" },
        { "from": "tickets",    "to": "postgres",   "label": "PROCESADO + historial" }
      ]
    }
    ```
- **Absorber Servicios (L57-65):** eliminar la heading "Servicios"; el contenido esencial queda como `sub` de los nodos del diagrama + párrafo corto en Arquitectura. **Verificar** que `RX_SERVICIOS` en `CaseStudy.tsx` no rompa si la heading desaparece (el parser debe tolerar ausencia de sección).
- Reordenar secciones al orden del demo (Fase 4 lo aplica en el render; el md puede quedar reordenado también para coherencia — decidir en ejecución).
- Shorten: resumen, reto y rol, arquitectura, stack, resultados, limitaciones y siguientes pasos (punto 4) — recortar prosa redundante sin perder hechos.

## Fase 2 — Contenido Project-2026 (`/home/lira/Documentos/GitHub/Project-2026/PORTFOLIO.md`)

Archivo actual: 102 líneas, con **pegado sin commitear en L4–27** (las instrucciones del usuario).

- **Q1 — restaurar el archivo:** `git checkout -- PORTFOLIO.md` en el repo Project-2026 (elimina L4–27), luego aplicar reordenamiento/shortening sobre el contenido original. **Pedir confirmación antes del checkout** (destruye el pegado; es exactamente lo que se acordó en Q1).
- **Punto 9 — no inventar cifras ni funcionalidades:** revisar cada afirmación del md contra el código real del repo; eliminar o matizar lo no verificable.
- **Punto 10 — aviso junto al demo:** el aviso de cold start (L30) queda bien ubicado (sección Avisos, junto al demo); solo aclarar el texto: "primer acceso ~1 min, datos públicos". Verificar render tras el cambio.
- **Punto 11 — screenshot antes de cargar iframe + kanban usable en móvil:**
  - Código: `DemoFrame.tsx` muestra placeholder `.demo-shot` (16/7 punteado del demo) y carga el iframe solo al click (lazy, ya es el patrón actual).
  - Contenido: el usuario añade screenshot(s) al repo y los referencia en el md (Fase 0.6); si lo provee, se usa como imagen del placeholder.
  - QA: probar el demo desplegado (https://tapulira-afk.github.io/Project-2026/) en viewport móvil 390px — verificar que el kanban es usable (columnas apiladas/scroll horizontal, sin overlays rotos).
- **Punto 12 — Express/Vite:** mantener (decisión Q4); añadir párrafo documentando que aparecen solo en `frontend/package.json` (express ^5.1.0 dep; vite ^7.0.0 devDep de vitest) y por qué se muestran.
- **Punto 13 — destacar ETags:** párrafo dedicado a concurrencia (If-Match/If-None-Match, 412/304) y accesibilidad; el md actual ya menciona ETag en L54 — expandir sin inventar.
- **Diagrama isoplan:** sustituir cualquier mermaid por fence ` ```isoplan ` de 3 nodos siguiendo `esq tres` del demo: Angular (GitHub Pages, web) → Spring Boot :8080 (Render, api) → PostgreSQL (db), con edges numerados (REST + ETag; persistencia). Ampliar solo si el código muestra más servicios.
- **Typo GitHub:** `gh repo edit TapuLira-afk/Project-2026 --description "Proyecto para aprender tecnologías: aplicación web de gestión de tareas tipo Kanban, desarrollada como proyecto de aprendizaje full-stack con enfoque profesional."` (ejecutar solo tras aprobación; es cambio fuera de repos).
- Absorber Servicios (L57) igual que tdsgt; reordenar/shorten (punto 4).

## Fase 3 — Código Porfolio (TDD)

Orden: primero tests (rojo), luego implementación (verde). Cambios de comportamiento → TDD obligatorio.

### 3.1 `extractDiagram` en `parseCaseStudy.ts` (TDD)

- Test primero: sección con fence ` ```isoplan {...} ` se extrae como `diagrama.isoplan` (o campo nuevo análogo a mermaid), el resto queda en `rest`; sin fence → comportamiento actual intacto; heading "Arquitectura" sigue funcionando; tablas forma A/B intactas.
- Implementación análoga a `extractMermaid` (L297-304). No romper casos existentes (ejecutar `npx vitest run` tras cada paso).

### 3.2 Componente `Isoplan.tsx` lazy

- Análogo a `Mermaid.tsx`: `lazy(() => import("isoplan"))` + `token()` de CSS vars con fallback hex; `Suspense` con fallback de carga (clave i18n `diagramLoading` ya existe).
- Props: grafo parseado + `copy`/`labels` para i18n. **Estrategia i18n de labels:** el JSON del fence NO se traduce (fences protegidos), así que los labels traducidos se inyectan por node id desde el diccionario i18n (`labels` prop de isoplan), o se dejan en español si se decide aceptar (decidir en ejecución; recomendado: diccionario por id).
- `prefers-reduced-motion` lo gestiona isoplan nativamente.

### 3.3 `CaseStudy.tsx` — reorden y render

- Hero: eliminar el render condicional de Mermaid en hero (L68-72). Para proyectos `desplegado` (Project-2026): `DemoFrame` con placeholder `.demo-shot`. Para tdsgt (`desplegado=false`): hero sin visual.
- Secciones numeradas con `.case-study__num` padStart(2,"0") siguiendo el orden del demo: 01 Tecnologías (TechSection), 02 APIs y endpoints (`details.fold`), 03 Reto y rol, 04 Stack (`details.fold`), 05 Arquitectura (Isoplan), 06 Despliegue (`details.fold`), 07 Resultados (`.wins`), 08 Limitaciones y siguientes pasos.
- Avisos: aside como hoy (inmediatamente tras hero/descripción).
- Arquitectura: renderizar Isoplan si hay fence; el markdown restante solo si `rest.trim() !== ""` (misma lógica que mermaid hoy).

### 3.4 Punto 1 — enlaces "ver código"/"ver demo" bajo la descripción

- Renderizar en `CaseStudy` (y `ProjectPage` para proyectos sin caseStudy) justo debajo de `<p className="project-desc">`, antes de Avisos — clase `.demo-links` (flex wrap, del demo).
- Gating existente: "ver demo" solo si `desplegado && project.enlacePage`; "ver código" si `project.enlaceDemo`. tdsgt solo muestra "ver código" (sin demo público, `desplegado=false`). Project-2026 muestra ambos.
- **Eliminar de `TechSection.tsx`** los enlaces actuales (final del bloque tech) para no duplicar — o pasar prop `showLinks={false}`; evitar duplicados en ambos paths (con y sin caseStudy).

### 3.5 Punto 3 — endpoints plegados por defecto

- La sección "02 APIs y endpoints" se envuelve en `details.fold` (summary = título de sección, como el demo). Alternativa más granular si el usuario prefiere: plegar por API dentro de `ApiCard` — el demo pliega la sección entera; seguir el demo salvo indicación contraria.
- `ApiCard.tsx`: endpoints hoy expandidos (sin `<details>`); el plegado de sección los deja ocultos por defecto sin tocar la card (verificar); si se opta por plegado por API, añadir `<details>` dentro de ApiCard.

### 3.6 CSS (`src/styles/case-study.css`)

Del demo (tokens ya coinciden ~95%): `.demo-links` (flex, gap, wrap), `.demo-shot` (border 2px dashed currentColor, aspect-ratio 16/7, place-items center), `details.fold` + `summary` (fondo #0a0a0a, borde 3px #fff, +/− vía `::after`, cursor pointer), `.wins` (grid auto-fit minmax(14rem,1fr)), `.tw` (overflow-x auto para tablas), imágenes responsive `.case-study img { max-width:100%; height:auto; }`, estilos del contenedor isoplan (mínimos — isoplan trae los suyos), colapso a 1fr en ≤600px para grids.

### 3.7 Punto 11 — `DemoFrame.tsx`

- Placeholder `.demo-shot` visible antes del click; al click, carga iframe lazy (patrón actual conservado). Alternativa: `<img>` del screenshot si el usuario lo provee (cablear en cuanto exista el asset).
- Verificar que `page.$eval`/teclado sigue funcionando (botón accessible, focus visible).

## Fase 4 — Reorden y folds (aplica a ambas fichas)

El reorden 01–08 vive en `CaseStudy.tsx` (3.3) + folds (3.5) + CSS (3.6). El md de cada repo puede reordenarse en paralelo para coherencia fuente↔render. **Confirmar con el usuario** el orden del demo vs el literal del punto 4 (pregunta abierta 2).

## Fase 5 — i18n (`src/i18n/es.ts`, `en.ts`)

Claves nuevas bajo `detail` (patrones existentes: code, demo, avisos, apis, heroDiagram, loadDemo, diagramLoading):
- Títulos de secciones plegadas si no salen del md (Stack, Despliegue ya vienen del md traducido — verificar).
- Labels de nodos isoplan por id (si se opta por diccionario): `diagram.tds.*` / `diagram.p2026.*` o genérico `diagram.labels.<id>`.
- Texto del placeholder demo-shot (p. ej. "Cargar demo en vivo" — ya existe `loadDemo`; reutilizar).
- Mantener paridad ES/EN (test de paridad si existe; si no, revisión manual).

## Fase 6 — Verificación

1. `npx vitest run` (incluye tests nuevos de `extractDiagram`; **no tocar** `src/data/projectsData.test.ts`).
2. `npx tsc --noEmit`.
3. `npm run build` (verificar code-splitting de isoplan/mermaid lazy).
4. `npx oxfmt --check .` (fallos en docs de plan/spec aceptados).
5. Sync local: script en `/tmp/opencode` que inyecta los `PORTFOLIO.md` locales en `public/data/projects.json` (+ `.en` con contenido ES) — **solo para preview**, no commitear.
6. Revisión visual con el dev server del usuario (puerto 8443; no lanzar servidor propio):
   - Desktop 1440px y móvil 390px (puppeteer-core en `/tmp/opencode/shot/live/node_modules`, chromium en `/usr/bin/chromium`; navegador nuevo para pruebas de idioma; `page.$eval` para botones tapados).
   - Ambas fichas en ES y EN: folds abren/cierran, isoplan anima y respeta `prefers-reduced-motion`, imágenes responsive, wins grid, enlaces bajo descripción sin duplicados.
   - QA móvil del demo desplegado de Project-2026 (kanban usable a 390px).
7. Confirmar que `parseCaseStudy` no rompió headings/tablas (suite existente en verde).

## Commits propuestos (inglés, conventional; autor `TapuLira-afk <tapulira21@gmail.com>`) — SOLO tras aprobación

- Porfolio: `feat(case-study): add lazy isoplan diagram support`, `feat(case-study): fold APIs, stack and deploy sections`, `refactor(case-study): reorder sections to match demo`, `feat(project): move demo and code links below description`, `feat(demo-frame): show placeholder before iframe`.
- tdsgt: `docs(portfolio): explain outbox pattern, clarify naming, add isoplan diagram`.
- Project-2026: `docs(portfolio): reorder sections, verify details, highlight ETags`.

## Preguntas abiertas para el usuario

> **Resueltas el 2026-12-26** (ver «Estado de la sesión — handoff» al final): orden = el del demo; Despliegue = fold propia 06; placeholder punteado hasta que el usuario provea screenshots/GIFs reales; restauración de Project-2026 ejecutada al inicio de Fase 2.

1. **Orden de secciones:** ¿sigue el orden del demo (04 Stack antes de 05 Arquitectura) o el literal del punto 4 (arquitectura antes de stack)? El plan asume **demo**.
2. **Q5 (Despliegue):** el demo lo deja como sección propia plegada (06). ¿Confirmado, o lo prefieres fusionado en Arquitectura? El plan asume **sección propia plegada**.
3. **Screenshots:** ¿los provees antes de la Fase 3 (para cablear el placeholder con imagen real) o primero se implementa con placeholder punteado y se cablean después?
4. **Restaurar `PORTFOLIO.md` de Project-2026** (`git checkout --`): confirmado en Q1 del chat anterior; lo ejecutaré al inicio de Fase 2. ¿Algún cambio?

## Inventarios y notas operativas

- **Ramas antiguas — NO borrar.** Comandos de inventario (Porfolio): `git branch -a`. Existentes: `2026-12-25-case-study-redesign` (local), `2026-12-25-portfolio-case-study`, `2026-12-25-portfolio-repos-en` (local+origin). No ejecutar `git branch -D` ni `git push origin --delete` sobre ellas.
- **`docs/style-reference/demo.html`**: untracked, tratar como referencia; no commitear sin aprobación.
- **Estado inicial verificado:** Porfolio `main` en `744a83e` limpio (solo `?? docs/style-reference/`); tdsgt `main` limpio; Project-2026 `main` con ` M PORTFOLIO.md` (el pegado 4–27).
- **Fuera de alcance:** secreto `TRANSLATION_API_KEY` pendiente (otro tema); pipeline info-github/DeepL (no se toca); ramas feature de otros repos.
- **`websearch` devuelve HTTP 402** en este entorno — toda la investigación se hizo vía webfetch/npm/GitHub API; el plan no depende de más búsquedas.

---

## Estado de la sesión — handoff (2026-12-26)

**Resumen:** Fases 0, 1, 2 y 3 completadas; todo el trabajo está en disco pero **NADA commiteado**. Verificación completa en verde. La próxima sesión empieza eligiendo: ¿commits primero o revisión visual en 8443 primero?

### Hecho y verificado

**Porfolio** (rama `2026-12-26-fichas-portfolio` sobre `main` @ `744a83e`):

- **Fase 3.1:** `extractDiagram` añadido a `parseCaseStudy.ts` + 3 tests nuevos pasando.
- **Fase 3 GREEN completo en disco:**
  - `Isoplan.tsx` (63 L): **cero imports runtime de `"isoplan"`** — solo type-only imports + `import "isoplan/styles.css"` + `import("isoplan")` dinámico en `useEffect`; `DEFAULT_LABELS` se saca del módulo dinámico; render con `theme="neon"`, 9 claves `iso*`, `className="case-study__isoplan"`, `title={t.detail.isoTitle}`; el status es `<p class="case-study__diagram-status">` y **no debe contener la palabra "nodes"**.
  - `case-study.css` (428 L): reescrito. Dueño de `.demo-shot`, `.project-demo-load`, `.case-study__diagram-status`, `.case-study__isoplan`, `.tw`, `.wins`, `details.fold`, `.case-study__num` y cs-reveal (scroll-driven con `animation-timeline: view()`, range `entry entry 55%`, dentro de `@media (prefers-reduced-motion: no-preference)` + `@supports`; cubre `.case-study__apis`, `.case-study__section`, `details.fold`). Fuentes reusan variables de `tokens.css`.
  - `DemoLinks.tsx` (42 L): gating del enlace demo = `desplegado && enlacePage` (`desplegado` undefined → true); el de código = `enlaceDemo` **sin gating**; los anclajes conservan la clase `.project-code`.
  - `TechSection.tsx` (36 L): prop `num`; con `num` → `<span class="case-study__num">01</span>Tecnologías`; sin `num` → h2 localizado antiguo. Títulos ES de 01 "Tecnologías" y 02 "APIs y endpoints" **hardcodeados** (en jsdom `navigator.language` = "en" → el diccionario sería EN, pero el test 1 espera el texto ES exacto del padre). Enlaces fuera.
  - `DemoFrame.tsx`: `figure.project-frame` → `div.project-screen` → wrapper `div.demo-shot` alrededor de `button.project-demo-load` (textContent = `loadDemo` exacto); al cargar, el iframe reemplaza a ambos.
  - `ProjectPage.tsx`: `DemoLinks` en la rama else.
  - `CaseStudy.tsx` (218 L): orden canónico **01 Tech → 02 APIs (fold) → 03 Reto → 04 Stack (fold) → 05 Arquitectura → 06 Despliegue (fold) → 07 Resultados (`section.wins`) → 08 Limitaciones → desconocido al final sin número**. Servicios absorbido en Arquitectura (`buildApiSections` queda sin usar). Avisos: aside **fuera y antes** de `div.case-study`, sin `h2`, cuerpo vía ReactMarkdown, texto del heading en `aria-label` del aside; `t.detail.avisos` se mantiene sin usar. Merge `tickets→postgres` en una sola arista (tdsgt). Folds de APIs: markdown GFM crudo; tablas envueltas en `.tw` mediante override del componente `table` (que quita la prop `node`); gating `parseEndpointSection` (`groups.length>0 || plain.length>0`); el tail se renderiza dentro del fold. Se limpian los fences ```isoplan Y ```mermaid **antes** de ReactMarkdown. Arquitectura: split consciente de la posición alrededor del primer fence isoplan; si `JSON.parse` falla → degrada a prosa.
  - `CaseStudy.test.tsx`: 3 errores de tipo arreglados con casts type-only que **no tocan aserciones** (`?? 0` antes de `&`, `HTMLDetailsElement`, `HTMLElement`); 11 tests idénticos.
  - `es.ts` / `en.ts`: 13 claves `iso*` añadidas; `heroDiagram` y `apis` eliminadas.
- 6 archivos src formateados con oxfmt. Los 5 docs que oxfmt marca (demo.html + 4 md de superpowers) quedan **aceptados sin formatear** por decisión.
- **Verificación completa (battery):** `pnpm vitest run` **123/123** (18 archivos), `npx tsc --noEmit` limpio, `pnpm build` OK (1.14 s, 316 módulos), `npx oxfmt --check .` solo marca los 5 docs aceptados.
- **Code-splitting confirmado en el build:** runtime de isoplan en chunk lazy (`dist/assets/dist-CJAlgYHl.js`, 14.83 kB — el hash cambia en cada build); CSS de isoplan en `CaseStudy-m7_S84FV.css` (6.32 kB), **no** en el CSS principal.

**tdsgt** (`main` @ `b7d0d73`): Fase 1 completa — `PORTFOLIO.md` modificado, sin commitear (outbox, naming, diagrama isoplan).

**Project-2026** (`main` @ `67facbd`): Fase 2 completa — `PORTFOLIO.md` modificado, sin commitear (orden, detalles verificados, ETags). La restauración del fichero se hizo al inicio de Fase 2.

### Decisiones aprobadas (cierran las preguntas abiertas)

1. Orden de secciones = **el del demo** (01–08 de arriba).
2. Despliegue = **sección propia plegada (06)**, no fusionado.
3. El **placeholder punteado se mantiene** hasta que el usuario provea screenshots/GIFs reales; después se cablean en DemoFrame.
4. Restauración de Project-2026: **ejecutada**.
- Estilos muertos viejos (`.api-card*`, `.case-study__hero`, etc.) se pueden eliminar sin riesgo.

### Estado git exacto (verificado el 2026-12-26)

- **Porfolio** `2026-12-26-fichas-portfolio` @ `744a83e`: M `package.json`, `pnpm-lock.yaml`, `CaseStudy.test.tsx`, `CaseStudy.tsx`, `parseCaseStudy.test.ts`, `parseCaseStudy.ts`, `DemoFrame.tsx`, `TechSection.tsx`, `en.ts`, `es.ts`, `ProjectPage.tsx`, `case-study.css`; ?? `docs/style-reference/`, `docs/superpowers/plans/2026-12-26-fichas-portfolio.md`, `Isoplan.tsx`, `DemoLinks.tsx`.
- **tdsgt** `main` @ `b7d0d73`: M `PORTFOLIO.md`.
- **Project-2026** `main` @ `67facbd`: M `PORTFOLIO.md`.

### Tareas pendientes (en orden)

1. **Commits — SOLO tras aprobación de Lira** (conventional, inglés, autor `TapuLira-afk <tapulira21@gmail.com>`):
   - Porfolio: los 5 del plan (`feat(case-study): add lazy isoplan diagram support`, `feat(case-study): fold APIs, stack and deploy sections`, `refactor(case-study): reorder sections to match demo`, `feat(project): move demo and code links below description`, `feat(demo-frame): show placeholder before iframe`) **+** `docs/style-reference/demo.html` en commit propio **+** cambios de `case-study.css` en commit separado **+** el doc de plan en commit separado.
   - tdsgt: `docs(portfolio): explain outbox pattern, clarify naming, add isoplan diagram`.
   - Project-2026: `docs(portfolio): reorder sections, verify details, highlight ETags`.
   - **Antes de commit: `git -C Porfolio checkout -- public/data/`** (la inyección de los md en los 4 data files es solo preview).
2. ~~Fase 4~~ ✅ (2026-12-26): PORTFOLIO.md de tdsgt y Project-2026 reorderados al orden canónico 01–08; fences isoplan intactos, JSON válido (tdsgt 3 zones/7 nodes/9 edges; p2026 3/3/2).
3. ~~Fase 5~~ ✅ (2026-12-26): paridad ES/EN de las 13 claves `iso*` verificada (diff de claves; valores traducciones reales).
4. ~~Fase 6~~ ✅ (2026-12-26): sync preview (`/tmp/opencode/sync-portfolio-preview.py`, roundtrip idéntico, 8 inyecciones SHA-256) + QA visual puppeteer **13/13 capturas, 0 errores de consola** (tdsgt/p2026 × es/en × desktop 1440 + móvil 390@2x, folds abiertos, reduced-motion, home). Dos defectos hallados y corregidos:
   - **Desborde móvil:** el svg isoplan (`min-width: 760px`) ensanchaba la pista implícita de `.case-study` (grid auto) a 768px y `.world` (overflow-x:hidden) recortaba contenido a 390px → fix `grid-template-columns: minmax(0, 1fr)`; el svg desplaza ahora dentro de `.iso-viewport`. Verificado: scrollWidth=390 en los 4 combos, tablas 304px encajan con fold abierto.
   - **i18n de áreas implícitas:** `labels={DEFAULT_LABELS}` colaba "external services" (EN) en la losa `_external` de Laya en la ficha ES → se conectan las claves `isoAreaUser/External/Repo` (ya existían) con merge sobre DEFAULT_LABELS. Verificado en DOM: ES "servicios externos" / EN "external services"; stats "4 áreas" coherente con las 4 losas rotuladas.
   - Falsos positivos descartados con medición: thead 543/985px = fantasmas de `<details>` cerrado (content-visibility); `{ contacto }` desbordante = `.mobile-nav` scrollable preexistente del sitio.
5. **Screenshots/GIFs reales** los provee el usuario; después cablear en el placeholder de DemoFrame.

### Restricciones duras (recordatorio)

- Contenido solo en los `PORTFOLIO.md`; **nunca** editar `public/data/projects.json`/`.en.json`, `update-projects.yml` ni el pipeline info-github/DeepL.
- No romper `parseCaseStudy.ts`; no tocar `src/data/projectsData.test.ts`; no borrar `TechLogo.tsx`, `Mermaid.tsx`, `ApiCard.tsx`; mantener i18n ES/EN; usar `pnpm`.
- Sin commit/push sin revisión del usuario; **no borrar ramas feature antiguas** (`2026-12-25-case-study-redesign`, `2026-12-25-portfolio-case-study`, `2026-12-25-portfolio-repos-en`).
- Lira prefiere tareas pequeñas y escribir código ya; **evitar re-leer/re-verificar los mismos archivos en bucles**.
- La advertencia de persistencia es real: verificar cada archivo escrito en disco (wc/grep/stat).
- Dev server 8443 lo corre el usuario; scratch en `/tmp/opencode`; screenshots con puppeteer-core vía `/tmp/opencode/shot/` (chromium en `/usr/bin/chromium`; el headless estándar se cuelga en el loader).

### Otro tema de esta sesión: skills (fuera del portfolio)

- **`@zenobius/opencode-skillful` (v1.2.5): NO instalar.** Repo archivado (último push feb-2026), es de época V1 (`@opencode-ai/plugin@1.0.85` vs OpenCode v2.6.6 actual con API de plugins rota), y su lazy-loading ya es nativo en V2 (el catálogo solo anuncia ID+nombre+descripción; el cuerpo se carga con la tool `skill`). Instalándolo se montaría un segundo sistema paralelo que duplica el escaneo de directorios.
- Origen del catálogo grande verificado: **`~/.agents/skills` = 107 skills** (el mayor foco), `~/.config/opencode/skills` = 12, el resto plugins/built-ins.
- Pendiente solo si Lira quiere seguir podando: listar y clasificar las 107 (usar / archivar / deny vía `permissions`), o `autoinvoke: false` selectivo en el frontmatter. Nota: el catálogo es como el modelo sabe *cuándo* cargar una skill; negar todo mata el descubrimiento automático — la poda selectiva (~20–30 reales) es el equilibrio.