# Secciones "Proyectos" (topic) + "Ejercicios prácticos" — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dividir la sección actual "Proyectos" en dos: "Proyectos" (repos con el topic `proyecto`, desde `proyectos.json`) y "Ejercicios prácticos" (el resto, sin duplicados), con el workflow de CI generando ambos JSON.

**Architecture:** El hook `useProjects` se parametriza por archivo de datos con caché a nivel de módulo por archivo (sin nuevas peticiones para consumidores repetidos). `projects.json` conserva TODOS los repos (fuente de verdad para el detalle `#/proyecto/<slug>`); `proyectos.json` trae solo los del topic, generados por el endpoint ya existente de `info-github`. La sección actual se renombra a `Exercises` (id `ejercicios`) y filtra en cliente los repos que ya aparecen como proyectos.

**Tech Stack:** React 19 + TypeScript 5.7, Vite 8, Vitest 5 + @testing-library/react 16 (jsdom), GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-21-proyectos-topic-design.md`

## Global Constraints

- Topic: `proyecto` (singular). Verificado: hoy solo `Project-2026` lo tiene.
- NO se modifica `info-github`: el endpoint `GET /api/projects/{user}/topic/{topic}` ya existe.
- Sin llamadas a la API en runtime desde el navegador: los JSON los hornea el CI (o se siembran a mano una vez).
- `projects.json` no cambia de forma ni de contenido (todos los repos); `proyectos.json` usa la misma forma (`ProjectJson`).
- `update-projects.yml` (solo `workflow_dispatch`) sigue siendo el generador canónico de ambos JSON.
- Lockfile sigue en versión 9.0 (CI usa pnpm 9). Prohibido añadir dependencias nuevas.
- Deploy: push a `main` (deploy.yml se dispara con push). El nombre del repo/carpeta "Porfolio" es canónico, no corregir la ortografía.
- AGENTS.md: strings con apóstrofes entre comillas dobles; componentes como default export.
- Puertas de calidad en cada task de código: `pnpm test`, `pnpm exec tsc --noEmit` (exit 0), `pnpm build`.

## Review Focus

- Un repo con topic `proyecto` también presente en `projects.json` no puede duplicarse en Ejercicios → test en Task 3 ("excluye los repos que ya aparecen como proyectos").
- `proyectos.json` vacío (`[]`, si se quita el topic de todos los repos): la sección Proyectos muestra título sin tarjetas y no rompe → test en Task 3 (Projects, lista vacía).
- Fallo de red/404 al cargar los datos: ambas secciones muestran error y `retry` vuelve a pedir de verdad → test de hook en Task 1 + test de error en Task 3 (Exercises reintenta ambas peticiones).
- Clave i18n olvidada en EN: `vite build` NO tipa; la puerta real es `pnpm exec tsc --noEmit` (el tipo `Dict = typeof es` lo exige) → paso de verificación en Task 3.
- El detalle `#/proyecto/<slug>` y el enlace "volver" (`#proyectos` en `ProjectPage`) deben seguir funcionando para proyectos de ambas listas: `projects.json` no cambia y `#proyectos` sigue existiendo → comprobación manual en Task 5.

---

### Task 1: Parametrizar `useProjects` por archivo de datos

**Files:**
- Modify: `src/hooks/useProjects.ts`
- Test: `src/hooks/useProjects.test.ts` (create)

**Interfaces:**
- Consumes: tipos `Project` / `ProjectJson` de `src/types/projects.ts` (sin cambios).
- Produces: `useProjects(file?: string): StateWithRetry` — argumento opcional con default `"projects.json"` (los consumidores actuales `ProjectPage` y la sección siguen llamando `useProjects()` sin cambios). Caché a nivel de módulo como `Map<file, Promise<Project[]>>`.

- [ ] **Step 1: Escribir los tests fallidos** — crear `src/hooks/useProjects.test.ts`:

```ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import type { ProjectJson } from "../types/projects";

const RAW: ProjectJson[] = [
    { name: "armeria", description: "A", lenguajes: ["CSS", "JavaScript", "HTML"], enlaceDemo: "d1", enlacePage: "p1", imgUserUrl: "i", nameUserUrl: "u" },
    { name: "Solo-Uno", description: null, lenguajes: ["Python"], enlaceDemo: "d2", enlacePage: "p2", imgUserUrl: "i", nameUserUrl: "u" },
];

const json = (body: unknown) => Promise.resolve({ ok: true, json: () => Promise.resolve(body) });

let fetchMock: ReturnType<typeof vi.fn>;

// Módulo fresco por test: la caché vive a nivel de módulo.
async function loadUseProjects() {
    vi.resetModules();
    return (await import("../useProjects")).useProjects;
}

beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => vi.unstubAllGlobals());

describe("useProjects", () => {
    it("deriva slug, nivel y nombre legible, y ordena por nivel", async () => {
        fetchMock.mockResolvedValue(json(RAW));
        const useProjects = await loadUseProjects();
        const { result } = renderHook(() => useProjects());
        await waitFor(() => expect(result.current.status).toBe("success"));
        const projects = result.current.status === "success" ? result.current.projects : [];
        expect(projects.map((p) => p.name)).toEqual(["armeria", "Solo-Uno"]); // nivel 4 antes que 2
        expect(projects[1].slug).toBe("solo-uno");
        expect(projects[1].prettyName).toBe("Solo Uno");
        expect(projects[1].level).toBe(2);
    });

    it("cachea una petición por archivo de datos", async () => {
        fetchMock.mockResolvedValue(json(RAW));
        const useProjects = await loadUseProjects();
        const a = renderHook(() => useProjects());
        const b = renderHook(() => useProjects("proyectos.json"));
        await waitFor(() => expect(a.result.current.status).toBe("success"));
        await waitFor(() => expect(b.result.current.status).toBe("success"));
        expect(fetchMock).toHaveBeenCalledTimes(2);
        const urls = fetchMock.mock.calls.map(([url]) => url as string);
        expect(urls.some((u) => u.endsWith("data/projects.json"))).toBe(true);
        expect(urls.some((u) => u.endsWith("data/proyectos.json"))).toBe(true);
        // Un tercer consumidor del primer archivo no añade peticiones.
        const c = renderHook(() => useProjects());
        await waitFor(() => expect(c.result.current.status).toBe("success"));
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("un fallo deja el estado en error y retry vuelve a pedir", async () => {
        fetchMock.mockRejectedValueOnce(new Error("network"));
        const useProjects = await loadUseProjects();
        const { result } = renderHook(() => useProjects());
        await waitFor(() => expect(result.current.status).toBe("error"));
        fetchMock.mockResolvedValue(json(RAW));
        result.current.retry();
        await waitFor(() => expect(result.current.status).toBe("success"));
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });
});
```

- [ ] **Step 2: Ejecutar y ver fallar**

Run: `pnpm test src/hooks/useProjects.test.ts`
Expected: FAIL — el test "cachea una petición por archivo" falla (la implementación actual ignora el argumento y cachea una sola petición para `projects.json`); los otros dos pasan (regresión de comportamiento existente).

- [ ] **Step 3: Implementar la parametrización** en `src/hooks/useProjects.ts` — sustituir la caché única y el fetch por versión por archivo (resto del archivo igual: `slugify`, `formatName`, `deriveLevel`, transformación y orden sin cambios):

```ts
// Caché a nivel de módulo por archivo: todos los consumidores comparten la petición.
const cache = new Map<string, Promise<Project[]>>();

function fetchProjects(file: string): Promise<Project[]> {
    let promise = cache.get(file);
    if (!promise) {
        const jsonUrl = `${import.meta.env.BASE_URL}data/${file}`.replace(/\/\//g, "/");
        promise = fetch(jsonUrl)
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
        cache.set(file, promise);
        // Si falla, limpiamos la entrada para que un reintento vuelva a pedir los datos.
        promise.catch(() => {
            cache.delete(file);
        });
    }
    return promise;
}

export function useProjects(file = "projects.json"): StateWithRetry {
    // ... igual que antes, pero:
    // useEffect llama a fetchProjects(file) y la dependencia del efecto es [file, attempt]
    // retry() hace cache.delete(file) en vez de cache = null
}
```

