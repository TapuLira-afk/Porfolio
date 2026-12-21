# Porfolio

Portafolio personal de **Carlos Tapia Lira** — desarrollador web Full Stack.
Sitio estático en producción: [tapulira-afk.github.io/Porfolio](https://tapulira-afk.github.io/Porfolio/)

## Tech stack

- ⚛️ React 19 + TypeScript
- ⚡ Vite 7 (build y dev server)
- 🎨 Tailwind CSS 4
- 🌐 i18n propio (ES/EN con `LanguageContext`)
- 🧪 Vitest (unit) + Playwright (e2e)
- 🔎 ESLint 9 con typescript-eslint

## Requisitos

- Node.js `>= 22.12.0`
- npm

## Uso local

```bash
git clone https://github.com/tapulira-afk/Porfolio.git
cd Porfolio
npm install
npm run dev   # abre http://localhost:5173
```

## Scripts

| Comando             | Descripción                                |
| ------------------- | ------------------------------------------ |
| `npm run dev`       | Servidor de desarrollo con HMR             |
| `npm run build`     | Build de producción en `dist/`             |
| `npm run preview`   | Sirve el build de producción localmente    |
| `npm run lint`      | ESLint sobre todo el proyecto              |
| `npm test`          | Tests unitarios (Vitest, una corrida)      |
| `npm run test:watch`| Tests unitarios en modo watch              |
| `npm run test:e2e`  | Tests e2e (Playwright; requiere build previo) |

Para los tests e2e necesitas las navegadores instaladas una vez:

```bash
npx playwright install chromium
```

## Estructura del proyecto

```
Porfolio/
├── index.html               # Entry point HTML
├── public/                  # Assets estáticos (favicon, robots, sitemap)
├── src/
│   ├── main.tsx             # Bootstrap de React
│   ├── App.tsx              # Router por hash + layout
│   ├── components/
│   │   ├── layout/          # Navbar, Footer, LighthouseScores
│   │   ├── sections/        # Hero, About, Projects, Tech, Contact, Bulb
│   │   └── ui/              # Componentes reutilizables (DialogBox, PixelIcon…)
│   ├── data/                # Datos de perfil, tecnologías y bulbos
│   ├── hooks/               # useProjects, useTypewriter, useActiveSection…
│   ├── i18n/                # Traducciones ES/EN
│   ├── pages/               # Página de detalle de proyecto
│   ├── styles/              # Tokens y estilos base
│   ├── types/               # Tipos de TypeScript
│   └── utils/               # Utilidades (normalize, lighthouse)
├── tests/                   # Tests e2e (Playwright)
├── .github/workflows/       # CI (lint + build) y deploy a GitHub Pages
└── docs/superpowers/        # Planes y specs de diseño
```

## Despliegue

El sitio se publica con GitHub Pages mediante el workflow
`.github/workflows/deploy.yml`:

1. El workflow corre en cada push a `main`.
2. Instala dependencias, corre los tests, hace el build (`npm run build`)
   y publica el contenido de `dist/` en Pages.

El build usa `VITE_BASE=/Porfolio/` porque el sitio vive en un subdirectorio
de GitHub Pages. Para desplegar en otro dominio, ajusta `base` en
`vite.config.ts` y la variable `VITE_BASE` del workflow.

### Configuración requerida

En **Settings → Pages** del repositorio, el *Source* debe estar en
**GitHub Actions** (no en "Deploy from a branch") para que funcione el workflow.

## Licencia

Copyright © 2025 Carlos Tapia Lira. Todos los derechos reservados.
No se permite la copia, distribución o uso sin autorización.
