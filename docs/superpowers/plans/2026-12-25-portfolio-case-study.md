# Plan: fichas de caso de estudio en el portafolio

**Fecha:** 2026-12-25
**Spec:** `docs/superpowers/specs/2026-12-25-portfolio-case-study-design.md` (aprobado)

## Goal

Cada proyecto insignia (tdsgt, Project-2026) muestra en su ficha una página de caso de
estudio curada (`PORTFOLIO.md` por repo): markdown con tablas GFM + diagramas mermaid
temeados, callout de «Avisos» y demo en iframe bajo demanda. La API `info-github`
expone el campo `caseStudy` (markdown o `null`) y lo traduce con DeepL protegiendo los
bloques de código; el default de `useProjects()` fusiona `projects.json` +
`proyectos.json`, arreglando de paso que tdsgt no abriera su ficha.

## Architecture

```
PORTFOLIO.md (repo) ──> info-github
                          buildInfo: leerPortafolio(repo) -> info.caseStudy
                          buildInfoList: traduce caseStudy protegiendo fences ```
                          DTO record (10 campos) -> JSON (workflow, sin cambios)
Porfolio
  useProjects() default  -> fusiona projects.json + proyectos.json (Map por name)
  ProjectPage            -> <Suspense> CaseStudy (react-markdown + remark-gfm)
                              -> bloque ```mermaid -> import("mermaid") dinámico
                              -> splitAvisos() -> callout «Avisos»
                            demo: placeholder + botón -> iframe bajo demanda
```

## Tech Stack

- **info-github:** Java + Spring Boot 3, kohsuke github-api, MapStruct, Lombok,
  JUnit 5 + Mockito. Tests: desde `github/` con `GH_API_TOKEN=dummy ./mvnw test`.
- **Porfolio:** Vite 8 + React 19 + TypeScript 5.7, Vitest + Testing Library + jsdom.
  CSS propio en `src/styles/*.css` (Tailwind instalado pero sin usar en la UI real);
  componentes con export default. Gestor: **pnpm** (existe `pnpm-lock.yaml`).
  Nuevas deps: `react-markdown`, `remark-gfm`, `mermaid`.

## Review Focus

- La traducción de `caseStudy` **nunca** toca el interior de los fences ` ``` ` (byte a
  byte intactos: mermaid, JSON, config).
- La fusión del hook da **prioridad a `proyectos.json`** en duplicados (Project-2026
  está en ambos ficheros) y `Exercises` sigue viendo lo mismo.
- `mermaid` y `react-markdown` quedan en chunks **diferidos** (el build lo muestra).
- Sin `PORTFOLIO.md` / sin `caseStudy` / sin clave DeepL → degrada sin error.
- No se toca `src/data/projectsData.test.ts` ni el workflow `update-projects.yml`.

## Context

- Commits **en inglés**, estilo conventional; autor
  `TapuLira-afk <tapulira21@gmail.com>` (`git commit --author="TapuLira-afk <tapulira21@gmail.com>"`).
  **Nunca hacer push** sin decisión explícita del usuario.
- TDD obligatorio: rojo → verde → commit en cada cambio de comportamiento.
- `src/data/projectsData.test.ts` falla por preexistencia aceptada: la batería de
  Porfolio debe quedar verde **salvo** ese fichero.
- No borrar `TechLogo.tsx`; no modificar `update-projects.yml` (solo verificar).
- Spring 7: `MockClientHttpRequest.execute()` es `final` → si hace falta mock de HTTP,
  usar una implementación propia `CapturingRequest implements ClientHttpRequest` (no
  mockees `MockClientHttpRequest`).
- `TranslationService.translate(texto, lang)` devuelve el **original** si falta la clave
  o falla. El secret `TRANSLATION_API_KEY` aún no existe: sin él los `.en` salen en
  español sin error (no bloquea este plan).
- La API solo verá `PORTFOLIO.md` **tras el push** a GitHub (decisión del usuario). Los
  JSON con `caseStudy` se regeneran después, manualmente (fuera de este plan).
- Dev server de Porfolio ya corriendo en `http://localhost:8443/Porfolio/` (no
  arrancarlo); ruta de ficha: `#/proyecto/<slug>`. Capturas con scripts puppeteer-core
  en `/tmp/opencode/shot/`.
