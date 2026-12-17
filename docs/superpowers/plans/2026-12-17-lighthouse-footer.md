# Lighthouse Footer — Plan de Implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mostrar las 4 puntuaciones de Lighthouse (anillos coloreados estilo Lighthouse) en el footer del portafolio, actualizadas automáticamente tras cada deploy mediante GitHub Actions.

**Architecture:** Un workflow (`workflow_run`) audita la URL publicada con `treosh/lighthouse-ci-action@v13` tras cada deploy exitoso y commitea `public/lighthouse-scores.json` (con `[skip ci]`). El footer hace fetch de ese JSON (servido estáticamente con el sitio) y renderiza 4 anillos SVG; ante cualquier fallo renderiza `null` (degradación elegante).

**Tech Stack:** React 19, Vite 8, TypeScript 5.7, CSS plano en `src/styles/sections.css`, pnpm, oxfmt, Vitest + Testing Library (nuevo, dev-only), GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-17-lighthouse-footer-design.md`

## Global Constraints

- Paleta y tipografías existentes ONLY (tokens en `src/styles/tokens.css`): `--juice` (#1fb5ad, ok/verde), `--gold` (#f4c46a, warn/naranja), `--hp` (#ff2d3d, bad/rojo), `--lilac`, `--void`, `--font-pixel` (Pixelify Sans), `--font-hand` (Gaegu). Nada de colores crudos de Lighthouse.
- Estética: seguir el lenguaje visual del footer (`.footer-box`: fondo `--void`, borde `4px solid #fff`, font pixel). Pedido explícito de la usuaria: "que el estilo siga la estética de la página".
- Strings con apóstrofes entre comillas dobles (AGENTS.md). Componentes como default export (AGENTS.md).
- Todo copy visible pasa por i18n (`src/i18n/es.ts` + `en.ts`; `Dict = typeof es` fuerza paridad).
- Sin dependencias runtime nuevas. Dev-only: vitest, @testing-library/react, jsdom.
- Formato: `pnpm format` (oxfmt) antes de commitear; el repo ya está formateado.
- CI sin bucles: el commit del JSON lleva `[skip ci]` en el mensaje; el workflow tiene `concurrency` propia.
- URL del sitio: `https://tapulira-afk.github.io/Porfolio/` (base Vite `/Porfolio/` vía `import.meta.env.BASE_URL`).
- Los workflows existentes usan indentación de 4 espacios y `actions/checkout@v4`; el nuevo workflow los imita.

## Review Focus

Fallos más probables que ningún test unitario cubre del todo:

1. **JSON ausente o fetch fallido** (preview de Figma, primer deploy antes de que corra el workflow): el footer debe renderizarse intacto y sin errores en consola → testeado en Task 3 ("renders nothing when the fetch fails").
2. **JSON corrupto** (parse error): mismo degrado a `null` → testeado en Task 3 ("renders nothing when the JSON is corrupt").
3. **Bordes exactos de banda** (0.9 y 0.5): el color debe cambiar en el borde correcto → testeado en Task 2.
4. **`reportUrl: null`** (siembra inicial): los anillos deben renderizar sin `<a>` roto → testeado en Task 3.
5. **Bucle de CI**: el commit del JSON no debe re-disparar deploy → audit (inspección + primera ejecución real, Task 5). El guard `git diff --staged --quiet` más `[skip ci]` lo cierran.

---

### Task 1: Infraestructura de tests (Vitest + Testing Library)

El repo no tiene tests. Se añade el mínimo harness (jsdom) verificado con un smoke test real sobre el `Footer` existente.

**Files:**
- Modify: `package.json` (script `test` + devDependencies)
- Create: `vitest.config.ts`
- Test: `src/components/layout/Footer.test.tsx`

**Interfaces:**
- Consumes: nada.
- Produces: comando `pnpm test` y config Vitest (jsdom + plugin react) que usan Tasks 2–3.

- [ ] **Step 1: Instalar dependencias dev**

Run: `pnpm add -D vitest @testing-library/react jsdom`
Expected: instalación OK, `package.json` actualizado y `pnpm-lock.yaml` modificado.

