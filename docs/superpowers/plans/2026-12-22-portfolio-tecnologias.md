# Portfolio: tecnologías detectadas con icono — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mostrar en el portfolio las tecnologías/frameworks detectados por la API `info-github` (`{ nombre, svgPath, hex }`) — con su icono en las tarjetas de proyectos y en la página de detalle — sin bajar las puntuaciones de Lighthouse.

**Architecture:** La API ya trae `tecnologias` en `GET /api/projects/{user}`; se extiende el endpoint por topic (1 línea: usar `GithubInfoFactory` en vez de `GitHubInfoMapper` directamente). El portfolio consume JSONs estáticos regenerados por `update-projects.yml`; el campo `tecnologias` es **opcional** en los tipos porque los JSON actuales aún no lo traen. El icono se pinta inline desde `svgPath`/`hex` del payload (sin CDN, sin registro por nombre), reutilizando la lógica de contraste de `TechLogo` y la clase CSS `tech-logo`.

**Tech Stack:** Portfolio: React 19, Vite 8, TypeScript 5.7, Vitest 5 + Testing Library (jsdom), oxfmt. API: Spring Boot (Java 25), kohsuke github, Mockito/MockMvc, Jackson 3.

**Spec:** Diseño aprobado por el usuario el 2026-12-22 (opción B), resumido en la sección "Diseño aprobado" de este documento.

## Diseño aprobado

- `ProjectJson.tecnologias?: Tecnologia[]` con `Tecnologia = { nombre: string; svgPath: string; hex: string }`.
- `CharacterCard`: fila `char-tech` con `icono + nombre` por tecnología detectada, solo si hay alguna.
- `ProjectPage`: las tecnologías detectadas se listan en el bloque `{ tecnologías }` existente, junto a los lenguajes (la API garantiza sin duplicidad con `lenguajes`).
- Endpoint por topic de info-github: usa `GithubInfoFactory.buildInfoList` (rellena `tecnologias`); mismo DTO de siempre.
- Sin cambios en i18n (no hacen falta keys nuevas), en los workflows, ni en `public/lighthouse-scores.json` (lo gestiona CI).

## Global Constraints

- **Sin dependencias nuevas** en ninguno de los dos repos.
- **Sin CDN**: los iconos son `<path d={svgPath}>` inline; sin peticiones de red nuevas.
- `tecnologias` es opcional en todos los tipos y la UI debe renderizar **idéntico a hoy** cuando falta o está vacía (`undefined` o `[]`).
- Lighthouse: después ≥ antes en las 4 categorías; `accessibility`, `best-practices` y `seo` deben seguir en `1`.
- Commits: conventional commits en español, uno por tarea. **No push** (no hay credenciales en el entorno; el push es del usuario).
- No tocar `.github/workflows/*` ni `public/lighthouse-scores.json`.
- Estilos: seguir el estilo circundante (oxfmt); en portfolio, los ficheros bajo `src/components` usan 2 espacios de indentación, `src/types` y `src/hooks` 4.
- Pruebas info-github: `GH_API_TOKEN=dummy ./mvnw test` ejecutado desde el directorio `github/` (la env es obligatoria por `GithubApplicationTests.contextLoads`).
- Nivel (`deriveLevel`) sigue calculándose solo con `lenguajes`: las tecnologías NO afectan al LVL (decisión de producto ya tomada).

## Review Focus

- **JSON antiguo sin `tecnologias`** (estado actual de `public/data/*.json` hasta regenerar): la UI debe verse igual que hoy → test "sin tecnologías" en CharacterCard y ProjectPage (tareas 4 y 5).
- **`tecnologias: []`**: debe comportarse como ausente (ni fila vacía ni `<li>` fantasma) → caso de test con array vacío en CharacterCard (tarea 4); la guarda `?.length` cubre ambos.
- **Nombre de tecnología repetido entre `lenguajes` y `tecnologias`** (la API deduplica, pero la UI no debe romperse): keys con prefijo `fw-` en ProjectPage → cubierto por el diseño de la tarea 5.
- **`hex` con mayúsculas/minúsculas mixtas o brillo extremo** (catálogo cerrado de 14 tecnologías, pero el color se calcula del payload): `techColor` usa los mismos umbrales que `TechLogo` hoy → tests de `techColor` (tarea 3).
- **Regresión de Lighthouse por el DOM nuevo** (layout shift, a11y de los svg): iconos `aria-hidden` con texto visible + auditoría antes/después (tareas 1 y 6).

