# Porfolio

Portafolio personal de **Lira Acedo Gijón** — estudiante de Desarrollo de
Aplicaciones Web (DAW2) y desarrolladora Full Stack.
Sitio estático en producción: [tapulira-afk.github.io/Porfolio](https://tapulira-afk.github.io/Porfolio/)

## Tech stack

- ⚛️ React 19 + TypeScript
- ⚡ Vite 8 (build y dev server)
- 🎨 Tailwind CSS 4
- 🌐 i18n propio (ES/EN con `LanguageContext`)
- 🧪 Vitest (tests unitarios co-ubicados en `src/`)
- ✨ oxfmt (formateo de código)

## Requisitos

- Node.js 22 o superior (la toolchain la gestiona [mise](https://mise.jdx.dev) vía `.mise.toml`)
- pnpm (lockfile: `pnpm-lock.yaml`)

## Uso local

```bash
git clone https://github.com/tapulira-afk/Porfolio.git
cd Porfolio
pnpm install
pnpm dev   # abre http://localhost:8443
```

## Scripts

| Comando        | Descripción                                  |
| -------------- | -------------------------------------------- |
| `pnpm dev`     | Servidor de desarrollo con HMR (puerto 8443) |
| `pnpm build`   | Build de producción en `dist/`               |
| `pnpm preview` | Sirve el build de producción localmente      |
| `pnpm test`    | Tests unitarios (Vitest, una corrida)        |
| `pnpm format`  | Formatea el código con oxfmt                 |

## Estructura del proyecto

```
Porfolio/
├── index.html               # Entry point HTML (meta, #root)
├── public/                  # Assets estáticos: favicon, robots.txt,
│                            # data/projects.json y lighthouse-scores.json
├── src/
│   ├── main.tsx             # Bootstrap de React
│   ├── App.tsx              # Router por hash + layout
│   ├── assets/              # foto.webp, avatar de GitHub y fuentes woff2
│   ├── components/
│   │   ├── layout/          # Navbar, Footer, LighthouseScores
│   │   ├── sections/        # Hero, About, Projects, Tech, Contact, Bulb
│   │   └── ui/              # Componentes reutilizables (DialogBox, PixelIcon…)
│   ├── data/                # Datos de perfil, tecnologías y bulbos
│   ├── hooks/               # useProjects, useTypewriter, useActiveSection…
│   ├── i18n/                # Traducciones ES/EN
│   ├── pages/               # Página de detalle de proyecto
│   ├── styles/              # Tokens, fuentes autoalojadas y estilos base
│   ├── types/               # Tipos de TypeScript
│   └── utils/               # Utilidades (lighthouse)
├── .github/workflows/       # deploy, lighthouse y update-projects
└── docs/superpowers/        # Planes y specs de diseño
```

Los tests unitarios viven junto al código (`*.test.ts` / `*.test.tsx`) y se
ejecutan con `vitest.config.ts`.

## Despliegue

El sitio se publica con GitHub Pages mediante el workflow
`.github/workflows/deploy.yml`:

1. El workflow corre en cada push a `main` (y también puede lanzarse a mano).
2. Instala dependencias (`pnpm install --frozen-lockfile`), hace el build
   (`pnpm build`) y publica el contenido de `dist/` en Pages.

El `base` del build lo calcula `vite.config.ts`: `/Porfolio/` por defecto
(derivado de `GITHUB_REPOSITORY`) o `FIGMA_PUBLIC_URL` si está definida
(entorno Figma Make).

Otros workflows:

- `lighthouse.yml`: tras cada deploy correcto ejecuta Lighthouse sobre el
  sitio en producción y actualiza `public/lighthouse-scores.json` (los
  scores que se muestran en el footer).
- `update-projects.yml`: manual (`workflow_dispatch`). Refresca
  `public/data/projects.json` desde la API del repo `info-github` y
  dispara un deploy.

### Configuración requerida

En **Settings → Pages** del repositorio, el _Source_ debe estar en
**GitHub Actions** (no en "Deploy from a branch") para que funcione el workflow.

## Licencia

Copyright © 2026 Lira Acedo Gijón. Todos los derechos reservados.
No se permite la copia, distribución o uso sin autorización.
