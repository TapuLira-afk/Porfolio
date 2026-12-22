# Unificación de tecnologías en la API — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (o subagent-driven-development) para implementar este plan tarea por tarea. Los pasos usan checkbox (`- [ ]`) para tracking.

**Goal:** Que la API `info-github` devuelva una sola lista unificada `tecnologias` (lenguajes de GitHub + frameworks detectados, cada uno con su `svgPath` y `hex`), y que el portfolio pinte **solo esa lista** con `ApiTechIcon`, eliminando el renderizado de logos locales (`TechLogo`) en proyectos — sin bajar Lighthouse.

**Architecture:** Se amplía el catálogo `tecnologias.json` (backend) con entradas de lenguajes (datos simple-icons, mismo formato que las 14 entradas actuales). `TecnologiaDetectorImpl.detectar` mezcla los lenguajes de `repo.listLanguages()` en el mismo `Set<String>` de nombres; el `resolver` existente deduplica (Set) y ordena alfabéticamente, descartando lo no catalogueado. El DTO mantiene `lenguajes` (compatibilidad + fallback). En el portfolio, `ProjectPage` y `CharacterCard` renderizan `tecnologias` de forma exclusiva; si viene vacío/ausente, caen a la UI de hoy (texto).

**Tech Stack:** Portfolio: React 19, Vite, TypeScript, Vitest + Testing Library (jsdom), pnpm. API: Spring Boot (Java 25), kohsuke github-api, Mockito/JUnit 5, Jackson 3, Maven wrapper.

**Spec:** Decisión textual del usuario (2026-12-22): *"Se deben devolver juntas de manera unificadas tecnologias, junto con su imagen como se hacia en el frontend, quitando el renderizado de los logos en el frontend"*. Fallback elegido por el usuario: si `tecnologias` viene vacío, mostrar lo de hoy (sin regresión visual hasta regenerar datos).

## Diseño aprobado

- **Unificación en la API (opción A)**: el catálogo `tecnologias.json` pasa a incluir lenguajes; el detector los mezcla con los frameworks en una sola lista `tecnologias`.
- **`lenguajes` se mantiene** en el DTO/respuesta (compatibilidad con consumidores y fallback de UI).
- **Frontend**: `ProjectPage` y `CharacterCard` pintan solo `tecnologias` con `ApiTechIcon` (icono inline + nombre). Se elimina el uso de `TechLogo` en ambos. Fallback (tecnologías vacío/ausente): UI textual actual (`.char-tags` en tarjetas; `<li>{tag}</li>` sin icono en detalle).
- **Java**: usa el glifo propio ya diseñado en el portfolio (`TechLogo.tsx`, hex `F89820`), porque simple-icons **eliminó** los iconos de `java` y `csharp` (verificado: 404 en develop y ausentes en `simple-icons@16.41.0`).
- **C#**: no entra al catálogo (sin icono). El `resolver` lo descarta; si un repo solo tuviera C#, `tecnologias` quedaría vacío y el fallback mostraría "C#" como texto. Aceptado.
- **Fuera de alcance**: `Tech.tsx` (showcase de skills con datos estáticos propios) conserva `TechLogo`; `techGlyphs.ts` se queda (lo usan `Icons.tsx`).
- **Datos**: `public/data/*.json` actuales tienen `tecnologias: []` → fallback → sin cambio visual hasta que CI regenere (workflow `update-projects.yml` es passthrough, no se toca).

## Global Constraints

- **Sin dependencias nuevas** en ninguno de los dos repos. **Sin CDN**: iconos inline desde el payload.
- UI **idéntica a hoy** cuando `tecnologias` falta o está vacío (`undefined` o `[]`).
- Lighthouse después ≥ antes en las 4 categorías; `accessibility`, `best-practices` y `seo` siguen en `1`. Baseline registrado en la tarea previa sobre este mismo commit (`ae92c5b`): **performance 0.99, resto 1**.
- Commits: conventional commits en español, **uno por tarea**. **No push** (lo hace el usuario).
- No tocar `.github/workflows/*` ni `public/lighthouse-scores.json`.
- Portfolio: usar **pnpm**; `src/components`/`src/pages` con 2 espacios de indentación (oxfmt).
- API: `GH_API_TOKEN=dummy ./mvnw test` desde `github/` (la env es obligatoria por `GithubApplicationTests.contextLoads`). Raíz git: `/home/lira/Documentos/GitHub/17_Armeria_Enunciado/info-github`.
- Los `nombre` del catálogo de lenguajes deben coincidir **exactamente** con los nombres canónicos de GitHub linguist (`HTML`, `CSS`, `JavaScript`, `TypeScript`, `Java`, `PHP`, `Python`, `C`, `C++`, `Go`, `Rust`, `Kotlin`, `Swift`, `Ruby`, `Dart`): el `resolver` hace lookup exacto por nombre.
- `level`/`deriveLevel` sigue calculándose solo con `lenguajes` (decisión previa; no se toca).