---

### Task 1: Baseline de Lighthouse y tests (sin tocar código)

**Files:**
- No modifica nada del repo. Genera `/tmp/opencode/lh-before.json`.

**Interfaces:**
- Consumes: nada.
- Produces: scores baseline de Lighthouse del build actual de `main` (referencia para la tarea 6) y confirmación de que la suite de portfolio pasa verde antes de empezar.

- [ ] **Step 1: Suite verde en `main`**

Run: `cd /home/lira/Documentos/GitHub/Porfolio && git status --short && npm test`
Expected: árbol limpio (salvo `docs/superpowers/plans/…` de este plan) y todos los tests en PASS.

- [ ] **Step 2: Build de producción**

Run: `cd /home/lira/Documentos/GitHub/Porfolio && npm run build`
Expected: BUILD OK, `dist/index.html` generado.

- [ ] **Step 3: Servir el build bajo su base real `/Porfolio/`**

Run (en background): `cd /home/lira/Documentos/GitHub/Porfolio && PORT=8443 npx vite preview`
Expected: "Local: http://localhost:8443/Porfolio/". `vite preview` respeta `base: '/Porfolio/'`.

- [ ] **Step 4: Auditar con Lighthouse local**

Run: `lighthouse http://localhost:8443/Porfolio/ --chrome-flags="--headless=new --no-sandbox --disable-dev-shm-usage" --only-categories=performance,accessibility,best-practices,seo --output=json --output-path=/tmp/opencode/lh-before.json --quiet`
Expected: fichero JSON generado sin errores.

- [ ] **Step 5: Registrar los scores baseline**

Run: `node -e 'const r=require("/tmp/opencode/lh-before.json"); for (const [k,c] of Object.entries(r.categories)) console.log(k, c.score)'`
Expected: imprimir las 4 puntuaciones (referencia actual del sitio en vivo: performance 0.95, resto 1). Anotarlas en la sesión.

- [ ] **Step 6: Detener el preview**

Matar el proceso de `vite preview` en background (Ctrl-C / kill del PID).

---

### Task 2: info-github — el endpoint por topic también devuelve `tecnologias`

**Files:**
- Modify: `/home/lira/Documentos/GitHub/17_Armeria_Enunciado/info-github/github/src/main/java/com/info/github/Infraestructure/controller/GitHubController.java`
- Modify: `/home/lira/Documentos/GitHub/17_Armeria_Enunciado/info-github/github/src/test/java/com/info/github/Infraestructure/controller/GitHubControllerTest.java`
- Modify: `/home/lira/Documentos/GitHub/17_Armeria_Enunciado/info-github/README.md` (línea ~87)

**Interfaces:**
- Consumes: `GithubInfoFactory.buildInfoList(List<GHRepository>) -> List<Info>` (ya existe y rellena `tecnologias`); `Info.setTecnologias(List<Tecnologia>)`; records `Tecnologia(String nombre, String svgPath, String hex)` y `TecnologiaDto(String nombre, String svgPath, String hex)`; `GithubInfoResponseDto` de 8 campos con `List<TecnologiaDto> tecnologias` en 4ª posición.
- Produces: `GET /api/projects/{user}/topic/{topic}` devuelve `tecnologias` por repo (mismo contrato que `/api/projects/{user}`). `update-projects.yml` no cambia: ya descarga este endpoint a `proyectos.json`.

- [ ] **Step 1: Rama**

