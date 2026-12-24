# Plan: sección de tecnologías por uso real (opción A)

**Fecha:** 2026-12-24
**Estado:** diseño aprobado por el usuario (opción A: lista derivada de los datos).
**Referencia visual:** `/tmp/opencode/tech-reference.png` (barra de encabezado de categoría + filas nombre / `xN`).

## Diseño aprobado (resumen)

- La sección se apila por categorías (sin pestañas ni selección): por cada categoría una
  **barra de encabezado** (`frontend..`, `backend..`, `tools..`, en minúsculas, fuente pixel) y
  debajo una **caja con filas**: nombre a la izquierda y `xN` alineado a la derecha, como en la
  referencia.
- `N` = veces que la tecnología aparece en `tecnologias[].nombre` en **ambos** archivos:
  `public/data/projects.json` (ejercicios) y `public/data/proyectos.json` (proyectos). Se calcula
  en runtime (hook), nunca hardcodeado.
- Lista derivada de los datos — 17 tecnologías (recuentos reales esperados):
  HTML x12, CSS x11, JavaScript x9, TypeScript x5, Java x4, Docker x4, Docker Compose x4,
  Spring Boot x4, Vite x4, PostgreSQL x3, Angular x3, Express x2, React x2, Tailwind CSS x2,
  MariaDB x1, MongoDB x1, Apache Kafka x1.
  **Git, GitHub, Figma y SQL/MySQL no se muestran**: no aparecen en ningún dato.
- Categorías (mapa manual):
  - frontend: HTML, CSS, JavaScript, TypeScript, React, Angular, Vite, Tailwind CSS
  - backend: Java, Spring Boot, Express, PostgreSQL, MariaDB, MongoDB, Apache Kafka
  - tools: Docker, Docker Compose
  - Nombre desconocido → cae en `tools` (fallback defensivo; hoy no ocurre).
- Orden dentro de categoría: **desc por conteo; empates alfabéticos**. Categoría vacía: no se pinta.
- Estados loading/error replican `Projects.tsx`: `t.loading` y `t.loadError` + botón `.retry-btn`
  con `t.retry` (ya existen en i18n global; no hacen falta strings nuevos).
- Se conservan las reglas genéricas `.is-active > .pixel-hand, button.is-active .pixel-hand`
  (el Navbar/menú móvil dependen de ellas; solo se borran los selectores `.pocket*`).

## Fuera de alcance

- **No hay commits** (el repo ya tiene cambios sin commitear de la vuelta anterior; el usuario
  decide cuándo commitear).
- `projectsData.test.ts` falla por un motivo **preexistente y ajeno** a este trabajo.
- `TechLogo.tsx` se queda (aunque tras este cambio quede sin importadores; no se borra sin
  petición explícita). `techGlyphs.ts` y `ApiTechIcon.tsx` siguen en uso.
- CSS `.tech-logo` y `.char-tech .tech-logo` se conservan (los usa `ApiTechIcon`/`CharacterCard`).

## Ficheros

| Fichero                                 | Acción                                                                        |
| --------------------------------------- | ----------------------------------------------------------------------------- |
| `src/data/technologies.ts`              | reescribir: mapa de categorías                                                |
| `src/hooks/useTechUsage.ts`             | nuevo: hook + tipos                                                           |
| `src/hooks/useTechUsage.test.ts`        | nuevo                                                                         |
| `src/components/sections/Tech.tsx`      | reescribir                                                                    |
| `src/components/sections/Tech.test.tsx` | reescribir                                                                    |
| `src/styles/sections.css`               | sustituir bloque `.pocket*` por `.tech*`; borrar `.pocket-desc .tech-logo-lg` |
| `src/styles/dialog.css`                 | quitar `.pocket .pixel-hand` de la lista L87-91                               |
| `src/i18n/es.ts`, `src/i18n/en.ts`      | quitar `tech.hint`                                                            |

---

## Tarea 1 — Mapa de categorías en `src/data/technologies.ts`

Reemplazar TODO el fichero (los exports viejos `Tech`, `TechGroup`, `techGroups` solo los usa
`Tech.tsx`, que se reescribe en la tarea 3):

