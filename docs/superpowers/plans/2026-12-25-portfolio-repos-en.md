# Plan: repositorios en inglés en el portafolio

**Fecha:** 2026-12-25
**Spec:** `docs/superpowers/specs/2026-12-25-portfolio-repos-en-design.md`
**Repo:** `/home/lira/Documentos/GitHub/Porfolio` (rama `main`)

## Contexto para quien implementa

El portafolio es un sitio estático (Vite + React 19 + Tailwind 4) publicado en GitHub
Pages. Los datos de repos los genera `.github/workflows/update-projects.yml`, que
levanta la API `info-github` (otro repo, ya terminado y con soporte `?lang=en`) y
descarga dos JSON a `public/data/`:

- `projects.json` ← `/api/projects/TapuLira-afk` (todos los repos → sección *Ejercicios*)
- `proyectos.json` ← `/api/projects/TapuLira-afk/topic/proyecto` (→ sección *Proyectos*)

Ya existe un toggle ES/EN (`src/i18n/LanguageContext.tsx`, botón en la Navbar) que solo
cambia textos de UI. El hook `useProjects(file)` (en `src/hooks/useProjects.ts`) trae
los datos con caché a nivel de módulo. **El cambio:** que el toggle también cambie las
descripciones, pidiendo variantes `.en.json` generadas por el workflow, con caída al
archivo base si la variante aún no existe.

**Comandos (desde la raíz del repo):**

- Un test: `npx vitest run <ruta>`
- Batería completa: `npx tsc --noEmit`, `npx vitest run`, `npm run build`, `npx oxfmt --check .`
- Si `oxfmt --check` falla: `npx oxfmt .` (formatea; revisar `git diff` antes de commitear).

**Restricciones duras:**

- `src/data/projectsData.test.ts` está en rojo por un dato antiguo (tdsgt). **Es
  aceptado: no tocarlo ni "arreglarlo".** Al correr la batería, ese es el único fallo
  esperado.
- La firma pública `useProjects(file = "projects.json")` **no cambia**.
- No modificar `src/types/projects.ts` ni `CharacterCard.tsx` (el DTO es idéntico en
  ambas versiones).
- Estilo de commits: conventional en español (`feat(projects): …`, `test(hooks): …`).
- **No hacer push.** El push es siempre del usuario.
- El dev server ya corre en `http://localhost:8443/Porfolio/` (no arrancarlo).
- Scripts puppeteer en `/tmp/opencode/shot/shot.js` (el headless estándar se cuelga con
  el loader CARGANDO; usar ese script).

---

## Task 1 — RED: tests del hook para idioma EN + fallback

**Archivo:** `src/hooks/useProjects.test.ts`

### Paso 1.1 — Mock de `useLanguage`

Tras los imports existentes, añadir el mock. Ojo: `vi.mock` se hoistea y su factory solo
puede referenciar variables con prefijo `mock`; la lectura de `mockLang.current` ocurre
en cada render, así que los tests pueden cambiarlo entre `loadUseProjects()` y
`renderHook`:

```ts
// Control del idioma activo: vi.mock se hoistea, por eso la variable lleva prefijo "mock".
const mockLang = { current: "es" as "es" | "en" };

vi.mock("../i18n/LanguageContext", () => ({
  useLanguage: () => ({ lang: mockLang.current, t: {}, toggle: () => {} }),
  LanguageProvider: () => null,
}));
```

En el `beforeEach` existente, añadir como primera línea `mockLang.current = "es";` para
que los tests previos no se contaminen entre sí.

### Paso 1.2 — Nuevos casos

Añadir un bloque `describe("useProjects con idioma", …)` al final del archivo (después
del `describe("useProjects", …)` existente), con estos 5 casos:

```ts
describe("useProjects con idioma", () => {
  const urls = () => fetchMock.mock.calls.map(([url]) => url as string);

  it("con lang=en pide la variante .en.json", async () => {
    mockLang.current = "en";
    fetchMock.mockResolvedValue(json(RAW));
    const useProjects = await loadUseProjects();
    const { result } = renderHook(() => useProjects());
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(urls().some((u) => u.endsWith("data/projects.en.json"))).toBe(true);
  });

  it("con lang=es pide el archivo base", async () => {
    mockLang.current = "es";
    fetchMock.mockResolvedValue(json(RAW));
    const useProjects = await loadUseProjects();
    const { result } = renderHook(() => useProjects());
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(urls().some((u) => u.endsWith("data/projects.json"))).toBe(true);
    expect(urls().every((u) => !u.endsWith(".en.json"))).toBe(true);
  });

  it("si el .en no existe (404), cae al archivo base", async () => {
    mockLang.current = "en";
    fetchMock
      .mockResolvedValueOnce({ ok: false, status: 404 })
      .mockResolvedValueOnce(json(RAW));
    const useProjects = await loadUseProjects();
    const { result } = renderHook(() => useProjects());
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(urls()[0].endsWith("data/projects.en.json")).toBe(true);
    expect(urls()[1].endsWith("data/projects.json")).toBe(true);
  });

  it("si .en y base fallan, el estado es error", async () => {
    mockLang.current = "en";
    fetchMock.mockResolvedValue({ ok: false, status: 500 });
    const useProjects = await loadUseProjects();
    const { result } = renderHook(() => useProjects());
    await waitFor(() => expect(result.current.status).toBe("error"));
  });

  it("cambiar de idioma dispara la petición de la otra variante", async () => {
    fetchMock.mockResolvedValue(json(RAW));
    const useProjects = await loadUseProjects();
    const { result, rerender } = renderHook(() => useProjects());
    await waitFor(() => expect(result.current.status).toBe("success"));
    mockLang.current = "en";
    rerender();
    await waitFor(() => {
      expect(urls().some((u) => u.endsWith("data/projects.en.json"))).toBe(true);
    });
  });
});
```

Nota: el helper `json()` y el loader `loadUseProjects()` (con `vi.resetModules()`) ya
existen en el archivo; reutilizarlos. La caché vive a nivel de módulo, por eso cada test
vuelve a cargar el módulo.

### Paso 1.3 — Verificar RED

```bash
npx vitest run src/hooks/useProjects.test.ts
```

Esperado: los 5 casos nuevos fallan (el hook ignora el idioma y siempre pide el base);
los casos anteriores (formatName, derivación, caché, error+retry) siguen pasando.
**Commit** (solo si el usuario ya aprobó la ejecución del plan; ver "Commits" abajo):
`test(hooks): RED — casos de idioma EN y fallback en useProjects`

---

## Task 2 — GREEN: implementar idioma + fallback en el hook

**Archivo:** `src/hooks/useProjects.ts`

### Paso 2.1 — Imports y refactor de la petición

Añadir import:

```ts
import { useLanguage } from "../i18n/LanguageContext";
```

Extraer la lógica de `fetchProjects` en un `loadFile(file)` que haga solo *fetch de un
archivo* (URL, parseo, mapeo y sort — el cuerpo actual de `fetchProjects` a partir de
`const jsonUrl`), y reescribir `fetchProjects` para aceptar un `fallback` opcional:

```ts
function loadFile(file: string): Promise<Project[]> {
  const jsonUrl = `${import.meta.env.BASE_URL}data/${file}`.replace(/\/\//g, "/");
  return fetch(jsonUrl)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<ProjectJson[]>;
    })
    .then((raw) =>
      raw
        .map((p) => ({
          ...p,
          slug: slugify(p.name),
          level: deriveLevel(p.lenguajes),
          prettyName: formatName(p.name),
        }))
        .sort((a, b) => b.level - a.level),
    );
}

function fetchProjects(file: string, fallback?: string): Promise<Project[]> {
  let promise = cache.get(file);
  if (!promise) {
    promise = loadFile(file).catch((error: Error) => {
      // El .en aún no existe (p. ej. workflow sin ejecutar): cae al archivo base.
      if (!fallback) throw error;
      return fetchProjects(fallback);
    });
    cache.set(file, promise);
    // Si falla, limpiamos la entrada para que un reintento vuelva a pedir los datos.
    promise.catch(() => {
      cache.delete(file);
    });
  }
  return promise;
}
```