- `PORTFOLIO.md` de tdsgt y Project-2026 ya están redactados y aprobados (untracked en
  cada repo).

---
## Task 1 — info-github: campo `caseStudy` expuesto en la API

**Repo:** `/home/lira/Documentos/GitHub/info-github` (el módulo Maven está en `github/`).

### RED — tests que fallan

1. `src/test/java/com/info/github/Application/utils/GithubInfoFactoryImplTest.java`:
   - Actualizar los 5 `new Info(...)` posicionales de 8 args (líneas ~33, 46-47, 62-63,
     81-82, 96) añadiendo `null` como noveno arg (así compilan con el constructor nuevo).
   - Test nuevo: `buildInfo` rellena `caseStudy` leyendo `PORTFOLIO.md`: mock de
     `GHRepository.getFileContent("PORTFOLIO.md")` que devuelva un `GHContent` mockeado
     cuyo `read()` sea un `ByteArrayInputStream` con contenido UTF-8 (p. ej.
     `"# Ficha\n\nhola"`); asertar que `info.getCaseStudy()` contiene ese contenido.
   - Test nuevo: si `getFileContent` lanza `IOException` (fichero inexistente),
     `buildInfo` **no lanza** y `caseStudy` es `null`.
2. `src/test/java/com/info/github/Infraestructure/Adapter/mapper/GitHubInfoMapperTest.java`:
   - Los 2 `new Info(...)` de 8 args pasan a 9 (último arg `null` o valor de prueba).
   - Test nuevo: `toDto` lleva el `caseStudy` del `Info` al DTO (mismo valor).
3. `src/test/java/com/info/github/Infraestructure/controller/GitHubControllerTest.java`:
   - Los 2 `new GithubInfoResponseDto(...)` posicionales de 9 args (líneas ~66-73 y
     ~122-129) ganan un décimo componente (p. ej. `null` / ficha de prueba).
   - Ampliar la validación de la respuesta con `jsonPath` de `caseStudy`, espejando la
     aserción que ya existe para `description`.

Ejecutar `GH_API_TOKEN=dummy ./mvnw test` desde `github/` → **falla** (el campo aún no
existe).

### GREEN — implementación

1. `Domain/model/Info.java`: campo nuevo con setter propio (como `description`):

   ```java
   @Setter
   private String caseStudy;
   ```

   y noveno parámetro `String caseStudy` (el último) en el constructor explícito de 8
   args, con su asignación.
2. `Infraestructure/Adapter/dto/in/GithubInfoResponseDto.java`: décimo componente
   `String caseStudy` al final del record.
3. `Infraestructure/Adapter/mapper/GitHubInfoMapper.java`, en `toInfo`:
   `@Mapping(target = "caseStudy", ignore = true)` (al lado del `ignore` de
   `tecnologias`). `toDto` se resuelve solo por nombre: no tocar.
4. `Application/utils/GithubInfoFactoryImpl.java`:
   - Añadir `@Slf4j` (+ import `lombok.extern.slf4j.Slf4j`), imports `GHContent` y
     `StandardCharsets`, y la constante
     `private static final String PORTAFOLIO = "PORTFOLIO.md";`.
   - En `buildInfo`, tras `setTecnologias`: `info.setCaseStudy(leerPortafolio(repo));`
   - Método privado replicando el patrón `leer()` de `TecnologiaDetectorImpl`
     (~línea 304):

   ```java
   /** Lee PORTFOLIO.md del repo; null si no existe o falla la lectura (nunca lanza). */
   private String leerPortafolio(GHRepository repo) {
       try {
           GHContent content = repo.getFileContent(PORTAFOLIO);
           if (content == null) return null;
           return new String(content.read().readAllBytes(), StandardCharsets.UTF_8);
       } catch (IOException e) {
           log.debug("PORTFOLIO.md no disponible en '{}': {}", repo.getName(), e.getMessage());
           return null;
       } catch (RuntimeException e) {
           log.warn("Error leyendo PORTFOLIO.md en '{}': {}", repo.getName(), e.getMessage());
           return null;
       }
   }
   ```