```ts
export type TechCategoryId = "frontend" | "backend" | "tools";

// Orden de renderizado de las categorías.
export const TECH_GROUP_IDS: TechCategoryId[] = ["frontend", "backend", "tools"];

// Nombre de tecnología (tal cual aparece en `tecnologias[].nombre` de los JSON) → categoría.
export const techCategories: Record<string, TechCategoryId> = {
  // frontend
  HTML: "frontend",
  CSS: "frontend",
  JavaScript: "frontend",
  TypeScript: "frontend",
  React: "frontend",
  Angular: "frontend",
  Vite: "frontend",
  "Tailwind CSS": "frontend",
  // backend
  Java: "backend",
  "Spring Boot": "backend",
  Express: "backend",
  PostgreSQL: "backend",
  MariaDB: "backend",
  MongoDB: "backend",
  "Apache Kafka": "backend",
  // tools
  Docker: "tools",
  "Docker Compose": "tools",
};

// Una tecnología desconocida cae en tools para no perderla.
export function techCategoryOf(name: string): TechCategoryId {
  return techCategories[name] ?? "tools";
}
```

## Tarea 2 — Hook `useTechUsage` (TDD)

### 2a. Tests primero: `src/hooks/useTechUsage.test.ts` (rojo)

Seguir el patrón de `useProjects.test.ts` (`vi.stubGlobal("fetch", …)`, `vi.resetModules()` por
test porque la caché vive a nivel de módulo):

```ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import type { ProjectJson } from "../types/projects";

const tech = (nombre: string) => ({ nombre, svgPath: "", hex: "" });

const entry = (name: string, tecnologias?: ReturnType<typeof tech>[]): ProjectJson => ({
  name,
  description: null,
  lenguajes: [],
  enlaceDemo: "d",
  enlacePage: "p",
  imgUserUrl: "i",
  nameUserUrl: "u",
  ...(tecnologias ? { tecnologias } : {}),
});

const EXERCISES: ProjectJson[] = [
  entry("ej-html", [tech("HTML"), tech("CSS")]),
  entry("ej-react", [tech("React")]),
  entry("sin-tech"), // sin tecnologias: no debe contar
];

const PROJECTS: ProjectJson[] = [
  entry("pro-1", [tech("React"), tech("Spring Boot"), tech("Redis")]), // Redis: categoría desconocida → tools
];

const json = (body: unknown) => Promise.resolve({ ok: true, json: () => Promise.resolve(body) });

let fetchMock: ReturnType<typeof vi.fn>;

// Módulo fresco por test: la caché vive a nivel de módulo.
async function loadUseTechUsage() {
  vi.resetModules();
  return (await import("./useTechUsage")).useTechUsage;
}

beforeEach(() => {
  fetchMock = vi.fn((url: string) =>
    url.endsWith("proyectos.json") ? json(PROJECTS) : json(EXERCISES),
  );
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => vi.unstubAllGlobals());

describe("useTechUsage", () => {
  it("suma usos de ejercicios y proyectos, agrupa por categoría y ordena", async () => {
    const useTechUsage = await loadUseTechUsage();
    const { result } = renderHook(() => useTechUsage());
    await waitFor(() => expect(result.current.status).toBe("success"));

    expect(result.current.groups).toEqual([
      {
        id: "frontend",
        items: [
          { name: "React", count: 2 }, // suma ejercicios + proyectos
          { name: "CSS", count: 1 }, // empate alfabético antes que HTML
          { name: "HTML", count: 1 },
        ],
      },
      { id: "backend", items: [{ name: "Spring Boot", count: 1 }] },
      { id: "tools", items: [{ name: "Redis", count: 1 }] }, // desconocida → tools
    ]);
  });

  it("cachea una petición por archivo", async () => {
    const useTechUsage = await loadUseTechUsage();
    const a = renderHook(() => useTechUsage());
    const b = renderHook(() => useTechUsage());
    await waitFor(() => expect(a.result.current.status).toBe("success"));
    await waitFor(() => expect(b.result.current.status).toBe("success"));
    expect(fetchMock).toHaveBeenCalledTimes(2); // una vez por archivo
  });

  it("un fallo deja el estado en error y retry vuelve a pedir", async () => {
    fetchMock.mockRejectedValueOnce(new Error("network")); // primer fetch: projects.json
    const useTechUsage = await loadUseTechUsage();
    const { result } = renderHook(() => useTechUsage());
    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(fetchMock).toHaveBeenCalledTimes(2); // ambos archivos se pidieron

    result.current.retry();
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(fetchMock).toHaveBeenCalledTimes(3); // solo se repite el archivo fallido
  });
});
```