### Paso 2.2 — El hook resuelve el archivo según el idioma

```ts
export function useProjects(file = "projects.json"): StateWithRetry {
  const { lang } = useLanguage();
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  // En inglés se pide la variante .en.json; si no existe, se cae al base.
  const resolved = lang === "en" ? file.replace(/\.json$/, ".en.json") : file;
  const fallback = lang === "en" ? file : undefined;

  useEffect(() => {
    let cancelled = false;

    fetchProjects(resolved, fallback)
      .then((projects) => {
        if (!cancelled) setState({ status: "success", projects });
      })
      .catch((error: Error) => {
        if (!cancelled) setState({ status: "error", error });
      });

    return () => {
      cancelled = true;
    };
  }, [resolved, fallback, attempt]);

  const retry = () => {
    cache.delete(resolved);
    if (fallback) cache.delete(fallback);
    setAttempt((n) => n + 1);
  };

  return { ...state, retry };
}
```

Detalles a respetar:

- `slugify`, `formatName`, `deriveLevel`, `PARTICLES` y el tipo `State` no cambian.
- La caché `cache` sigue claveada por archivo; ahora se clavea por el archivo *resuelto*
  (`projects.json` y `projects.en.json` son entradas distintas).
- Si el fallback se usa, la entrada `.en` queda cacheada con una promesa que ya se
  resolvió con datos del base; `retry` la borra, así que volver a pedir pasa por `.en`
  primero.
- No hace falta guardar tipo `Lang` explícito: `lang` se infiere de `useLanguage()`.

### Paso 2.3 — Verificar GREEN

```bash
npx vitest run src/hooks/useProjects.test.ts   # todo verde (10 casos)
npx vitest run                                  # resto verde salvo projectsData.test.ts (aceptado)
```

Los tests de sección (`Projects.test.tsx`, `Exercises.test.tsx`, `ProjectPage.test.tsx`)
renderizan sin provider: reciben el contexto por defecto de `LanguageContext`
(`lang: "es"`), así que siguen pasando **sin cambios**. Si alguno falla, no mockear nada
nuevo: revisar si algo importa `useLanguage` de otra forma.

Commit: `feat(projects): descripciones EN en el portafolio con fallback al español`

---

## Task 3 — Workflow: descargar y publicar las variantes `.en`

**Archivo:** `.github/workflows/update-projects.yml`

### Paso 3.1 — Env del paso *Build API and fetch JSON*

Añadir la clave de traducción (la lee el proceso java de la API; sin clave, la API
devuelve el original y los `.en` quedarían en español, sin error):

```yaml
              env:
                  GH_API_TOKEN: ${{ secrets.GH_API_TOKEN }}
                  TRANSLATION_API_KEY: ${{ secrets.TRANSLATION_API_KEY }}
```

### Paso 3.2 — Fetch de las variantes inglesas

Después del bloque del topic (el `if ! curl -sf .../topic/proyecto ...` que termina con
`exit 1`) y **antes** de `kill $(cat /tmp/api.pid)`, insertar (mismo patrón fail-fast
que los fetch base; las URLs van entrecomilladas por el `?`):

```bash
                  # Variantes inglesas (la API cae al original si falta la clave o DeepL falla).
                  if ! curl -sf "http://localhost:8080/api/projects/TapuLira-afk?lang=en" -o /tmp/projects.en.json; then
                    echo "❌ La variante EN falló. Log:"
                    cat /tmp/api.log
                    kill $(cat /tmp/api.pid) || true
                    exit 1
                  fi
                  if ! curl -sf "http://localhost:8080/api/projects/TapuLira-afk/topic/proyecto?lang=en" -o /tmp/proyectos.en.json; then
                    echo "❌ La variante EN por topic falló. Log:"
                    cat /tmp/api.log
                    kill $(cat /tmp/api.pid) || true
                    exit 1
                  fi
```

### Paso 3.3 — Copiar los cuatro archivos