Run: `cd /home/lira/Documentos/GitHub/17_Armeria_Enunciado/info-github && git checkout -b topic-tecnologias`
Expected: rama creada desde `main` (8c42f54).

- [ ] **Step 2: Reescribir el test del topic (RED)**

Sustituir `getProjectsByTopicDevuelveLosReposMapeados` por (imports nuevos: `com.info.github.Domain.model.Tecnologia` y `com.info.github.Infraestructure.Adapter.dto.in.TecnologiaDto`; el mock pasa de `mapper.toInfoList` a `infoFactory.buildInfoList`):

```java
@Test
void getProjectsByTopicDevuelveLosReposConTecnologias() throws Exception {
    GHRepository repo = mock(GHRepository.class);
    when(gitHubService.getUserReposByTopic(USUARIO, TOPIC)).thenReturn(List.of(repo));

    Info info = new Info("mi-proyecto", "Proyecto de prueba", List.of("Java"),
            "https://github.com/tapulira-afk/mi-proyecto",
            "https://tapulira-afk.github.io/mi-proyecto/",
            "https://avatars.example/img", "tapulira-afk");
    info.setTecnologias(List.of(new Tecnologia("React", "M6 0", "61DAFB")));
    GithubInfoResponseDto dto = new GithubInfoResponseDto("mi-proyecto", "Proyecto de prueba",
            List.of("Java"), List.of(new TecnologiaDto("React", "M6 0", "61DAFB")),
            "https://github.com/tapulira-afk/mi-proyecto",
            "https://tapulira-afk.github.io/mi-proyecto/", "https://avatars.example/img",
            "tapulira-afk");

    when(infoFactory.buildInfoList(anyList())).thenReturn(List.of(info));
    when(mapper.toDtoList(anyList())).thenReturn(List.of(dto));

    mockMvc.perform(get("/api/projects/{user}/topic/{topic}", USUARIO, TOPIC))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].name").value("mi-proyecto"))
            .andExpect(jsonPath("$[0].lenguajes[0]").value("Java"))
            .andExpect(jsonPath("$[0].tecnologias[0].nombre").value("React"))
            .andExpect(jsonPath("$[0].tecnologias[0].svgPath").value("M6 0"))
            .andExpect(jsonPath("$[0].tecnologias[0].hex").value("61DAFB"))
            .andExpect(jsonPath("$[0].enlaceDemo").value("https://github.com/tapulira-afk/mi-proyecto"));
}
```

El test `getProjectsByTopicDevuelveBadGatewaySiGitHubFalla` NO se toca.

- [ ] **Step 3: Ejecutar y verificar FAIL**

Run: `cd /home/lira/Documentos/GitHub/17_Armeria_Enunciado/info-github/github && GH_API_TOKEN=dummy ./mvnw test -Dtest=GitHubControllerTest`
Expected: FAIL — el controller aún llama a `mapper.toInfoList` (mock sin stub → lista vacía → falla `jsonPath $[0]`).

- [ ] **Step 4: Cambiar el controller (GREEN)**

En `getProjectsByTopic`, sustituir:

```java
List<Info> infoRepos = mapper.toInfoList(repos);
```

por:

```java
List<Info> infoRepos = infoFactory.buildInfoList(repos);
```

- [ ] **Step 5: Suite completa de info-github**

Run: `cd /home/lira/Documentos/GitHub/17_Armeria_Enunciado/info-github/github && GH_API_TOKEN=dummy ./mvnw test`
Expected: BUILD SUCCESS, 0 failures (suite completa, incluidas las de detección).

- [ ] **Step 6: README**

En `/home/lira/Documentos/GitHub/17_Armeria_Enunciado/info-github/README.md` (línea ~87), sustituir la nota:

> Nota: la detección se aplica a `GET /api/projects/{user}`. El endpoint por topic (`/api/projects/{user}/topic/{topic}`) todavía no incluye el bloque `tecnologias`.

por:

> Nota: la detección se aplica a los dos endpoints de proyectos: `GET /api/projects/{user}` y `GET /api/projects/{user}/topic/{topic}`.