### 2b. Implementación: `src/hooks/useTechUsage.ts` (verde)

```ts
import { useEffect, useState } from "react";
import { TECH_GROUP_IDS, techCategoryOf, type TechCategoryId } from "../data/technologies";
import type { ProjectJson } from "../types/projects";

export type TechUsageItem = { name: string; count: number };
export type TechUsageGroup = { id: TechCategoryId; items: TechUsageItem[] };

export type TechUsageState = {
  status: "loading" | "success" | "error";
  groups: TechUsageGroup[];
  retry: () => void;
};

// Caché a nivel de módulo por archivo: todos los consumidores comparten la petición
// (mismo patrón que useProjects).
const cache = new Map<string, Promise<ProjectJson[]>>();

function fetchJson(file: string): Promise<ProjectJson[]> {
  let promise = cache.get(file);
  if (!promise) {
    const jsonUrl = `${import.meta.env.BASE_URL}data/${file}`.replace(/\/\//g, "/");
    promise = fetch(jsonUrl).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<ProjectJson[]>;
    });
    cache.set(file, promise);
    // Si falla, limpiamos la entrada para que un reintento vuelva a pedir los datos.
    promise.catch(() => {
      cache.delete(file);
    });
  }
  return promise;
}

function buildGroups(entries: ProjectJson[]): TechUsageGroup[] {
  const counts = new Map<string, number>();
  for (const entry of entries)
    for (const tech of entry.tecnologias ?? [])
      counts.set(tech.nombre, (counts.get(tech.nombre) ?? 0) + 1);

  const byCategory = new Map<TechCategoryId, TechUsageItem[]>();
  for (const [name, count] of counts) {
    const id = techCategoryOf(name);
    const items = byCategory.get(id) ?? [];
    items.push({ name, count });
    byCategory.set(id, items);
  }

  // Orden fijo de categorías; dentro, desc por conteo y empates alfabéticos;
  // las categorías vacías se omiten.
  return TECH_GROUP_IDS.flatMap((id) => {
    const items = byCategory.get(id);
    if (!items || items.length === 0) return [];
    items.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    return [{ id, items }];
  });
}

export function useTechUsage(): TechUsageState {
  const [state, setState] = useState<Omit<TechUsageState, "retry">>({
    status: "loading",
    groups: [],
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading", groups: [] });
    Promise.all([fetchJson("projects.json"), fetchJson("proyectos.json")])
      .then(([exercises, projects]) => {
        if (cancelled) return;
        setState({
          status: "success",
          groups: buildGroups([...exercises, ...projects]),
        });
      })
      .catch(() => {
        if (!cancelled) setState((prev) => ({ ...prev, status: "error" }));
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  return { ...state, retry: () => setAttempt((n) => n + 1) };
}
```

Verificación: `npx vitest run src/hooks/useTechUsage.test.ts` en verde.

## Tarea 3 — Sección `Tech.tsx` (TDD)

### 3a. Tests primero: reescribir `src/components/sections/Tech.test.tsx` (rojo)

Mokkear el hook igual que `Projects.test.tsx` mokkea `useProjects`:

```tsx
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import Tech from "./Tech";
import { useTechUsage } from "../../hooks/useTechUsage";

vi.mock("../../hooks/useTechUsage", () => ({ useTechUsage: vi.fn() }));

const hook = vi.mocked(useTechUsage);

afterEach(() => {
  cleanup();
  hook.mockReset();
});

describe("Tech — tecnologías por uso real", () => {
  it("mientras carga muestra el aviso de carga", () => {
    hook.mockReturnValue({ status: "loading", groups: [], retry: vi.fn() });
    render(<Tech />);
    expect(screen.getByText("Cargando…")).toBeTruthy();
  });

  it("pinta una cabecera por categoría y filas con nombre y conteo xN", () => {
    hook.mockReturnValue({
      status: "success",
      groups: [
        {
          id: "frontend",
          items: [
            { name: "HTML", count: 12 },
            { name: "CSS", count: 11 },
          ],
        },
        { id: "backend", items: [{ name: "Java", count: 4 }] },
        { id: "tools", items: [{ name: "Docker", count: 4 }] },
      ],
      retry: vi.fn(),
    });
    render(<Tech />);

    for (const label of ["Frontend..", "Backend..", "Tools.."])
      expect(screen.getByRole("heading", { name: label })).toBeTruthy();

    expect(screen.getByText("HTML")).toBeTruthy();
    expect(screen.getByText("x12")).toBeTruthy();
    expect(screen.getByText("Java")).toBeTruthy();
    expect(screen.getByText("x4")).toBeTruthy();
    expect(screen.getByText("Docker")).toBeTruthy();
  });

  it("no hay interacción: ni botones ni selección", () => {
    hook.mockReturnValue({
      status: "success",
      groups: [{ id: "frontend", items: [{ name: "HTML", count: 12 }] }],
      retry: vi.fn(),
    });
    render(<Tech />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("las categorías vacías no se pintan", () => {
    hook.mockReturnValue({
      status: "success",
      groups: [{ id: "frontend", items: [{ name: "HTML", count: 12 }] }],
      retry: vi.fn(),
    });
    render(<Tech />);
    expect(screen.queryByRole("heading", { name: "Backend.." })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Tools.." })).toBeNull();
  });

  it("en error ofrece reintentar", () => {
    const retry = vi.fn();
    hook.mockReturnValue({ status: "error", groups: [], retry });
    render(<Tech />);
    fireEvent.click(screen.getByRole("button", { name: "reintentar" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
```

### 3b. Implementación: reescribir `src/components/sections/Tech.tsx` (verde)

```tsx
import { useLanguage } from "../../i18n/LanguageContext";
import { useTechUsage } from "../../hooks/useTechUsage";

export default function Tech() {
  const { t } = useLanguage();
  const { status, groups, retry } = useTechUsage();

  if (status === "loading")
    return (
      <section id="tecnologias" className="scene">
        <div className="shell">
          <h2 className="scene-title">{`{ ${t.tech.title} }`}</h2>
          <p>{t.loading}</p>
        </div>
      </section>
    );

  if (status === "error")
    return (
      <section id="tecnologias" className="scene">
        <div className="shell">
          <h2 className="scene-title">{`{ ${t.tech.title} }`}</h2>
          <p>{t.loadError}</p>
          <button type="button" className="retry-btn" onClick={retry}>
            {t.retry}
          </button>
        </div>
      </section>
    );

  return (
    <section id="tecnologias" className="scene">
      <div className="shell">
        <h2 className="scene-title">{`{ ${t.tech.title} }`}</h2>

        <div className="tech-stack">
          {groups.map((group) => (
            <div className="tech-group" key={group.id}>
              <h3 className="tech-head">{`${t.tech.groups[group.id]}..`}</h3>
              <ul className="tech-box">
                {group.items.map((item) => (
                  <li className="tech-row" key={item.name}>
                    <span className="tech-name">{item.name}</span>
                    <span className="tech-count">x{item.count}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
```

Notas: se pierden los imports `useState`, `techGroups`, `TechLogo` y `PixelHand` (la sección ya
no es interactiva). Idioma por defecto en tests: es (los strings "Cargando…"/"reintentar" son los
de `es.ts`).

## Tarea 4 — i18n

- `src/i18n/es.ts`: borrar la línea `hint: "Elige una tecnología para ver su ficha.",` del bloque
  `tech`.
- `src/i18n/en.ts`: borrar la línea `hint: "Pick a technology to see its card.",`.
- `title` y `groups` se quedan. No se añaden strings: `loading`, `loadError` y `retry` ya existen
  en la raíz del diccionario (los usa `Projects.tsx`).