- [ ] **Step 2: Crear `vitest.config.ts`**

Config propia (no reutiliza `vite.config.ts` para no arrastrar los plugins de Figma/Tailwind):

```ts
import path from "node:path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "jsdom",
  },
})
```

- [ ] **Step 3: Añadir script `test` en `package.json`**

En `scripts`, junto a `preview`: `"test": "vitest run"`.

- [ ] **Step 4: Escribir el smoke test del Footer**

`src/components/layout/Footer.test.tsx`:

```tsx
import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import Footer from "./Footer"

describe("Footer", () => {
  it("renders the copyright line", () => {
    render(<Footer />)
    expect(screen.getByText(/©/)).toBeTruthy()
  })
})
```

- [ ] **Step 5: Ejecutar `pnpm test`**

Expected: PASS (1 test). Si falla por JSX/transform, revisar que `vitest.config.ts` carga el plugin react.

- [ ] **Step 6: Formatear y commitear**

```bash
pnpm format
git add package.json pnpm-lock.yaml vitest.config.ts src/components/layout/Footer.test.tsx
git commit -m "chore: add vitest testing setup"
```

---

### Task 2: Lógica de bandas + datos semilla

**Files:**
- Create: `src/utils/lighthouse.ts`
- Test: `src/utils/lighthouse.test.ts`
- Create: `public/lighthouse-scores.json`

**Interfaces:**
- Consumes: nada.
- Produces (Task 3 los consume EXACTAMENTE con estos nombres):
  - `export type LighthouseBand = "good" | "warn" | "bad"`
  - `export type LighthouseScoreKey = "performance" | "accessibility" | "bestPractices" | "seo"`
  - `export interface LighthouseScoresData { url: string; generatedAt: string; reportUrl: string | null; scores: Record<LighthouseScoreKey, number> }`
  - `export function scoreBand(score: number): LighthouseBand` — `score` en 0–1; `>= 0.9` → `"good"`, `>= 0.5` → `"warn"`, resto `"bad"`.

- [ ] **Step 1: Escribir el test que falla**

`src/utils/lighthouse.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { scoreBand } from "./lighthouse"

describe("scoreBand", () => {
  it("maps scores >= 0.9 to good", () => {
    expect(scoreBand(1)).toBe("good")
    expect(scoreBand(0.9)).toBe("good")
  })

  it("maps scores 0.5–0.89 to warn", () => {
    expect(scoreBand(0.89)).toBe("warn")
    expect(scoreBand(0.5)).toBe("warn")
  })

  it("maps scores < 0.5 to bad", () => {
    expect(scoreBand(0.49)).toBe("bad")
    expect(scoreBand(0)).toBe("bad")
  })
})
```

- [ ] **Step 2: Ejecutar y verificar que falla**

Run: `pnpm test src/utils/lighthouse.test.ts`
Expected: FAIL — no puede resolver `./lighthouse`.

- [ ] **Step 3: Implementar `src/utils/lighthouse.ts`**

Contenido exacto: los tres tipos del bloque Interfaces + `scoreBand` con las comparaciones de arriba (dos `if`/return, sin librerías).

- [ ] **Step 4: Ejecutar y verificar que pasa**

Run: `pnpm test`
Expected: PASS (4 tests: 3 de bandas + smoke del Footer).

- [ ] **Step 5: Crear la siembra `public/lighthouse-scores.json`**

Contenido exacto (última auditoría conocida; `reportUrl: null` porque el informe anterior era local y efímero — el primer run del workflow lo rellenará):

```json
{
  "url": "https://tapulira-afk.github.io/Porfolio/",
  "generatedAt": "2026-12-17T12:00:00.000Z",
  "reportUrl": null,
  "scores": {
    "performance": 0.99,
    "accessibility": 1,
    "bestPractices": 0.78,
    "seo": 1
  }
}
```

Verificar que parsea: `node -e "JSON.parse(require('fs').readFileSync('public/lighthouse-scores.json', 'utf8')); console.log('ok')"` → `ok`.

- [ ] **Step 6: Commitear**