5. `GH_API_TOKEN=dummy ./mvnw test` → verde.

### Commit

`feat(info-github): expose caseStudy field read from PORTFOLIO.md`

---
## Task 2 — info-github: traducir `caseStudy` protegiendo los fences

### RED

En `GithubInfoFactoryImplTest`:

1. Test: `buildInfoList(repos, "en")` con un `caseStudy` que combine prosa, una tabla,
   un bloque ` ```mermaid ` y un bloque ` ```json `. Stub de
   `translationService.translate` con `thenAnswer(inv -> "[EN] " + inv.getArgument(0))`.
   Aserciones:
   - el resultado contiene el bloque mermaid y el json **byte a byte** intactos (sin
     prefijo `[EN]` dentro de los fences);
   - la prosa traducida lleva el prefijo;
   - con `ArgumentCaptor` sobre `translate`: **ninguna** llamada capturada contiene
     ` ``` ` ni el código del diagrama.
2. Test: `buildInfoList(repos, "es")` → `translate` no se llama para `caseStudy`
   (en español tampoco se llama para `description`: `verify(..., never())` global).

`GH_API_TOKEN=dummy ./mvnw test` → falla (aún no se traduce `caseStudy`).

### GREEN

En `GithubInfoFactoryImpl.buildInfoList`, junto al bloque de traducción de
`description`:

```java
if (traducir && info.getCaseStudy() != null && !info.getCaseStudy().isBlank()) {
    info.setCaseStudy(traducirProtegido(info.getCaseStudy(), lang));
}
```

Helpers privados (split por líneas; lo que cae entre fences se copia intacto):

```java
/** Traduce solo los segmentos fuera de fences ```...```; el interior queda intacto. */
private String traducirProtegido(String markdown, String lang) {
    StringBuilder out = new StringBuilder();
    StringBuilder segmento = new StringBuilder();
    boolean enFence = false;
    for (String linea : markdown.split("\n", -1)) {
        if (linea.strip().startsWith("```")) {
            traducirSegmento(segmento, out, lang); // vuelca lo pendiente, traducido
            enFence = !enFence;
            out.append(linea).append('\n'); // la línea fence, intacta
            continue;
        }
        if (enFence) {
            out.append(linea).append('\n');
        } else {
            segmento.append(linea).append('\n');
        }
    }
    traducirSegmento(segmento, out, lang);
    return out.toString();
}

private void traducirSegmento(StringBuilder segmento, StringBuilder out, String lang) {
    if (segmento.isEmpty()) return;
    String pedaso = segmento.toString();
    String traducido = translationService.translate(pedaso, lang);
    out.append(traducido != null ? traducido : pedaso);
    segmento.setLength(0);
}
```

Notas: `split("\n", -1)` + `append('\n')` reconstruye el texto sin perder saltos de
línea finales; `translate` ya devuelve el original si no hay clave (no duplicar esa
lógica en el helper).

`GH_API_TOKEN=dummy ./mvnw test` → verde.

### Commit

`feat(info-github): translate caseStudy protecting code fences`

---
## Task 3 — commitear los `PORTFOLIO.md` aprobados

Los ficheros ya están redactados y aprobados por el usuario (hoy untracked):

- `/home/lira/Documentos/GitHub/tdsgt/PORTFOLIO.md` (110 líneas, 3 tablas GFM +
  mermaid `flowchart TB`).
- `/home/lira/Documentos/GitHub/Project-2026/PORTFOLIO.md` (79 líneas, tablas, sin
  mermaid).

En cada repo (antes, `git status` para revisar que solo entra ese fichero):

```bash
git add PORTFOLIO.md
git commit --author="TapuLira-afk <tapulira21@gmail.com>" \
  -m "docs: add curated portfolio case study"