En el bloque `mkdir -p ../../public/data`, añadir junto a los `cp` existentes:

```bash
                  cp /tmp/projects.en.json ../../public/data/projects.en.json
                  cp /tmp/proyectos.en.json ../../public/data/proyectos.en.json
```

### Paso 3.4 — `git add` de los cuatro

En el paso *Commit and push if changed*, cambiar el `git add` por:

```yaml
                  git add public/data/projects.json public/data/projects.en.json public/data/proyectos.json public/data/proyectos.en.json
```

El paso ya hace `git diff --cached --quiet`: si el contenido no cambió, no commitea.
Como los `.en` son nuevos la primera vez, siempre habrá cambio en la primera ejecución.

### Paso 3.5 — Verificar

Validar sintaxis YAML (elegir el que exista):

```bash
python3 -c "import yaml; yaml.safe_load(open('.github/workflows/update-projects.yml')); print('OK')"
# o bien:
npx --yes js-yaml .github/workflows/update-projects.yml > /dev/null && echo OK
```

Revisar `git diff` del workflow y confirmar que el orden es: readiness loop → check
`projects.json` → fetch topic → **fetch EN × 2** → kill → cp × 4.

Commit: `ci(portafolio): workflow descarga variantes EN con TRANSLATION_API_KEY`

---

## Task 4 — Batería completa

```bash
npx tsc --noEmit          # sin errores
npx vitest run            # verde salvo src/data/projectsData.test.ts (rojo aceptado)
npm run build             # build correcto
npx oxfmt --check .       # si falla: npx oxfmt . y revisar git diff
```

Si hubo fixes de formato o tipos, commit conjunto:
`style(projects): formato y tipos de la variante EN` (o `chore: …` si solo formato).

---

## Task 5 — Sanity visual del toggle EN (archivos temporales)

Los `.en.json` reales los genera el workflow (necesita el secret `TRANSLATION_API_KEY`,
que aún no está creado). Para verificar el camino EN **sin** esperar al workflow, crear
copias temporales con descripción marcada:

```bash
cd /home/lira/Documentos/GitHub/Porfolio
node -e '
const fs = require("fs");
for (const f of ["projects", "proyectos"]) {
  const data = JSON.parse(fs.readFileSync(`public/data/${f}.json`, "utf8"));
  for (const p of data) if (p.description) p.description = "[EN] " + p.description;
  fs.writeFileSync(`public/data/${f}.en.json`, JSON.stringify(data, null, 2));
}'
```

Con el script puppeteer (`/tmp/opencode/shot/shot.js`) sobre
`http://localhost:8443/Porfolio/`:

1. Cargar la home, esperar a que terminen las secciones (el loader CARGANDO se salta con
   el script existente).
2. Hacer click en el botón `.lang-btn` (Navbar) para pasar a EN.
3. Screenshot de la sección *Proyectos*: las descripciones deben empezar por `[EN]`.
4. Volver a ES y confirmar que se ven las originales (sin `[EN]`).
5. Comprobar en consola que no hay errores de red 404 **tras** el primer render EN
   (con los temporales puestos, no debe haber ninguno).

**Borrar los temporales antes de cerrar** (no se commitean; el workflow los generará):

```bash
rm public/data/projects.en.json public/data/proyectos.en.json
git status --short   # debe quedar limpio salvo docs/
```

---

## Task 6 — Cierre

- Resumen de cambios y resultado de la batería.
- **Preguntar al usuario** si quiere commit/push de estos cambios (el push nunca es
  automático) y recordarle que:
  - El secret `TRANSLATION_API_KEY` hace falta en el repo del portafolio para que el
    workflow traduzca (sin él, los `.en` saldrán en español).
  - Los cambios de `info-github` (API) siguen sin commitear: son otra decisión.

## Commits

Cada tarea verde lleva su commit (mensajes indicados arriba). **Ningún push.** Si el
usuario aprueba la ejecución del plan, los commits de las tareas están cubiertos por
esa aprobación; cualquier commit adicional (p. ej. fixes de la Tarea 4) se hace solo con
su OK explícito.