- [ ] **Step 7: Commit**

```bash
cd /home/lira/Documentos/GitHub/17_Armeria_Enunciado/info-github
git add README.md github/src/main/java/com/info/github/Infraestructure/controller/GitHubController.java github/src/test/java/com/info/github/Infraestructure/controller/GitHubControllerTest.java
git commit -m "feat: el endpoint por topic también devuelve tecnologias"
```

---

### Task 3: Portfolio — tipos, helper de contraste compartido e `ApiTechIcon`

**Files:**
- Modify: `/home/lira/Documentos/GitHub/Porfolio/src/types/projects.ts`
- Create: `/home/lira/Documentos/GitHub/Porfolio/src/utils/techColor.ts`
- Test: `/home/lira/Documentos/GitHub/Porfolio/src/utils/techColor.test.ts`
- Modify: `/home/lira/Documentos/GitHub/Porfolio/src/components/ui/TechLogo.tsx`
- Create: `/home/lira/Documentos/GitHub/Porfolio/src/components/ui/ApiTechIcon.tsx`

**Interfaces:**
- Consumes: nada de otras tareas.
- Produces:
  - `type Tecnologia = { nombre: string; svgPath: string; hex: string }` y `ProjectJson.tecnologias?: Tecnologia[]` (tasks 4 y 5 los usan).
  - `techColor(hex: string): string` en `src/utils/techColor.ts` (lo usa `TechLogo` y `ApiTechIcon`).
  - `ApiTechIcon({ tech: Tecnologia, className?: string })` default export (tasks 4 y 5 lo pintan).

- [ ] **Step 1: Rama + commit del propio plan**

Run: `cd /home/lira/Documentos/GitHub/Porfolio && git checkout -b portfolio-tecnologias && git add docs/superpowers/plans/2026-12-22-portfolio-tecnologias.md && git commit -m "docs: plan de tecnologías detectadas en el portfolio"`
Expected: rama creada desde `main` (7455147) con el plan commiteado.

- [ ] **Step 2: Test fallante de `techColor` (RED)**

Crear `src/utils/techColor.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { techColor } from "./techColor";

describe("techColor", () => {
    it("usa blanco para hex oscuros", () => {
        expect(techColor("181717")).toBe("#ffffff"); // GitHub
    });
    it("mezcla con blanco para hex medios", () => {
        expect(techColor("8B8B8B")).toBe("color-mix(in srgb, #8B8B8B 55%, #fff)");
    });
    it("usa el hex tal cual para hex claros", () => {
        expect(techColor("61DAFB")).toBe("#61DAFB"); // React
    });
});
```

- [ ] **Step 3: Ejecutar y verificar FAIL**

Run: `cd /home/lira/Documentos/GitHub/Porfolio && npx vitest run src/utils/techColor.test.ts`
Expected: FAIL — módulo `./techColor` no existe.

- [ ] **Step 4: Implementar `techColor.ts` (GREEN)**

Crear `src/utils/techColor.ts` con la lógica de luminancia exacta que hoy tiene `TechLogo` (mismos umbrales 0.3 / 0.55):

```ts
// Color legible para un icono según la luminancia de su hex:
// blanco en oscuros, mezcla en medios, el propio hex en claros.
export function techColor(hex: string): string {
  const n = parseInt(hex, 16);
  const l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return l < 0.3 ? "#ffffff" : l < 0.55 ? `color-mix(in srgb, #${hex} 55%, #fff)` : `#${hex}`;
}
```

Run: `npx vitest run src/utils/techColor.test.ts` → PASS.

- [ ] **Step 5: Refactorizar `TechLogo` para usar el helper**

En `src/components/ui/TechLogo.tsx`: eliminar la función local `lightness` y el cálculo inline de `color`; importar `techColor` de `../../utils/techColor` y usar `fill={techColor(g.hex)}`. Comportamiento idéntico (mismo algoritmo, ahora compartido).

- [ ] **Step 6: Añadir el tipo `Tecnologia` y el campo opcional**

En `src/types/projects.ts`: añadir antes de `ProjectJson`

```ts
export type Tecnologia = {
    nombre: string;
    svgPath: string;
    hex: string;
};
```

y añadir al final de `ProjectJson` (tras `nameUserUrl: string;`) la línea

```ts
    tecnologias?: Tecnologia[];