- `i18n.test.ts` no toca el bloque `tech`: no requiere cambios.

## Tarea 5 — CSS

### 5a. `src/styles/sections.css`

1. Sustituir el bloque `/* pocket */` (desde `.pocket {` hasta el cierre del
   `@media (min-width: 800px) { .pocket-body … }`, aprox. L328-439) por:

```css
/* tech — uso real (ejercicios + proyectos) */
.tech-stack {
  display: grid;
  gap: 1.5rem;
}

.tech-head {
  margin: 0 0 0.5rem;
  font-family: var(--font-pixel);
  font-size: 1.3rem;
  font-weight: 400;
  text-transform: lowercase;
  color: var(--floor);
}

.tech-box {
  margin: 0;
  padding: 0.35rem 1.1rem;
  list-style: none;
  background: var(--void);
  border: 4px solid #fff;
  box-shadow:
    inset 0 0 0 3px var(--void),
    inset 0 0 0 5px #fff,
    6px 6px var(--space-deep);
}

.tech-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  min-height: 2.75rem;
  font-size: 1.4rem;
}

.tech-row + .tech-row {
  border-top: 2px dashed rgb(255 255 255 / 0.16);
}

.tech-name {
  text-align: left;
}

.tech-count {
  font-family: var(--font-pixel);
  font-size: 1rem;
  color: var(--lilac);
  white-space: nowrap;
}

.is-active > .pixel-hand,
button.is-active .pixel-hand {
  visibility: visible;
}
```

**Ojo:** las dos reglas genéricas `.is-active … .pixel-hand` del final NO se borran: el Navbar
y el menú móvil dependen de ellas (en `dialog.css` solo se cubre `.topbar-links`/`.menu-list`,
no todo `.is-active`).

2. Borrar la regla huérfana `.pocket-desc .tech-logo-lg` (aprox. L663). Conservar `.tech-logo`
   (L651) y `.char-tech .tech-logo` (L526): los usa `ApiTechIcon`/`CharacterCard`.

3. En el bloque móvil (aprox. L1242-1286), sustituir las reglas `.pocket-tabs*`, `.pocket-list*`
   y `.pocket-desc*` por:

```css
.tech-head {
  font-size: 1.05rem;
}

.tech-box {
  padding: 0.25rem 0.8rem;
}

.tech-row {
  min-height: 2.5rem;
  font-size: 1.2rem;
}
```

### 5b. `src/styles/dialog.css`

En la lista `visibility: hidden` (aprox. L87-91) quitar la línea `.pocket .pixel-hand,`, dejando:

```css
.menu-list .pixel-hand,
.topbar-links .pixel-hand {
  visibility: hidden;
}
```

### 5c. Comprobación

`grep -rn "pocket" src/` no debe devolver nada cuando terminen las tareas 3 y 5.

## Tarea 6 — Verificación

1. `npx tsc --noEmit` → sin errores.
2. `npx vitest run` → todo verde salvo el fallo preexistente `projectsData.test.ts`.
3. `npm run build` → build correcto.
4. `npm run dev` → `http://localhost:8443/Porfolio/` → comprobar la sección
   `{ tecnologías }` contra `/tmp/opencode/tech-reference.png` (screenshot + Vi3ion):
   - cabeceras `frontend..` / `backend..` / `tools..` en minúsculas pixel;
   - filas con nombre a la izquierda y `xN` a la derecha;
   - recuentos esperados con datos reales: HTML x12, CSS x11, JavaScript x9, TypeScript x5,
     Vite x4, Angular x3, React x2, Tailwind CSS x2 (frontend); Java x4, Spring Boot x4,
     PostgreSQL x3, Express x2, Apache Kafka x1, MariaDB x1, MongoDB x1 (backend);
     Docker x4, Docker Compose x4 (tools).
   - comprobar también móvil (fila estrecha) y el estado de error desconectando la red si se
     desea (botón "reintentar").
5. **No commitear** (cambios previos sin commitear + estos; el usuario decide).