```bash
pnpm format
git add src/utils/lighthouse.ts src/utils/lighthouse.test.ts public/lighthouse-scores.json
git commit -m "feat: add lighthouse score band util and seed scores"
```

---

### Task 3: Componente de anillos + i18n + estilos + montaje en el Footer

**Files:**
- Modify: `src/i18n/es.ts` (insertar bloque `lighthouse` entre `contact` y `footer`)
- Modify: `src/i18n/en.ts` (misma posición)
- Create: `src/components/layout/LighthouseScores.tsx`
- Test: `src/components/layout/LighthouseScores.test.tsx`
- Modify: `src/styles/sections.css` (tras el bloque `.footer-links .brand-icon`, antes del comentario `/* móvil */`)
- Modify: `src/components/layout/Footer.tsx` (montar el componente)

**Interfaces:**
- Consumes: Task 2 — `LighthouseScoresData`, `LighthouseScoreKey`, `scoreBand` de `../../utils/lighthouse`.
- Produces: default export `LighthouseScores()` (sin props), usado por `Footer.tsx`.

- [ ] **Step 1: Añadir las claves i18n**

En `src/i18n/es.ts`, entre `contact:` y `footer:`:

```ts
  lighthouse: {
    title: "lighthouse",
    performance: "rendimiento",
    accessibility: "accesibilidad",
    bestPractices: "buenas prácticas",
    seo: "seo",
  },
```

En `src/i18n/en.ts`, misma posición:

```ts
  lighthouse: {
    title: "lighthouse",
    performance: "performance",
    accessibility: "accessibility",
    bestPractices: "best practices",
    seo: "seo",
  },
```

- [ ] **Step 2: Escribir el test que falla**

`src/components/layout/LighthouseScores.test.tsx`:

```tsx
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import LighthouseScores from "./LighthouseScores"

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const sample = {
  url: "https://example.com/",
  generatedAt: "2026-12-17T12:00:00.000Z",
  reportUrl: "https://example.com/report.html",
  scores: { performance: 0.99, accessibility: 1, bestPractices: 0.78, seo: 1 },
}

function mockFetch(response: { ok: boolean; json: () => Promise<unknown> }) {
  const fetchMock = vi.fn(async () => response)
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

describe("<LighthouseScores />", () => {
  it("renders the 4 rings with rounded scores and labels", async () => {
    mockFetch({ ok: true, json: async () => sample })
    const { container } = render(<LighthouseScores />)
    await screen.findByText("99")
    expect(screen.getAllByText("100")).toHaveLength(2)
    expect(screen.getByText("78")).toBeTruthy()
    expect(screen.getByText("rendimiento")).toBeTruthy()
    expect(screen.getByText("buenas prácticas")).toBeTruthy()
    expect(container.querySelectorAll(".lh-ring--good")).toHaveLength(3)
    expect(container.querySelectorAll(".lh-ring--warn")).toHaveLength(1)
  })

  it("requests the JSON next to the app base", async () => {
    const fetchMock = mockFetch({ ok: true, json: async () => sample })
    render(<LighthouseScores />)
    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    expect(fetchMock.mock.calls[0][0]).toContain("lighthouse-scores.json")
  })

  it("links the rings to the report when reportUrl exists", async () => {
    mockFetch({ ok: true, json: async () => sample })
    render(<LighthouseScores />)
    const links = await screen.findAllByRole("link")
    expect(links).toHaveLength(4)
    expect(links[0].getAttribute("href")).toBe(sample.reportUrl)
  })

  it("renders rings without links when reportUrl is null", async () => {
    mockFetch({ ok: true, json: async () => ({ ...sample, reportUrl: null }) })
    render(<LighthouseScores />)
    await screen.findByText("99")
    expect(screen.queryAllByRole("link")).toHaveLength(0)
  })

  it("renders nothing when the fetch fails", async () => {
    const fetchMock = mockFetch({ ok: false, json: async () => ({}) })
    const { container } = render(<LighthouseScores />)
    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    expect(container.firstChild).toBeNull()
  })

  it("renders nothing when the JSON is corrupt", async () => {
    const fetchMock = mockFetch({ ok: true, json: async () => { throw new Error("bad json") } })
    const { container } = render(<LighthouseScores />)
    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    expect(container.firstChild).toBeNull()
  })
})
```