## Review Focus

- **Colisión de nombres**: solo se añade `C` (linguist "C"); "C#" no entra (sin icono) → no hay colisión en el mapa exacto del catálogo.
- **Mockito y tests existentes del detector**: `repoCon`/`repoSinManifiestos` NO stubbean `listLanguages()` → el mock devuelve valor por defecto (mapa vacío o null según versión de Mockito). El código nuevo lleva guarda `!= null` → los tests existentes siguen verdes. Strict-stubs: no se añaden stubs sin usar.
- **Deduplicación**: un repo con framework Vue/Svelte y lenguaje "Vue"/"Svelte" produce una sola entrada (Set de nombres).
- **`hex: 000000` (Rust)**: `techColor` aclara los hex oscuros sobre superficie oscura (validado en la tarea previa) → no repetir investigación.
- **Regresión Lighthouse**: el cambio elimina nodos SVG (TechLogo) cuando hay tecnologias y no añade peticiones → neutro o mejor; verificar con audit antes/después (tarea 6).

---

### Task 0: Ramas feature en ambos repos

**Files:** ninguno (solo git).

- [ ] **Step 1: Ramas**

```bash
cd /home/lira/Documentos/GitHub/Porfolio && git status --short && git checkout -b unificacion-tecnologias-api
cd /home/lira/Documentos/GitHub/17_Armeria_Enunciado/info-github && git status --short && git checkout -b unificacion-tecnologias-api
```

Expected: ambos árboles limpios y en rama `unificacion-tecnologias-api`.

- [ ] **Step 2: Registrar baseline de tests**

Run: `cd /home/lira/Documentos/GitHub/Porfolio && pnpm test` y `cd /home/lira/Documentos/GitHub/17_Armeria_Enunciado/info-github/github && GH_API_TOKEN=dummy ./mvnw test`
Expected: todo PASS (29/29 portfolio; 25/25 API). Anotar en el ledger.

---

### Task 1: Ampliar el catálogo `tecnologias.json` con lenguajes (backend)

**Files:**
- Modify: `/home/lira/Documentos/GitHub/17_Armeria_Enunciado/info-github/github/src/main/resources/tecnologias.json` (14 → 29 entradas)

**Interfaces:**
- Consumes: datos de simple-icons `16.41.0` (hex) + SVGs del repo develop (paths); glifo Java de `Porfolio/src/components/ui/TechLogo.tsx`.
- Produces: catálogo con 15 entradas nuevas de lenguaje, formato idéntico al actual (claves `nombre`, `hex`, `svgPath`; indent 2; `ensure_ascii=False`).

- [ ] **Step 1: Obtener los datos (si `/tmp/opencode` no los tiene)**

```bash
mkdir -p /tmp/opencode && cd /tmp/opencode
for icon in html5 css javascript typescript python c cplusplus go rust kotlin swift ruby dart php; do
  curl -sf "https://raw.githubusercontent.com/simple-icons/simple-icons/develop/icons/$icon.svg" -o "$icon.svg" || echo "FAIL $icon"
done
curl -sf "https://cdn.jsdelivr.net/npm/simple-icons@16.41.0/data/simple-icons.json" -o si.json
```