Notas de implementación: `useEffect(..., [file, attempt])` y `const retry = () => { cache.delete(file); setAttempt((n) => n + 1); };`.

- [ ] **Step 4: Ejecutar y ver pasar**

Run: `pnpm test`
Expected: PASS los 3 tests nuevos y los 10 existentes (13 en total).

- [ ] **Step 5: Verificar tipos y build**

Run: `pnpm exec tsc --noEmit && pnpm build`
Expected: exit 0 en ambos.

- [ ] **Step 6: Commit**

```bash
git add src/hooks/useProjects.ts src/hooks/useProjects.test.ts
git commit -m "feat: useProjects parametrizable por archivo de datos"
```

---

### Task 2: Sembrar `public/data/proyectos.json`

Datos iniciales reproduciendo el mapper de `info-github` (`GitHubInfoMapper` + `GitHubConstants`) con la API pública de GitHub, sin token. El workflow (Task 4) sigue siendo el generador canónico.

**Files:**
- Create: `public/data/proyectos.json`

**Interfaces:**
- Consumes: nada de código; formato `ProjectJson` de `src/types/projects.ts`.
- Produces: `public/data/proyectos.json` — array JSON (misma forma que `projects.json`) que leen la sección nueva y el filtrado de Ejercicios.

Mapeo a reproducir (verificado contra el mapper y `projects.json` existente): `name` = nombre del repo; `description` = tal cual (`null` si no hay); `lenguajes` = claves de `GET /repos/{owner}/{repo}/languages`; `enlaceDemo` = `https://github.com/{owner}/{repo}` (owner tal cual); `enlacePage` = `https://{owner-en-minusculas}.github.io/{repo}/`; `imgUserUrl` = avatar del owner; `nameUserUrl` = owner en minúsculas.

- [ ] **Step 1: Generar el JSON con la API pública** (requiere red; si la búsqueda sin token devuelve rate-limit, esperar un minuto y reintentar):

```bash
cd /home/lira/Documentos/GitHub/Porfolio
node --input-type=module -e "
import fs from 'node:fs';
const owner = 'TapuLira-afk';
const topic = 'proyecto';
const api = 'https://api.github.com';
const headers = { 'User-Agent': 'portfolio-seed', Accept: 'application/vnd.github+json' };
const search = await (await fetch(api + '/search/repositories?q=' + encodeURIComponent('user:' + owner + ' topic:' + topic), { headers })).json();
const user = await (await fetch(api + '/users/' + owner, { headers })).json();
const out = [];
for (const r of search.items ?? []) {
  const langs = await (await fetch(api + '/repos/' + owner + '/' + r.name + '/languages', { headers })).json();
  out.push({
    name: r.name,
    description: r.description ?? null,
    lenguajes: Object.keys(langs),
    enlaceDemo: 'https://github.com/' + owner + '/' + r.name,
    enlacePage: 'https://' + owner.toLowerCase() + '.github.io/' + r.name + '/',
    imgUserUrl: user.avatar_url,
    nameUserUrl: owner.toLowerCase(),
  });
}
fs.writeFileSync('public/data/proyectos.json', JSON.stringify(out));
console.log('escritos', out.length, 'proyectos:', out.map(p => p.name).join(', ') || '(ninguno)');
"
```

- [ ] **Step 2: Verificar la forma y el contenido**