- [ ] **Step 3: Ejecutar y verificar que falla**

Run: `pnpm test src/components/layout/LighthouseScores.test.tsx`
Expected: FAIL — no puede resolver `./LighthouseScores`.

- [ ] **Step 4: Implementar `src/components/layout/LighthouseScores.tsx`**

Estructura (técnica fijada: SVG con `pathLength={100}` para normalizar el arco; sin librerías):

```tsx
import { useEffect, useState } from "react"
import { useLanguage } from "../../i18n/LanguageContext"
import { scoreBand, type LighthouseScoreKey, type LighthouseScoresData } from "../../utils/lighthouse"

export default function LighthouseScores() {
  const { t } = useLanguage()
  const [data, setData] = useState<LighthouseScoresData | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch(`${import.meta.env.BASE_URL}lighthouse-scores.json`)
        if (!res.ok) return
        const json = (await res.json()) as LighthouseScoresData
        if (!cancelled) setData(json)
      } catch {
        // sin puntuaciones: el footer queda intacto
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  if (!data) return null

  const categories: { key: LighthouseScoreKey; label: string }[] = [
    { key: "performance", label: t.lighthouse.performance },
    { key: "accessibility", label: t.lighthouse.accessibility },
    { key: "bestPractices", label: t.lighthouse.bestPractices },
    { key: "seo", label: t.lighthouse.seo },
  ]

  return (
    <section className="lighthouse" aria-label={t.lighthouse.title}>
      <p className="lighthouse-title">{t.lighthouse.title}</p>
      <ul className="lighthouse-rings">
        {categories.map(({ key, label }) => {
          const score = data.scores[key]
          const value = Math.round(score * 100)
          const band = scoreBand(score)
          const ring = (
            <>
              <svg className="lh-ring-svg" viewBox="0 0 40 40" aria-hidden="true">
                <circle className="lh-ring-track" cx="20" cy="20" r="16" pathLength={100} />
                <circle
                  className="lh-ring-arc"
                  cx="20"
                  cy="20"
                  r="16"
                  pathLength={100}
                  strokeDasharray={`${value} 100`}
                />
              </svg>
              <span className="lh-ring-number">{value}</span>
            </>
          )
          const ariaLabel = `${label}: ${value}/100`
          return (
            <li key={key} className={`lighthouse-item lh-ring--${band}`}>
              {data.reportUrl ? (
                <a
                  className="lh-ring"
                  href={data.reportUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`${ariaLabel} — informe completo`}
                >
                  {ring}
                </a>
              ) : (
                <span className="lh-ring" role="img" aria-label={ariaLabel}>
                  {ring}
                </span>
              )}
              <span className="lh-ring-label">{label}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
```

- [ ] **Step 5: Ejecutar y verificar que pasa**

Run: `pnpm test`
Expected: PASS (10 tests).

- [ ] **Step 6: Montar en `Footer.tsx`**

Importar `LighthouseScores` desde `./LighthouseScores` y renderizarlo dentro de `.footer-box`, justo después del `<p>` del copyright:

```tsx
        <p>
          © {new Date().getFullYear()} {profile.name} · {t.footer}
        </p>
        <LighthouseScores />
```

- [ ] **Step 7: Añadir estilos en `src/styles/sections.css`**

Insertar tras el bloque `.footer-links .brand-icon { ... }` y antes de `/* móvil */`:

```css
/* lighthouse scores */
.lighthouse {
  margin-top: 1rem;
  padding-top: 0.9rem;
  border-top: 2px dashed rgb(255 255 255 / 35%);
  animation: lh-rise 0.4s steps(3) both;
}

@keyframes lh-rise {
  from {
    opacity: 0;
    transform: translateY(5px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

/* mayor especificidad que `.footer-box p`, que fija margin: 0 */
.lighthouse .lighthouse-title {
  margin: 0 0 0.7rem;
  font-family: var(--font-pixel);
  font-size: 0.75rem;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--lilac);
}

.lighthouse-rings {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 1.1rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.lighthouse-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35rem;
}

.lh-ring {
  position: relative;
  display: grid;
  place-items: center;
  color: inherit;
}

.lh-ring-svg {
  width: 3.4rem;
  height: 3.4rem;
  transform: rotate(-90deg);
}

.lh-ring-track {
  fill: none;
  stroke: rgb(255 255 255 / 20%);
  stroke-width: 4;
}

.lh-ring-arc {
  fill: none;
  stroke-width: 4;
  stroke-linecap: round;
}

.lh-ring--good .lh-ring-arc {
  stroke: var(--juice);
}

.lh-ring--warn .lh-ring-arc {
  stroke: var(--gold);
}

.lh-ring--bad .lh-ring-arc {
  stroke: var(--hp);
}

.lh-ring-number {
  position: absolute;
  font-family: var(--font-pixel);
  font-size: 0.95rem;
}

.lh-ring-label {
  font-family: var(--font-pixel);
  font-size: 0.65rem;
  color: rgb(255 255 255 / 75%);
}

a.lh-ring:hover .lh-ring-number,
a.lh-ring:focus-visible .lh-ring-number {
  color: #fff;
}

@media (max-width: 520px) {
  .lh-ring-svg {
    width: 2.8rem;
    height: 2.8rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .lighthouse {
    animation: none;
  }
}
```

- [ ] **Step 8: Verificar build y tests**

Run: `pnpm test && pnpm build`
Expected: ambos OK.

- [ ] **Step 9: Commitear**

```bash
pnpm format
git add src/i18n/es.ts src/i18n/en.ts src/components/layout/LighthouseScores.tsx src/components/layout/LighthouseScores.test.tsx src/components/layout/Footer.tsx src/styles/sections.css
git commit -m "feat: show lighthouse scores in footer"
```

---

### Task 4: Workflow de GitHub Actions

**Files:**
- Create: `.github/workflows/lighthouse.yml`

**Interfaces:**
- Consumes: la estructura REAL de `treosh/lighthouse-ci-action@v13` (verificada en su código fuente):
  - El output `manifest` NO está declarado en `action.yml` → no usar `outputs.manifest` (vendría vacío).
  - El output `resultsPath` SÍ está declarado y apunta a `.lighthouseci/`, donde el action (vía `lhci upload --target=filesystem`) escribe `manifest.json` (array de `{ url, isRepresentativeRun, summary: { performance, accessibility, "best-practices", seo, pwa } }` — ojo: kebab-case) y `links.json` (mapa `url → informe`, presente con `temporaryPublicStorage: true`).
- Produces: `public/lighthouse-scores.json` actualizado tras cada deploy exitoso (mismo schema que la siembra de Task 2).

- [ ] **Step 1: Crear `.github/workflows/lighthouse.yml`**

Contenido exacto (indentación 4 espacios como los workflows existentes):

```yaml
name: Lighthouse Scores

on:
    workflow_run:
        workflows: ["Deploy to GitHub Pages"]
        types: [completed]

permissions:
    contents: write

concurrency:
    group: lighthouse-scores
    cancel-in-progress: false

jobs:
    audit:
        if: ${{ github.event.workflow_run.conclusion == 'success' }}
        runs-on: ubuntu-latest
        steps:
            - uses: actions/checkout@v4
              with:
                  ref: main

            - name: Run Lighthouse
              id: lighthouse
              uses: treosh/lighthouse-ci-action@v13
              with:
                  urls: |
                      https://tapulira-afk.github.io/Porfolio/
                  runs: 1
                  temporaryPublicStorage: true

            - name: Extract scores into public/lighthouse-scores.json
              env:
                  RESULTS_PATH: ${{ steps.lighthouse.outputs.resultsPath }}
              run: |
                  node --input-type=module <<'EOF'
                  import { readFileSync, writeFileSync, existsSync } from 'node:fs'
                  import { join } from 'node:path'
                  const resultsPath = process.env.RESULTS_PATH
                  const manifest = JSON.parse(readFileSync(join(resultsPath, 'manifest.json'), 'utf8'))
                  const links = existsSync(join(resultsPath, 'links.json'))
                    ? JSON.parse(readFileSync(join(resultsPath, 'links.json'), 'utf8'))
                    : {}
                  const entry = manifest.find((m) => m.isRepresentativeRun) ?? manifest[0]
                  const s = entry.summary
                  const out = {
                    url: entry.url,
                    generatedAt: new Date().toISOString(),
                    reportUrl: links[entry.url] ?? null,
                    scores: {
                      performance: s.performance,
                      accessibility: s.accessibility,
                      bestPractices: s['best-practices'],
                      seo: s.seo,
                    },
                  }
                  writeFileSync('public/lighthouse-scores.json', JSON.stringify(out, null, 2) + '\n')
                  console.log('scores written:', JSON.stringify(out.scores))
                  EOF

            - name: Commit scores
              run: |
                  git config user.name "github-actions[bot]"
                  git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
                  git add public/lighthouse-scores.json
                  if git diff --staged --quiet; then
                    echo "No score changes; nothing to commit"
                  else
                    git commit -m "chore: update lighthouse scores [skip ci]"
                    git push
                  fi
```