Expected: 14 SVGs + si.json. (Verificado: `java` y `csharp` NO existen en simple-icons → se usan el glifo propio de Java y se omite C#.)

- [ ] **Step 2: Generar las entradas y fusionarlas en el catálogo**

Tabla de entradas (nombre linguist → slug simple-icons → hex, verificados contra `simple-icons@16.41.0`):

| nombre | slug | hex |
|---|---|---|
| HTML | html5 | E34F26 |
| CSS | css | 663399 |
| JavaScript | javascript | F7DF1E |
| TypeScript | typescript | 3178C6 |
| PHP | php | 777BB4 |
| Python | python | 3776AB |
| C | c | A8B9CC |
| C++ | cplusplus | 00599C |
| Go | go | 00ADD8 |
| Rust | rust | 000000 |
| Kotlin | kotlin | 7F52FF |
| Swift | swift | F05138 |
| Ruby | ruby | CC342D |
| Dart | dart | 0175C2 |

Java (glifo propio de `TechLogo.tsx`): `hex F89820`, `svgPath` = la constante `JAVA.path` de `Porfolio/src/components/ui/TechLogo.tsx` (copiar literal).

Script de fusión (añade al final de la lista; no pisa existentes; formato indent 2):

```python
import json, re
si = json.load(open('/tmp/opencode/si.json'))
icons = {i['slug']: i for i in si['icons']}
LANGS = [("HTML","html5","E34F26"),("CSS","css","663399"),("JavaScript","javascript","F7DF1E"),
         ("TypeScript","typescript","3178C6"),("PHP","php","777BB4"),("Python","python","3776AB"),
         ("C","c","A8B9CC"),("C++","cplusplus","00599C"),("Go","go","00ADD8"),("Rust","rust","000000"),
         ("Kotlin","kotlin","7F52FF"),("Swift","swift","F05138"),("Ruby","ruby","CC342D"),("Dart","dart","0175C2")]
path_p = '/home/lira/Documentos/GitHub/17_Armeria_Enunciado/info-github/github/src/main/resources/tecnologias.json'
data = json.load(open(path_p))
existentes = {t['nombre'] for t in data}
for nombre, slug, hexa in LANGS:
    if nombre in existentes: continue
    svg = open(f'/tmp/opencode/{slug}.svg').read()
    m = re.search(r'<path[^>]*\bd="([^"]+)"', svg)
    assert m, f'sin path en {slug}'
    data.append({"nombre": nombre, "hex": hexa, "svgPath": m.group(1)})
java_path = "M4 10h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-5Zm13 1.5h1.5a2.5 2.5 0 0 1 0 5H17v-2h1.5a.5.5 0 0 0 0-1H17v-2ZM8 2c2 1.6 2 2.6 1 4 1.8-.8 2.4-2.2 1.2-4H8Zm4 .5c1.6 1.4 1.5 2.4.5 3.8 1.6-.7 2.1-2.1 1-3.8H12ZM3 21h15v2H3v-2Z"
if "Java" not in existentes:
    data.append({"nombre": "Java", "hex": "F89820", "svgPath": java_path})
json.dump(data, open(path_p, 'w'), indent=2, ensure_ascii=False)
print(len(data), 'entradas')
```

Expected: `29 entradas`.

- [ ] **Step 3: Verificar**

Run: `cd /home/lira/Documentos/GitHub/17_Armeria_Enunciado/info-github/github && python3 -c "import json; d=json.load(open('src/main/resources/tecnologias.json')); print(len(d), sorted(t['nombre'] for t in d))"`
Expected: 29 entradas; los 15 nombres nuevos presentes; las 14 anteriores intactas.

Run: `GH_API_TOKEN=dummy ./mvnw test -q`
Expected: PASS (el constructor del detector carga el catálogo; 25/25).

- [ ] **Step 4: Commit**

```bash
cd /home/lira/Documentos/GitHub/17_Armeria_Enunciado/info-github && git add github/src/main/resources/tecnologias.json && git commit -m "feat(catálogo): añade entradas de lenguajes con icono"
```

---

### Task 2: Mezclar los lenguajes de GitHub en el detector (backend, TDD)

**Files:**
- Modify: `github/src/test/java/com/info/github/Application/utils/TecnologiaDetectorImplTest.java`
- Modify: `github/src/main/java/com/info/github/Application/utils/TecnologiaDetectorImpl.java`

**Interfaces:**
- Consumes: catálogo ampliado (Task 1); `GHRepository.listLanguages()` (devuelve `Map<String, Double>`, lanza `IOException`; ya se usa en `GitHubInfoMapper.languagesToList`).
- Produces: `detectar(repo)` incluye los lenguajes catalogueados del repo, deduplicados contra frameworks, ordenados alfabéticamente (el `resolver` existente ya ordena).

- [ ] **Step 1: Tests (fallarán)**

Añadir imports `java.util.LinkedHashMap` no hace falta (usar `Map.of`); añadir al final de la clase:

```java
    @Test
    void mezclaLenguajesDeGithubEnTecnologias() throws IOException {
        GHRepository repo = repoSinManifiestos();
        when(repo.listLanguages()).thenReturn(Map.of("JavaScript", 70.0, "HTML", 30.0));
        assertEquals(List.of("HTML", "JavaScript"), nombres(repo));
    }

    @Test
    void deduplicaLenguajeQueYaEsTecnologiaDetectada() throws IOException {
        GHRepository repo = repoCon("package.json", "{ \"dependencies\": { \"react\": \"^19.0.0\" } }");
        when(repo.listLanguages()).thenReturn(Map.of("JavaScript", 70.0, "Vue", 30.0));
        assertEquals(List.of("JavaScript", "React", "Vue"), nombres(repo));
    }

    @Test
    void descartaLenguajesSinEntradaEnCatalogo() throws IOException {
        GHRepository repo = repoSinManifiestos();
        when(repo.listLanguages()).thenReturn(Map.of("Makefile", 100.0));
        assertEquals(List.of(), nombres(repo));
    }

    @Test
    void toleraFalloAlLeerLenguajes() throws IOException {
        GHRepository repo = repoCon("package.json", "{ \"dependencies\": { \"react\": \"^19.0.0\" } }");
        when(repo.listLanguages()).thenThrow(new IOException("boom"));
        assertEquals(List.of("React"), nombres(repo));
    }
```

Nota: `repoCon`/`repoSinManifiestos` no stubbean `listLanguages()` → el resto de tests usa el valor por defecto del mock; la guarda `!= null` del código evita NPE.

- [ ] **Step 2: Ejecutar y ver fallar**

Run: `cd /home/lira/Documentos/GitHub/17_Armeria_Enunciado/info-github/github && GH_API_TOKEN=dummy ./mvnw test -q -Dtest=TecnologiaDetectorImplTest`
Expected: los 4 nuevos FAIL (aún no se llaman a `listLanguages`).

- [ ] **Step 3: Implementar**

En `TecnologiaDetectorImpl.detectar`, justo antes de `return resolver(nombres);` añadir:

```java
        agregarLenguajes(repo, nombres);
```

Y el método privado (junto a los demás helpers):

```java
    /** Añade los lenguajes del repo (GitHub linguist) que existan en el catálogo; nunca lanza. */
    private void agregarLenguajes(GHRepository repo, Set<String> nombres) {
        try {
            Map<String, Double> lenguajes = repo.listLanguages();
            if (lenguajes != null) {
                lenguajes.keySet().forEach(nombres::add);
            }
        } catch (IOException e) {
            log.debug("Lenguajes no disponibles en '{}': {}", repo.getName(), e.getMessage());
        }
    }
```

(No se need añadir imports: `Map`, `Set`, `IOException` ya están importados.)

- [ ] **Step 4: Verificar**

Run: `GH_API_TOKEN=dummy ./mvnw test`
Expected: 29/29 PASS (25 anteriores + 4 nuevos).

- [ ] **Step 5: Commit**

```bash
cd /home/lira/Documentos/GitHub/17_Armeria_Enunciado/info-github && git add github/src && git commit -m "feat(detector): unifica los lenguajes de GitHub en tecnologias"
```

---

### Task 3: `ProjectPage` pinta solo tecnologías unificadas, con fallback (portfolio, TDD)

**Files:**
- Modify: `Porfolio/src/pages/ProjectPage.test.tsx`
- Modify: `Porfolio/src/pages/ProjectPage.tsx`

**Interfaces:**
- Consumes: `project.tecnologias?: Tecnologia[]` (payload unificado), `project.lenguajes: string[]`.
- Produces: bloque `.project-tech` con una sola lista: `tecnologias` con `ApiTechIcon` si hay; si no, `<li>{tag}</li>` de texto (UI de hoy sin icono). `TechLogo` deja de importarse.

- [ ] **Step 1: Tests (fallarán)**

Sustituir el test `"lista lenguajes y tecnologías detectadas en el mismo bloque"` por estos dos (el segundo test existente `"sin tecnologías detectadas solo lista los lenguajes"` se queda, sigue describiendo el fallback):

```tsx
    it("pinta solo las tecnologías unificadas cuando vienen en el payload", () => {
        hook.mockReturnValue({
            status: "success",
            projects: [{ ...project, tecnologias: [{ nombre: "React", svgPath: "M6 0", hex: "61DAFB" }] }],
            retry: vi.fn(),
        });
        render(<ProjectPage slug="armeria" />);
        expect(screen.getByText("React")).toBeTruthy();
        // El lenguaje ya NO se pinta aparte: la lista viene unificada desde la API.
        expect(screen.queryByText("HTML")).toBeNull();
        // Cableado ApiTechIcon → techColor → fill: hex claro de React se pinta tal cual.
        const reactItem = [...document.querySelectorAll(".project-tech li")].find((li) => li.textContent?.includes("React"));
        expect(reactItem?.querySelector("svg path")?.getAttribute("fill")).toBe("#61DAFB");
    });

    it("con tecnologias vacío cae al fallback de lenguajes en texto (sin iconos)", () => {
        hook.mockReturnValue({
            status: "success",
            projects: [{ ...project, tecnologias: [] }],
            retry: vi.fn(),
        });
        render(<ProjectPage slug="armeria" />);
        expect(screen.getByText("HTML")).toBeTruthy();
        expect(document.querySelector(".project-tech svg")).toBeNull();
    });
```

- [ ] **Step 2: Ejecutar y ver fallar**

Run: `cd /home/lira/Documentos/GitHub/Porfolio && pnpm exec vitest run src/pages/ProjectPage.test.tsx`
Expected: el test "pinta solo las tecnologías unificadas" FAIL (hoy se pintan también los lenguajes).

- [ ] **Step 3: Implementar**

En `ProjectPage.tsx`:
1. Eliminar `import TechLogo from "../components/ui/TechLogo";`.
2. Sustituir el `<ul>` de `.project-tech` por:

```tsx
          <ul>
            {project.tecnologias?.length
              ? project.tecnologias.map((tech) => (
                  <li key={tech.nombre}><ApiTechIcon tech={tech} />{tech.nombre}</li>
                ))
              : project.lenguajes.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
          </ul>
```

(La clave `fw-` anterior ya no hace falta: hay una sola lista y los nombres son únicos porque el backend deduplica.)

- [ ] **Step 4: Verificar**

Run: `pnpm exec vitest run src/pages/ProjectPage.test.tsx && pnpm exec tsc --noEmit`
Expected: PASS + sin errores de tipos.

- [ ] **Step 5: Commit**

```bash
cd /home/lira/Documentos/GitHub/Porfolio && git add src/pages/ProjectPage.tsx src/pages/ProjectPage.test.tsx && git commit -m "refactor(portfolio): ProjectPage pinta solo las tecnologías unificadas con fallback"
```

---

### Task 4: `CharacterCard` hace mutuamente excluyentes tags e iconos (portfolio, TDD)

**Files:**
- Modify: `Porfolio/src/components/ui/CharacterCard.test.tsx`
- Modify: `Porfolio/src/components/ui/CharacterCard.tsx`

**Interfaces:**
- Consumes: mismos campos que Task 3.
- Produces: con `tecnologias` no vacío → solo `.char-tech` (icono + nombre); con vacío/ausente → solo `.char-tags` (texto actual). Nunca ambos.

- [ ] **Step 1: Tests**

En `CharacterCard.test.tsx`:
1. Extender el primer test (`no pinta la fila de tecnologías cuando el proyecto no las trae`) con: `expect(document.querySelector(".char-tags")?.textContent).toContain("HTML");` (el fallback sigue visible).
2. Sustituir el test `"pinta un chip con icono y nombre por tecnología detectada"` por:

```tsx
    it("con tecnologias pinta iconos y oculta los tags de texto", () => {
        render(<CharacterCard project={{ ...base, tecnologias: [{ nombre: "React", svgPath: "M6 0", hex: "61DAFB" }] }} />);
        expect(screen.getByText("React")).toBeTruthy();
        expect(document.querySelector(".char-tech svg path")?.getAttribute("d")).toBe("M6 0");
        expect(document.querySelector(".char-tags")).toBeNull();
        expect(screen.queryByText("HTML")).toBeNull();
    });
```

(El test de `tecnologias: []` se queda: `.char-tech` ausente; ahora además implícitamente muestra `.char-tags` vía el test 1 extendido.)

- [ ] **Step 2: Ejecutar y ver fallar**

Run: `pnpm exec vitest run src/components/ui/CharacterCard.test.tsx`
Expected: FAIL (hoy `.char-tags` se pinta siempre).

- [ ] **Step 3: Implementar**

En `CharacterCard.tsx`, sustituir los bloques `.char-tags` + `.char-tech` por una única condición:

```tsx
      {project.tecnologias?.length ? (
        <div className="char-tech">
          {project.tecnologias.map((tech) => (
            <span key={tech.nombre}><ApiTechIcon tech={tech} />{tech.nombre}</span>
          ))}
        </div>
      ) : (
        <div className="char-tags">
          {project.lenguajes.map((tag) => (
            <span key={tag}>{`{ ${tag} }`}</span>
          ))}
        </div>
      )}
```

- [ ] **Step 4: Verificar**

Run: `pnpm exec vitest run src/components/ui/CharacterCard.test.tsx src/components/sections/Projects.test.tsx src/components/sections/Exercises.test.tsx && pnpm exec tsc --noEmit`
Expected: PASS (los fixtures de Projects/Exercises no traen `tecnologias` → fallback = UI de hoy).

- [ ] **Step 5: Commit**

```bash
cd /home/lira/Documentos/GitHub/Porfolio && git add src/components/ui/CharacterCard.tsx src/components/ui/CharacterCard.test.tsx && git commit -m "refactor(portfolio): CharacterCard hace mutuamente excluyentes tags e iconos"
```

---

### Task 5: Verificación global de ambas suites

**Files:** ninguno (verificación; fix-up si algo falla).

- [ ] **Step 1: Suite completa**

Run: `cd /home/lira/Documentos/GitHub/Porfolio && pnpm test && pnpm exec tsc --noEmit && pnpm build`
Expected: 33/33 PASS (29 + 4 nuevos del detector son de backend; en portfolio: todos los existentes + los reescritos), tsc limpio, build OK.

Run: `cd /home/lira/Documentos/GitHub/17_Armeria_Enunciado/info-github/github && GH_API_TOKEN=dummy ./mvnw test`
Expected: 29/29 PASS.

- [ ] **Step 2: Formato**

Run: `cd /home/lira/Documentos/GitHub/Porfolio && pnpm format && git status --short`
Expected: si oxfmt reescribe algo, commit `style(portfolio): aplica formato` (solo si hay cambios).

---

### Task 6: Lighthouse antes/después

**Files:** genera `/tmp/opencode/lh-after.json` (el baseline `lh-before` de la tarea previa ya está registrado: perf 0.99, resto 1 sobre `ae92c5b` = main actual).

- [ ] **Step 1: Audit sobre el branch**

```bash
cd /home/lira/Documentos/GitHub/Porfolio && pnpm build && (pnpm preview --port 8443 &) && sleep 3
lighthouse http://localhost:8443/ --chrome-flags="--headless=new --no-sandbox --disable-dev-shm-usage" --only-categories=performance,accessibility,best-practices,seo --output=json --output-path=/tmp/opencode/lh-after.json --quiet
```

Nota: comprobar la ruta base del preview (si la app sirve bajo `/Porfolio/`, usar esa URL como en la tarea previa). Matar el preview después.

- [ ] **Step 2: Comparar contra baseline (perf 0.99, a11y 1, bp 1, seo 1)**

Run: `node -e 'const r=require("/tmp/opencode/lh-after.json"); for (const [k,c] of Object.entries(r.categories)) console.log(k, c.score)'`
Criterio: cada categoría ≥ baseline; a11y/best-practices/seo = 1. Si performance baja > 0.02 (ruido típico), repetir el audit una vez antes de darlo por roto.

---

### Task 7: Merge local (sin push) y cierre

- [ ] **Step 1: Merge ff-only**

```bash
cd /home/lira/Documentos/GitHub/17_Armeria_Enunciado/info-github && git checkout main && git merge --ff-only unificacion-tecnologias-api && git branch -d unificacion-tecnologias-api
cd /home/lira/Documentos/GitHub/Porfolio && git checkout main && git merge --ff-only unificacion-tecnologias-api && git branch -d unificacion-tecnologias-api
```

Expected: merges fast-forward; ramas borradas; main local adelantado (info-github: 2 commits; portfolio: 3 commits + posibles de formato).

- [ ] **Step 2: Resumen al usuario**

Recordar: **push** de ambos repos (el usuario lo hace con sus credenciales) y ejecutar el workflow `update-projects.yml` para poblar `tecnologias` reales; hasta entonces el fallback mantiene la UI actual.

---

## Fuera de alcance (explícito)

- `Tech.tsx` (showcase de skills) y `techGlyphs.ts`: sin cambios (consumidores propios; `Icons.tsx` depende de `techGlyphs`).
- Workflows, `public/lighthouse-scores.json`, tipos `Project`/`Tecnologia`, i18n: sin cambios.
- C#: sin icono → no catalogueado (fallback textual cubre el caso).