```

**NO hacer push.** La API verá los ficheros cuando el usuario decida pushear.

---

## Task 4 — Porfolio: dependencias y tipo `caseStudy`

**Repo:** `/home/lira/Documentos/GitHub/Porfolio`.

1. Instalar con **pnpm** (existe `pnpm-lock.yaml`; el toolchain está en `.mise.toml`):

   ```bash
   pnpm add react-markdown remark-gfm mermaid
   ```

2. `src/types/projects.ts`: en `ProjectJson` añadir, junto a `tecnologias?`:

   ```ts
   caseStudy?: string | null;
   ```

3. Verificar: `npx tsc --noEmit` sin errores y `npx vitest run` verde salvo
   `src/data/projectsData.test.ts`.

### Commit

`chore(deps): add react-markdown, remark-gfm and mermaid for case study`

---
## Task 5 — Porfolio: el default de `useProjects()` fusiona ambas fuentes

Hoy `useProjects()` (default `projects.json`) deja fuera tdsgt (vive en
`proyectos.json`) → su ficha da «Proyecto no encontrado». Project-2026 está en **ambos**
ficheros: la fusión debe dar prioridad a `proyectos.json` en duplicados.

### RED — tests en `src/hooks/useProjects.test.ts`

El fichero ya tiene helper `loadUseProjects()` (recarga el módulo para limpiar la caché
de módulo) y `fetchMock`. Añadir tests con mock de fetch **consciente de URL**
(`fetchMock.mockImplementation(async (input) => { const u = String(input); ... })`,
resolviendo payloads distintos según el fichero pedido):

1. **Fusión por defecto:** `useProjects()` sin args pide los dos ficheros y devuelve la
   unión ordenada por nivel; un proyecto duplicado por `name` (p. ej. `Project-2026` en
   ambos) sale con la versión de `proyectos.json`.
2. **Arg explícito = fichero único:** `useProjects("proyectos.json")` solo pide ese
   fichero (comportamiento de hoy).
3. **`.en` por fichero con fallback:** con `lang="en"` pide `projects.en.json` y
   `proyectos.en.json`; si uno 404, **ese** fichero cae a su base sin perder el otro.
4. **retry** limpia las claves de caché de ambos ficheros (tras un fallo, reintentar
   vuelve a pedir los dos).

`npx vitest run src/hooks/useProjects.test.ts` → falla.

### GREEN — implementación en `src/hooks/useProjects.ts`

1. Constante `const DEFAULT_FILES = ["projects.json", "proyectos.json"];` (orden: el
   último gana en duplicados).
2. `useProjects(file?: string)`: `const files = file ? [file] : DEFAULT_FILES;`. Para
   cada fichero se conserva la resolución de hoy
   (`lang === "en" ? f.replace(/\.json$/, ".en.json") : f`, con fallback al base).
3. Cargar en paralelo (`Promise.all(files.map(...))` con `fetchProjects(resuelto,
   fallback)` de hoy) y fusionar:

   ```ts
   const byName = new Map<string, Project>();
   for (const list of lists) for (const p of list) byName.set(p.name, p); // último gana
   const merged = [...byName.values()].sort((a, b) => b.level - a.level);
   ```

   (reordenar por nivel tras fusionar, igual que hace `loadFile` por fichero).
4. `retry`: borrar de `cache` las claves resueltas **y** sus fallbacks de **todos** los
   ficheros (bucle sobre `files`).
5. No tocar `fetchProjects`/`loadFile` (siguen cacheando por fichero). `Exercises`
   (`useProjects()` + `useProjects("proyectos.json")`, filtro por nombre
   `!enProyectos.has(p.name)`) sigue siendo correcto con la fusión.

`npx vitest run` → verde salvo el test preexistente.

### Commit

`feat(projects): merge projects.json and proyectos.json in default hook`

---
## Task 6 — Porfolio: componentes del caso de estudio

Nuevos ficheros en `src/components/case-study/`.

### RED

1. `parseCaseStudy.test.ts` — `splitAvisos(md)`:
   - `## Avisos` extrae hasta el siguiente `## ` (o fin de fichero); el `body` conserva
     el resto uniendo lo anterior y lo posterior a la sección.
   - Acepta también `## Notices` y `## Warnings` (los produce la traducción EN).
   - Sin encabezado → `{ avisos: null, body: md }`.
   - Sección `## Avisos` vacía → `avisos: null`.