```

- [ ] **Step 7: Crear `ApiTechIcon`**

Crear `src/components/ui/ApiTechIcon.tsx`:

```tsx
import type { Tecnologia } from "../../types/projects";
import { techColor } from "../../utils/techColor";

// Icono de una tecnología devuelta por la API (svgPath + hex ya resueltos).
export default function ApiTechIcon({ tech, className = "" }: { tech: Tecnologia; className?: string }) {
  return (
    <svg className={`tech-logo ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      <path d={tech.svgPath} fill={techColor(tech.hex)} />
    </svg>
  );
}
```

- [ ] **Step 8: Suite completa + commit**

Run: `cd /home/lira/Documentos/GitHub/Porfolio && npm test`
Expected: PASS (ningún test roto; el refactor de `TechLogo` es equivalente).

```bash
git add src/types/projects.ts src/utils/techColor.ts src/utils/techColor.test.ts src/components/ui/TechLogo.tsx src/components/ui/ApiTechIcon.tsx
git commit -m "feat: tipos de tecnologías del payload e icono ApiTechIcon"
```

---

### Task 4: Portfolio — las tarjetas muestran las tecnologías detectadas

**Files:**
- Modify: `/home/lira/Documentos/GitHub/Porfolio/src/components/ui/CharacterCard.tsx`
- Modify: `/home/lira/Documentos/GitHub/Porfolio/src/styles/sections.css` (bloque nuevo tras `.char-tags span`, ~línea 505)
- Test: `/home/lira/Documentos/GitHub/Porfolio/src/components/ui/CharacterCard.test.tsx` (create)

**Interfaces:**
- Consumes: `Project.tecnologias?: Tecnologia[]` (task 3), `ApiTechIcon` (task 3).
- Produces: fila `.char-tech` en la tarjeta. Nada posterior la consume (entrega final visible).

- [ ] **Step 1: Tests fallantes (RED)**

Crear `src/components/ui/CharacterCard.test.tsx` (sin provider de i18n: el contexto por defecto es `es`, igual que hace `Projects.test.tsx`):

```tsx
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import CharacterCard from "./CharacterCard";
import type { Project } from "../../types/projects";

const base: Project = {
    name: "Armeria", description: "A", lenguajes: ["HTML"], enlaceDemo: "d", enlacePage: "p",
    imgUserUrl: "i", nameUserUrl: "u", slug: "armeria", level: 2, prettyName: "Armeria",
};

describe("CharacterCard (tecnologías detectadas)", () => {
    it("no pinta la fila de tecnologías cuando el proyecto no las trae", () => {
        render(<CharacterCard project={base} />);
        expect(screen.queryByText("React")).toBeNull();
        expect(document.querySelector(".char-tech")).toBeNull();
    });

    it("no pinta la fila cuando tecnologias es un array vacío", () => {
        render(<CharacterCard project={{ ...base, tecnologias: [] }} />);
        expect(document.querySelector(".char-tech")).toBeNull();
    });

    it("pinta un chip con icono y nombre por tecnología detectada", () => {
        render(<CharacterCard project={{ ...base, tecnologias: [{ nombre: "React", svgPath: "M6 0", hex: "61DAFB" }] }} />);
        expect(screen.getByText("React")).toBeTruthy();
        expect(document.querySelector(".char-tech svg path")?.getAttribute("d")).toBe("M6 0");
    });
});
```

Run: `npx vitest run src/components/ui/CharacterCard.test.tsx`
Expected: FAIL (el tercer test falla: no existe `.char-tech`; los dos primeros pasan ya).

- [ ] **Step 2: Implementar la fila en `CharacterCard` (GREEN)**

Añadir el import `import ApiTechIcon from "./ApiTechIcon";` y, justo después del bloque `</div>` de `.char-tags`, insertar:

```tsx
      {project.tecnologias?.length ? (
        <div className="char-tech">
          {project.tecnologias.map((tech) => (
            <span key={tech.nombre}><ApiTechIcon tech={tech} />{tech.nombre}</span>
          ))}
        </div>
      ) : null}
```

- [ ] **Step 3: CSS**

En `src/styles/sections.css`, tras el bloque `.char-tags span { … }`, añadir:

```css
.char-tech {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.char-tech span {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.1rem 0.5rem;
  background: var(--void);
  color: #fff;
  font-family: var(--font-pixel);
  font-size: 0.8rem;
}

.char-tech .tech-logo {
  width: 1rem;
  height: 1rem;
}
```

- [ ] **Step 4: Tests + commit**

Run: `npx vitest run src/components/ui/CharacterCard.test.tsx` → PASS; luego `npm test` → PASS.

```bash
git add src/components/ui/CharacterCard.tsx src/components/ui/CharacterCard.test.tsx src/styles/sections.css
git commit -m "feat: las tarjetas muestran las tecnologías detectadas con su icono"
```

---

### Task 5: Portfolio — la página de detalle lista las tecnologías detectadas

**Files:**
- Modify: `/home/lira/Documentos/GitHub/Porfolio/src/pages/ProjectPage.tsx`
- Modify: `/home/lira/Documentos/GitHub/Porfolio/src/hooks/useProjects.test.ts`
- Test: `/home/lira/Documentos/GitHub/Porfolio/src/pages/ProjectPage.test.tsx` (create)

**Interfaces:**
- Consumes: `Project.tecnologias` (task 3), `ApiTechIcon` (task 3), patrón de mock de `useProjects` de `Projects.test.tsx`.
- Produces: entrega final visible. `useProjects` NO se modifica (el spread `...p` ya propaga `tecnologias`).

- [ ] **Step 1: Fijar el contrato de propagación en `useProjects.test.ts`**

En la fixture `RAW`, añadir al primer proyecto (`armeria`) el campo `tecnologias: [{ nombre: "React", svgPath: "M6 0", hex: "61DAFB" }]`. En el test "deriva slug, nivel y nombre legible…", añadir tras las aserciones existentes:

```ts
        expect(projects[0].tecnologias).toEqual([{ nombre: "React", svgPath: "M6 0", hex: "61DAFB" }]);
```

Run: `npx vitest run src/hooks/useProjects.test.ts`
Expected: PASS (el hook ya propaga el campo vía spread; el test fija el contrato para el futuro).

- [ ] **Step 2: Tests fallantes de `ProjectPage` (RED)**

Crear `src/pages/ProjectPage.test.tsx`:

```tsx
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

vi.mock("../hooks/useProjects", () => ({ useProjects: vi.fn() }));

import { useProjects } from "../hooks/useProjects";
import ProjectPage from "./ProjectPage";
import type { Project } from "../types/projects";

const hook = vi.mocked(useProjects);

const project: Project = {
    name: "Armeria", description: "A", lenguajes: ["HTML"], enlaceDemo: "d", enlacePage: "",
    imgUserUrl: "i", nameUserUrl: "u", slug: "armeria", level: 2, prettyName: "Armeria",
};

beforeEach(() => {
    hook.mockReset();
    window.scrollTo = vi.fn(); // jsdom no implementa scrollTo
});
afterEach(() => cleanup());

describe("ProjectPage (tecnologías detectadas)", () => {
    it("lista lenguajes y tecnologías detectadas en el mismo bloque", () => {
        hook.mockReturnValue({
            status: "success",
            projects: [{ ...project, tecnologias: [{ nombre: "React", svgPath: "M6 0", hex: "61DAFB" }] }],
            retry: vi.fn(),
        });
        render(<ProjectPage slug="armeria" />);
        expect(screen.getByText("HTML")).toBeTruthy();
        expect(screen.getByText("React")).toBeTruthy();
        expect(document.querySelector(".project-tech svg path")?.getAttribute("d")).toBeTruthy();
    });

    it("sin tecnologías detectadas solo lista los lenguajes", () => {
        hook.mockReturnValue({ status: "success", projects: [project], retry: vi.fn() });
        render(<ProjectPage slug="armeria" />);
        expect(screen.getByText("HTML")).toBeTruthy();
        expect(screen.queryByText("React")).toBeNull();
    });
});
```

Run: `npx vitest run src/pages/ProjectPage.test.tsx`
Expected: FAIL en el primer test ("React" no se renderiza todavía).

- [ ] **Step 3: Implementar en `ProjectPage` (GREEN)**

Añadir el import `import ApiTechIcon from "../components/ui/ApiTechIcon";` y, dentro del `<ul>` de `.project-tech`, después del `map` de `lenguajes`, añadir:

```tsx
            {project.tecnologias?.map((tech) => (
              <li key={`fw-${tech.nombre}`}><ApiTechIcon tech={tech} />{tech.nombre}</li>
            ))}
```

El prefijo `fw-` evita colisión de keys si algún día un nombre coincidiera con un lenguaje.

- [ ] **Step 4: Suite completa + commit**

Run: `npx vitest run src/pages/ProjectPage.test.tsx` → PASS; luego `npm test` → PASS.

```bash
git add src/pages/ProjectPage.tsx src/pages/ProjectPage.test.tsx src/hooks/useProjects.test.ts
git commit -m "feat: la página de detalle lista las tecnologías detectadas"
```

---

### Task 6: Verificación final y Lighthouse antes/después

**Files:**
- No modifica código (salvo arreglos si algo regresa; en ese caso, commit adicional correcto).

**Interfaces:**
- Consumes: baseline de la tarea 1 (`/tmp/opencode/lh-before.json`), tasks 2–5 completas.
- Produces: verificación completa + ramas mergeadas a `main` local (el push es del usuario).

- [ ] **Step 1: Suite y build finales**

Run: `cd /home/lira/Documentos/GitHub/Porfolio && npm test && npm run build`
Expected: PASS + build OK.

- [ ] **Step 2: Auditar el build modificado**

Run (background): `cd /home/lira/Documentos/GitHub/Porfolio && PORT=8443 npx vite preview`
Luego: `lighthouse http://localhost:8443/Porfolio/ --chrome-flags="--headless=new --no-sandbox --disable-dev-shm-usage" --only-categories=performance,accessibility,best-practices,seo --output=json --output-path=/tmp/opencode/lh-after.json --quiet`
Expected: JSON generado.

- [ ] **Step 3: Comparar antes/después**

Run: `node -e 'const b=require("/tmp/opencode/lh-before.json"), a=require("/tmp/opencode/lh-after.json"); for (const k of Object.keys(b.categories)) console.log(k, b.categories[k].score, "->", a.categories[k].score)'`
Criterio de éxito: cada categoría `after ≥ before`; `accessibility`, `bestPractices` y `seo` a `1`. Si performance baja más de 0.02 (ruido típico de Lighthouse local), repetir ambos audits una vez antes de darlo por roto. Matar el preview después.

- [ ] **Step 4: Merge local de las ramas (sin push)**

```bash
cd /home/lira/Documentos/GitHub/Porfolio && git checkout main && git merge --ff-only portfolio-tecnologias
cd /home/lira/Documentos/GitHub/17_Armeria_Enunciado/info-github && git checkout main && git merge --ff-only topic-tecnologias
```

Expected: `main` de ambos repos contiene el trabajo; sin push (lo hará el usuario con sus credenciales).

- [ ] **Step 5: Recordatorio al usuario**

Tras el push, ejecutar el workflow `update-projects.yml` (workflow_dispatch) para que `public/data/*.json` incluyan `tecnologias` y las tarjetas se pinten solas. Hasta entonces la UI se ve como hoy (campo opcional).