Run:
```bash
node --input-type=module -e "
import fs from 'node:fs';
const d = JSON.parse(fs.readFileSync('public/data/proyectos.json', 'utf8'));
if (!Array.isArray(d)) throw new Error('no es un array');
const want = ['description', 'enlaceDemo', 'enlacePage', 'imgUserUrl', 'lenguajes', 'name', 'nameUserUrl'].join(',');
for (const p of d) {
  if (Object.keys(p).sort().join(',') !== want) throw new Error('claves incorrectas en ' + p.name);
}
console.log(d.length, 'proyecto(s):', d.map((p) => p.name).join(', ') || '(ninguno)');
console.log(JSON.stringify(d[0] ?? null));
"
```

Expected: `1 proyecto(s): Project-2026` (o más, si se han etiquetado otros repos con el topic desde la última verificación) y una muestra con las 7 claves. Comprobación manual de la muestra: `enlacePage` = `https://tapulira-afk.github.io/Project-2026/`, `nameUserUrl` = `tapulira-afk`.

- [ ] **Step 3: Commit**

```bash
git add public/data/proyectos.json
git commit -m "chore: siembra proyectos.json con los repos del topic proyecto"
```

---

### Task 3: Partir las secciones — "Proyectos" (topic) + "Ejercicios prácticos"

Un único commit atómico: renombrar, crear, i18n, nav y montaje. Entre pasos el repo puede estar inestable; el estado final es el primero que compila y pasa tests.

**Files:**
- Rename: `src/components/sections/Projects.tsx` → `src/components/sections/Exercises.tsx` (con `git mv` para preservar historia) y reescribir su contenido.
- Create: `src/components/sections/Projects.tsx` (nueva, sección de topic).
- Modify: `src/i18n/es.ts`, `src/i18n/en.ts`, `src/data/nav.ts`, `src/App.tsx`
- Test: `src/components/sections/Exercises.test.tsx` (create), `src/components/sections/Projects.test.tsx` (create)

**Interfaces:**
- Consumes: `useProjects(file?: string)` de Task 1; tipo `Project` de `src/types/projects.ts`; `CharacterCard` (sin cambios, sigue enlazando a `#/proyecto/<slug>`).
- Produces:
  - `Exercises` (default export): `<section id="ejercicios">`, título `{ ${t.exercises.title} }`, tarjetas de todos los repos MENOS los cuyo `name` aparece en `proyectos.json`.
  - `Projects` (default export, nuevo): `<section id="proyectos">`, título `{ ${t.projects.title} }`, tarjetas de `useProjects("proyectos.json")`.
  - i18n: clave `exercises.title` (ES "ejercicios prácticos" / EN "practice exercises") y `navItems.ejercicios` en ambos idiomas.
  - Nav: `{ id: "ejercicios" }` entre `proyectos` y `contacto`.
- No cambian: `ProjectPage` (lee `useProjects()` completo; su enlace "volver" a `#proyectos` sigue apuntando a la sección nueva de proyectos).

- [ ] **Step 1: Renombrar la sección actual**

```bash
git mv src/components/sections/Projects.tsx src/components/sections/Exercises.tsx
```

- [ ] **Step 2: Escribir los tests fallidos**

`src/components/sections/Exercises.test.tsx`:

```tsx
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

vi.mock("../../hooks/useProjects", () => ({ useProjects: vi.fn() }));

import { useProjects } from "../../hooks/useProjects";
import Exercises from "./Exercises";
import type { Project } from "../../types/projects";

const hook = vi.mocked(useProjects);

const project = (name: string): Project => ({
    name,
    description: `Descripción de ${name}`,
    lenguajes: ["HTML"],
    enlaceDemo: `https://github.com/TapuLira-afk/${name}`,
    enlacePage: `https://tapulira-afk.github.io/${name}/`,
    imgUserUrl: "https://avatars.githubusercontent.com/u/1?v=4",
    nameUserUrl: "tapulira-afk",
    slug: name.toLowerCase(),
    level: 2,
    prettyName: name,
});

const success = (projects: Project[]) => ({ status: "success" as const, projects, retry: vi.fn() });

beforeEach(() => hook.mockReset());