Notas de diseño fijadas (no improvisar alternativas):
- `workflow_run` + `conclusion == 'success'`: audita la versión YA publicada.
- `checkout` con `ref: main`: `workflow_run` puede hacer checkout de un SHA viejo si no se fija.
- `runs: 1`: scores estáticos (la propia action lo recomienda para puntuaciones).
- `[skip ci]` en el commit: GitHub Actions honra `[skip ci]` en pushes → `deploy.yml` no se re-dispara → sin bucle. El guard `git diff --staged --quiet` evita commits vacíos cuando los scores no cambian.
- El JSON commiteado se publica con el SIGUIENTE deploy (desfase de un ciclo aceptado en el spec).

- [ ] **Step 2: Validar sintaxis YAML**

Run: `pnpm dlx js-yaml .github/workflows/lighthouse.yml > /dev/null && echo ok`
Expected: `ok` (si `js-yaml` no resuelve, usar cualquier parser YAML disponible; GitHub valida al primer push).

- [ ] **Step 3: Commitear**

```bash
git add .github/workflows/lighthouse.yml
git commit -m "ci: add lighthouse scores workflow"
```

---

### Task 5: Verificación end-to-end

**Files:** ninguno nuevo (salvo correcciones que surjan).

**Interfaces:**
- Consumes: todo lo anterior.

- [ ] **Step 1: Suite + build + formato**

Run: `pnpm test && pnpm build && pnpm format && git status --porcelain`
Expected: tests OK, build OK, `git status` limpio (oxfmt no dejó cambios sin commitear).

- [ ] **Step 2: Verificación visual local**

Run: `pnpm preview` (servir en otro puerto si el de Figma ocupa el suyo) y abrir el sitio.
Checklist:
- El footer muestra el título `lighthouse` y 4 anillos: 99 (teal `--juice`), 100 (teal), 78 (dorado `--gold`), 100 (teal).
- Sin `reportUrl` los anillos NO son enlaces (siembra).
- Con la consola abierta: cero errores de fetch (el JSON se sirve desde la base de Vite).
- Reducir a ~400px de ancho: los anillos hacen wrap sin romper el `.footer-box`.

- [ ] **Step 3: Push y observación del CI**

Run: `git push` (dispara `deploy.yml`; al terminar, el workflow "Lighthouse Scores" debe arrancar solo).
Verificar en GitHub Actions:
- El run de Lighthouse termina en verde y commitea `chore: update lighthouse scores [skip ci]`.
- NO se dispara un segundo deploy (sin bucle).
- El JSON commiteado tiene `reportUrl` no nulo y `generatedAt` fresco.

- [ ] **Step 4: Comprobar la publicación (con el siguiente deploy)**

Tras cualquier push posterior, verificar que `https://tapulira-afk.github.io/Porfolio/lighthouse-scores.json` sirve el JSON actualizado y que el footer en vivo muestra los anillos con enlace al informe.

- [ ] **Step 5: Commitear correcciones (si las hubo)**

```bash
git add -A
git commit -m "fix: lighthouse footer adjustments"
```