2. `CaseStudy.test.tsx` (mockeando el módulo `"mermaid"` con `vi.mock`):
   - Quita el H1 inicial (no se pinta).
   - Renderiza tablas GFM (`<table>`) y el callout de avisos con su título i18n.
   - Bloque ` ```mermaid ` → usa el componente `Mermaid`; si `mermaid.render` rechaza →
     fallback `<pre>` con el código fuente.

`npx vitest run src/components/case-study` → falla (no existen todavía).

### GREEN

1. Claves i18n en la sección `detail` de `src/i18n/es.ts` **y** `src/i18n/en.ts`
   (`en.ts` declara `Dict = typeof es` → TypeScript fuerza la paridad):
   - es: `avisos: "avisos"`, `loadDemo: "cargar vista previa"`,
     `diagramLoading: "cargando diagrama…"`.
   - en: `avisos: "notices"`, `loadDemo: "load preview"`,
     `diagramLoading: "loading diagram…"`.
2. `parseCaseStudy.ts`:

   ```ts
   export type CaseStudySplit = { avisos: string | null; body: string };

   export function splitAvisos(md: string): CaseStudySplit {
     const re = /^##\s+(Avisos|Notices|Warnings)\s*$/im;
     const m = re.exec(md);
     if (!m || m.index === undefined) return { avisos: null, body: md };
     const rest = md.slice(m.index + m[0].length);
     const next = rest.search(/^##\s/m);
     const avisos = (next === -1 ? rest : rest.slice(0, next)).trim();
     const body = (md.slice(0, m.index) + (next === -1 ? "" : rest.slice(next))).trim();
     return { avisos: avisos || null, body };
   }
   ```

3. `Mermaid.tsx` (export default, props `{ code: string }`):
   - `useEffect` con `import("mermaid")` **dinámico** (solo se descarga si hay bloque
     mermaid); `mermaid.initialize({ startOnLoad: false, theme: "base", themeVariables })`
     mapeando los tokens de `tokens.css` — resolver las variables con
     `getComputedStyle(document.documentElement).getPropertyValue(...)` y fallbacks hex
     (fondo de nodo `--void`, borde `--space`, texto `--ink`, aristas `--lilac`, fuente
     `--font-pixel`/`--font-hand`); el ajuste fino de colores queda para la verificación
     visual (Task 8).
   - Renderizar con `mermaid.render(id, code)` e inyectar el SVG en un contenedor;
     mientras carga, pintar `t.detail.diagramLoading`; si algo falla →
     `<pre className="case-study__code">{code}</pre>`.
4. `CaseStudy.tsx` (export default, props `{ markdown: string }`):
   - Quitar el H1 inicial: `markdown.replace(/^#\s+[^\n]*\n+/, "")`.
   - `splitAvisos` → callout `<aside className="case-study__avisos">` con
     `<h2>{t.detail.avisos}</h2>` + el markdown de los avisos; el body se renderiza con
     `<Markdown remarkPlugins={[remarkGfm]} components={{ code: ... }}>`.
   - En el renderer de `code`: si `className` contiene `language-mermaid` →
     `<Mermaid code={texto} />` (extraer el texto con
     `Array.isArray(children) ? children.join("") : String(children ?? "")`); si no, el
     `<code>` por defecto.
   - i18n vía `useLanguage()` (el componente se carga diferido, igual que mermaid).

`npx tsc --noEmit` y `npx vitest run src/components/case-study` → verde.

### Commit

`feat(case-study): markdown renderer with avisos callout and lazy mermaid`

---
## Task 7 — Porfolio: `ProjectPage` integra la ficha y la demo bajo demanda

### RED — reescribir los tests de iframe en `src/pages/ProjectPage.test.tsx`

Los tests actuales asumen iframe automático con `desplegado=true`; cambian a **bajo
demanda**. Mock del módulo de la ficha con
`vi.mock("../components/case-study/CaseStudy")` (default export stub que pinta el
markdown recibido) para no arrastrar react-markdown a estos tests.

1. «con desplegado=true mantiene el iframe» → **reescribir**: con `enlacePage: "p"` y
   `desplegado: true`, al renderizar **no hay iframe**; se ve el placeholder con el botón
   `t.detail.loadDemo`; tras `fireEvent.click(boton)` aparece el `<iframe src="p">`.
2. «sin el campo desplegado sigue mostrando la demo» → mismo comportamiento bajo demanda
   (placeholder + botón → iframe).
3. «con desplegado=false» → se mantiene: sin `.project-frame`, sin iframe, sin botón de
   demo ni placeholder.
4. Tests nuevos:
   - con `caseStudy` → se renderiza la ficha (el stub pinta un texto visible) **entre** la
     descripción y la zona de demo;
   - sin `caseStudy` → no se renderiza nada de la ficha.

`npx vitest run src/pages/ProjectPage.test.tsx` → falla.

### GREEN — implementación

1. `ProjectPage.tsx`:
   - `const CaseStudy = lazy(() => import("../components/case-study/CaseStudy"));`
     (a nivel de módulo; solo se descarga si `caseStudy` existe).
   - Entre `<p className="project-desc">` y la zona de demo:

     ```tsx
     {project.caseStudy && (
       <Suspense fallback={null}>
         <CaseStudy markdown={project.caseStudy} />
       </Suspense>
     )}
     ```

   - Demo bajo demanda: estado `const [demoCarga, setDemoCarga] = useState(false);` con
     reset al cambiar de slug (`useEffect(() => setDemoCarga(false), [slug])`). Cuando
     `desplegado`: si `enlacePage` existe → placeholder con botón `{t.detail.loadDemo}`
     que al click monta el `<iframe src={enlacePage}>` (mismo `figure.project-frame` /
     `div.project-screen` y `aria-label` de hoy); sin `enlacePage` → el
     `<span>{t.detail.noDemo}</span>` de hoy. Con `desplegado === false`: nada de
     placeholder ni iframe (como hoy).
   - Los enlaces externos «ver demo» / «ver código» no cambian.
2. CSS nuevo `src/styles/case-study.css`, importado desde `src/index.css` (con el resto
   de `src/styles/*`): tipografía del markdown (encabezados, tablas GFM con bordes y
   `th` destacados, código inline, `<pre>` del fallback de mermaid), callout de avisos
   (borde de acento + fondo sutil con tokens: `--space`, `--lilac`, `--void`),
   contenedor de mermaid centrado, y placeholder de demo (mismo lenguaje visual que
   `project-screen`: fondo `--void`, borde `--space`, botón estilo pad).
3. Verificar: `npx tsc --noEmit`, `npx vitest run` (verde salvo el test preexistente),
   `npm run build` — en la salida del build deben aparecer chunks separados para
   `CaseStudy`/`mermaid` (diferidos, no en el bundle inicial).

### Commit

`feat(project-page): render case study and load demo on demand`

---
## Task 8 — verificación final (workflow, batería completa, sanity visual)

### 1. Workflow sin cambios (solo verificar)

Leer `.github/workflows/update-projects.yml` de info-github y confirmar que **no hay que
tocar nada**: el record DTO serializa `caseStudy` automáticamente (incluido `null`) y el
workflow ya copia los JSON generados. El `jsonPath` del test de controller (Task 1) ya
fija el campo en la respuesta de la API.

### 2. Batería completa

```bash
# info-github (desde github/)
GH_API_TOKEN=dummy ./mvnw test          # verde

# Porfolio
npx tsc --noEmit                        # sin errores
npx vitest run                          # verde salvo src/data/projectsData.test.ts
npm run build                           # build correcto; revisar chunks diferidos
npx oxfmt --check .                     # si falla: npx oxfmt . y revisar git diff
```

Si hubo fixes de formato o tipos: commit conjunto
`style(case-study): formatting and types` (o `chore: …` si solo formato).

### 3. Sanity visual con datos temporales (archivos temporales, se restauran)

Los JSON reales aún no tienen `caseStudy` (se regeneran tras el push). Para verificar el
render **sin** esperar al workflow, inyectar temporalmente el contenido de los
`PORTFOLIO.md` en `public/data/proyectos.json` (tdsgt y Project-2026; tdsgt solo vive ahí
y Project-2026 está en ambos ficheros pero la fusión prioriza `proyectos.json`):

```bash
cd /home/lira/Documentos/GitHub/Porfolio
node -e '
const fs = require("fs");
const f = "public/data/proyectos.json";
const data = JSON.parse(fs.readFileSync(f, "utf8"));
for (const p of data) {
  const md = {
    tdsgt: "/home/lira/Documentos/GitHub/tdsgt/PORTFOLIO.md",
    "Project-2026": "/home/lira/Documentos/GitHub/Project-2026/PORTFOLIO.md",
  }[p.name];
  if (md) p.caseStudy = fs.readFileSync(md, "utf8");
}
fs.writeFileSync(f, JSON.stringify(data, null, 2));
'
```

Capturas con puppeteer-core (script en `/tmp/opencode/shot/`, patrón de las capturas
anteriores del portafolio) contra el dev server ya en marcha:

- `http://localhost:8443/Porfolio/#/proyecto/tdsgt` → ficha abre (antes daba «Proyecto no
  encontrado»), caso de estudio completo: tablas GFM, diagrama mermaid temado, callout de
  avisos, placeholder de demo (sin Pages → sin iframe ni botón de cargar).
- `http://localhost:8443/Porfolio/#/proyecto/project-2026` → caso de estudio + placeholder
  con botón «cargar vista previa»; tras el click, iframe (cold start de Render >95 s:
  esperado, no bloqueante).
- Ajuste fino de `themeVariables` de mermaid y del CSS del callout si la captura lo pide.

**Restaurar los datos al terminar:**

```bash
git checkout -- public/data/proyectos.json
```

---

## Commits

| Repo | Commit | Tasks |
| --- | --- | --- |
| info-github | `feat(info-github): expose caseStudy field read from PORTFOLIO.md` | 1 |
| info-github | `feat(info-github): translate caseStudy protecting code fences` | 2 |
| tdsgt | `docs: add curated portfolio case study` | 3 |
| Project-2026 | `docs: add curated portfolio case study` | 3 |
| Porfolio | `chore(deps): add react-markdown, remark-gfm and mermaid for case study` | 4 |
| Porfolio | `feat(projects): merge projects.json and proyectos.json in default hook` | 5 |
| Porfolio | `feat(case-study): markdown renderer with avisos callout and lazy mermaid` | 6 |
| Porfolio | `feat(project-page): render case study and load demo on demand` | 7 |
| Porfolio | `style(case-study): formatting and types` (solo si hubo fixes) | 8 |

Todos con `--author="TapuLira-afk <tapulira21@gmail.com>"`. **Ningún push** sin decisión
explícita del usuario.

## Fuera de plan (recordatorios)

- **Push + regeneración:** cuando el usuario pushee tdsgt/Project-2026 y desplegue la
  API, los JSON con `caseStudy` reales se regeneran (workflow/manual). Hasta entonces el
  portafolio degradado (sin ficha) es el estado correcto.
- **`TRANSLATION_API_KEY`:** falta crearla en GitHub (secret del repo de la API). Sin
  ella los `.en` salen en español sin error; los `PORTFOLIO.md` traducidos se verificarán
  cuando la clave exista.
- Limpieza opcional: borrar la rama local ya mergeada `2026-12-25-portfolio-repos-en`
  (decisión del usuario).