describe("Exercises", () => {
    it("excluye los repos que ya aparecen como proyectos", () => {
        hook.mockImplementation((file) =>
            file === "proyectos.json"
                ? success([project("Project-2026")])
                : success([project("armeria"), project("Project-2026")]),
        );
        render(<Exercises />);
        expect(screen.getByText("armeria")).toBeTruthy();
        expect(screen.queryByText("Project-2026")).toBeNull();
        expect(document.querySelector("#ejercicios")).toBeTruthy();
        expect(screen.getByText("{ ejercicios prácticos }")).toBeTruthy(); // idioma por defecto: ES
    });

    it("si una carga falla muestra error y retry reintenta ambas peticiones", () => {
        const retryAll = vi.fn();
        const retryTopic = vi.fn();
        const error = { status: "error" as const, error: new Error("x"), retry: undefined };
        hook.mockImplementation((file) =>
            file === "proyectos.json"
                ? { ...error, retry: retryTopic }
                : { ...error, retry: retryAll },
        );
        render(<Exercises />);
        expect(screen.getByText("No se pudieron cargar los proyectos.")).toBeTruthy();
        fireEvent.click(screen.getByRole("button"));
        expect(retryAll).toHaveBeenCalledTimes(1);
        expect(retryTopic).toHaveBeenCalledTimes(1);
    });
});
```

`src/components/sections/Projects.test.tsx`:

```tsx
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("../../hooks/useProjects", () => ({ useProjects: vi.fn() }));

import { useProjects } from "../../hooks/useProjects";
import Projects from "./Projects";
import type { Project } from "../../types/projects";

const hook = vi.mocked(useProjects);

const project = (name: string): Project => ({
    name,
    description: `Descripción de ${name}`,
    lenguajes: ["HTML"],
    enlaceDemo: `https://github.com/TapuLira-afk/${name}`,
    enlacePage: `https://tapulira-afk.github.io/${name}/`,
    imgUserUrl: "https://avatars.githubusercontent.com/u/1?v=4",
    nameUserUrl: "tapulira-afk",
    slug: name.toLowerCase(),
    level: 2,
    prettyName: name,
});

beforeEach(() => hook.mockReset());

describe("Projects (topic)", () => {
    it("muestra los proyectos del topic", () => {
        hook.mockReturnValue({ status: "success", projects: [project("Project-2026")], retry: vi.fn() });
        render(<Projects />);
        expect(screen.getByText("{ proyectos }")).toBeTruthy();
        expect(screen.getByText("Project-2026")).toBeTruthy();
    });

    it("con lista vacía muestra el título sin tarjetas y no rompe", () => {
        hook.mockReturnValue({ status: "success", projects: [], retry: vi.fn() });
        render(<Projects />);
        expect(screen.getByText("{ proyectos }")).toBeTruthy();
        expect(document.querySelector("#proyectos .char-card")).toBeNull();
    });
});
```

- [ ] **Step 3: Ejecutar y ver fallar**

Run: `pnpm test src/components/sections`
Expected: FAIL — `Projects.test.tsx` falla al importar (aún no existe el nuevo `Projects.tsx`: el `git mv` lo dejó en `Exercises.tsx`); los tests de `Exercises` fallan por título/id/filtrado.

- [ ] **Step 4: Reescribir `Exercises.tsx`** (el archivo renombrado en Step 1) con este contenido:

```tsx
import { useLanguage } from "../../i18n/LanguageContext";
import { useProjects } from "../../hooks/useProjects";
import CharacterCard from "../ui/CharacterCard";

export default function Exercises() {
  const { t } = useLanguage();
  const all = useProjects();
  const real = useProjects("proyectos.json");

  if (all.status === "loading" || real.status === "loading") return <section id="ejercicios" className="scene"><div className="shell"><p>{t.loading}</p></div></section>;
  if (all.status === "error" || real.status === "error") return (
    <section id="ejercicios" className="scene">
      <div className="shell">
        <p>{t.loadError}</p>
        <button type="button" className="retry-btn" onClick={() => { all.retry(); real.retry(); }}>{t.retry}</button>
      </div>
    </section>
  );

  // Excluimos los repos que ya salen en la sección de proyectos (mismo nombre de repo).
  const enProyectos = new Set(real.projects.map((p) => p.name));
  const exercises = all.projects.filter((p) => !enProyectos.has(p.name));

  return (
    <section id="ejercicios" className="scene">
      <div className="shell">
        <h2 className="scene-title">{`{ ${t.exercises.title} }`}</h2>
        <div className="cards">
          {exercises.map((p) => (
            <CharacterCard key={p.name} project={p} />
          ))}
        </div>
      </div>
    </section>
  );
}
```

Decisiones que fijan el contenido: ambas cargas se esperan juntas (si una falla, error con `retry` que reintenta las dos, para no mostrar ejercicios con duplicados por datos a medias).

- [ ] **Step 5: Crear el nuevo `src/components/sections/Projects.tsx`** — mismo patrón que el `Exercises` anterior a este task (estructura loading/error/éxito con `id="proyectos"`), con exactamente estas diferencias: estado desde `useProjects("proyectos.json")` y comentario de cabecera `// Proyectos reales: repos con el topic "proyecto" (los genera update-projects.yml).` El resto (title `t.projects.title`, mapa de `CharacterCard`, retry) se copia del archivo renombrado tal cual.

- [ ] **Step 6: i18n** — en `src/i18n/es.ts`: añadir `ejercicios: ["ejercicios", "ejercicios"],` en `navItems` (entre `proyectos` y `contacto`) y, justo después del bloque `projects`, el bloque:

```ts
  exercises: {
    title: "ejercicios prácticos",
  },
```

En `src/i18n/en.ts` lo mismo: `ejercicios: ["exercises", "exercises"],` en `navItems` y `exercises: { title: "practice exercises" },` tras `projects`. El tipo `Dict = typeof es` hará que `tsc` exija la clave en EN.

- [ ] **Step 7: Nav y montaje** — `src/data/nav.ts` queda:

```ts
export const navItems = [{ id: "sobre-mi" }, { id: "tecnologias" }, { id: "proyectos" }, { id: "ejercicios" }, { id: "contacto" }];
```

En `src/App.tsx`: `import Exercises from "./components/sections/Exercises";` junto a los imports de secciones, y en el render `<Exercises />` justo después de `<Projects />` (antes de `<Contact />`).

- [ ] **Step 8: Ejecutar tests y ver pasar**

Run: `pnpm test`
Expected: PASS — 13 anteriores + 4 nuevos = 17.

- [ ] **Step 9: Verificar tipos y build**

Run: `pnpm exec tsc --noEmit && pnpm build`
Expected: exit 0 en ambos (aquí se caza cualquier clave i18n olvidada).

- [ ] **Step 10: Commit**

```bash
git add src/components/sections/Exercises.tsx src/components/sections/Projects.tsx src/components/sections/Exercises.test.tsx src/components/sections/Projects.test.tsx src/i18n/es.ts src/i18n/en.ts src/data/nav.ts src/App.tsx
git commit -m "feat: sección Proyectos por topic y Ejercicios prácticos"
```

---

### Task 4: Workflow — generar también `proyectos.json`

**Files:**
- Modify: `.github/workflows/update-projects.yml`

**Interfaces:**
- Consumes: endpoint existente `GET http://localhost:8080/api/projects/TapuLira-afk/topic/proyecto` de la API compilada en el propio job.
- Produces: `public/data/projects.json` (sin cambios) y `public/data/proyectos.json` generados por CI en cada `workflow_dispatch`.

- [ ] **Step 1: Editar el step "Build API and fetch JSON"** — tras el bloque de comprobación de `/tmp/projects.json` (el `if [ ! -s ... ]` que hace `exit 1`) y ANTES de `kill $(cat /tmp/api.pid)`, añadir:

```bash
                    # Segundo JSON: repos con el topic "proyecto" (sección Proyectos).
                    if ! curl -sf http://localhost:8080/api/projects/TapuLira-afk/topic/proyecto -o /tmp/proyectos.json; then
                      echo "❌ El endpoint por topic falló. Log:"
                      cat /tmp/api.log
                      kill $(cat /tmp/api.pid) || true
                      exit 1
                    fi
```

Y sustituir el bloque final de copiado por:

```bash
                    kill $(cat /tmp/api.pid) || true

                    mkdir -p ../../public/data
                    cp /tmp/projects.json ../../public/data/projects.json
                    cp /tmp/proyectos.json ../../public/data/proyectos.json
```

Nota: un `[]` legítimo (sin repos con el topic) NO es error: `curl -f` solo falla en errores HTTP; el fichero contendrá `[]`.

- [ ] **Step 2: Editar el step "Commit and push if changed"** — `git add public/data/projects.json` pasa a `git add public/data/projects.json public/data/proyectos.json`.

- [ ] **Step 3: Validar el YAML**

Run: `python3 -c "import yaml; yaml.safe_load(open('.github/workflows/update-projects.yml')); print('YAML OK')"`
Expected: `YAML OK`.

- [ ] **Step 4: Commit**

```bash
git add .github/workflows/update-projects.yml
git commit -m "ci: el workflow genera también proyectos.json por topic"
```

---

### Task 5: Verificación final, deploy y comprobación en vivo

**Files:** ninguno nuevo (solo verificación).

- [ ] **Step 1: Puertas completas**

Run: `pnpm test && pnpm exec tsc --noEmit && pnpm build`
Expected: tests en verde, exit 0.

- [ ] **Step 2: Comprobar que el build incluye los datos**

Run: `ls dist/data/`
Expected: `projects.json` y `proyectos.json`.

- [ ] **Step 3: Push a main**

```bash
git push
```

Expected: el push dispara `deploy.yml` (trigger `push` en `main`).

- [ ] **Step 4: Esperar y verificar el deploy**

Poll (cada ~20 s, hasta ~5 min) hasta que responda:
`curl -sf https://tapulira-afk.github.io/Porfolio/data/proyectos.json`
Expected: el JSON sembrado (1 proyecto: `Project-2026`). Ojo: GitHub Pages cachea ~10 min; si sigue en 404 tras el poll, revisar el run de `deploy.yml` en la API de GitHub (`https://api.github.com/repos/TapuLira-afk/Porfolio/actions/runs?per_page=5`).

- [ ] **Step 5 (opcional, recomendado): disparar `update-projects.yml`** para validar el workflow nuevo de punta a punta. Sin `gh` CLI ni token local, pedir a la usuario que ejecute manualmente **Actions → Update Projects JSON → Run workflow**. Si el job pasa, comprobar que el commit del bot cambia solo lo esperado y que el deploy se re-dispara (lo hace el propio workflow).

- [ ] **Step 6: Comprobación manual en el sitio desplegado**

Abrir `https://tapulira-afk.github.io/Porfolio/` y comprobar:
- Sección `{ proyectos }` con la(s) tarjeta(s) del topic y sección `{ ejercicios prácticos }` con el resto, sin duplicados.
- Nav con 5 entradas y "ejercicios" activa al hacer scroll.
- Entrar al detalle de un proyecto (`#/proyecto/<slug>`, p. ej. `#/proyecto/project-2026`) y que el botón "volver" (`#proyectos`) lleve a la sección de Proyectos.
- Cambiar idioma a EN: título "practice exercises" y nav "exercises".

---

## Fuera de alcance (siguiente ronda)

Idea del usuario ya registrada: método en `info-github` que entregue los puntuaciones de Lighthouse de repos desplegados en GitHub Pages y que el portfolio las consuma. El portfolio ya tiene infraestructura parcial (`src/utils/lighthouse.ts` + `LighthouseScores` en Footer, que lee `{BASE_URL}lighthouse-scores.json`). Merece su propia ronda de brainstorming/diseño: toca `info-github`, flujos de CI por repo y el contrato de datos. NO implementar en este plan.
