# Portafolio Personal

[![Deploy to GitHub Pages](https://github.com/TapuLira-afk/Porfolio/actions/workflows/deploy.yml/badge.svg)](https://github.com/TapuLira-afk/Porfolio/actions/workflows/deploy.yml)
[![Lighthouse Scores](https://github.com/TapuLira-afk/Porfolio/actions/workflows/lighthouse.yml/badge.svg)](https://github.com/TapuLira-afk/Porfolio/actions/workflows/lighthouse.yml)
[![Quality Gate](https://sonarcloud.io/api/project_badges/quality_gate?project=TapuLira-afk_Porfolio)](https://sonarcloud.io/project/overview?id=TapuLira-afk_Porfolio)
[![Reliability](https://sonarcloud.io/api/project_badges/measure?project=TapuLira-afk_Porfolio&metric=reliability_rating)](https://sonarcloud.io/project/overview?id=TapuLira-afk_Porfolio)
[![Security](https://sonarcloud.io/api/project_badges/measure?project=TapuLira-afk_Porfolio&metric=security_rating)](https://sonarcloud.io/project/overview?id=TapuLira-afk_Porfolio)
[![Stars](https://img.shields.io/github/stars/TapuLira-afk/Porfolio.svg)](https://github.com/TapuLira-afk/Porfolio)

Aplicación de portafolio personal construida con React 19, Vite y Tailwind CSS v4. Muestra proyectos, habilidades y experiencia profesional en un formato retro-pixel responsive, con puntuaciones de Lighthouse en el pie de página actualizadas automáticamente en cada despliegue.

**Sitio en vivo:** <https://tapulira-afk.github.io/Porfolio/>

## Características

- React 19 + TypeScript con navegación por hash para las vistas de proyecto
- Estilos con Tailwind CSS v4 y tokens de diseño propios (paleta pixel-art)
- Internacionalización (i18n) español / inglés
- Carga progresiva con loader animado
- Puntuaciones de Lighthouse (rendimiento, accesibilidad, buenas prácticas, SEO) en el footer, actualizadas por CI tras cada despliegue
- Catálogo de proyectos sincronizado automáticamente desde una API Java externa
- Diseño responsive

## Tecnologías

- **React 19** — interfaz de usuario
- **Vite 8** — build y dev server
- **Tailwind CSS v4** — estilos utilitarios (`@tailwindcss/vite`)
- **TypeScript 5.7** — tipado estático
- **Vitest + Testing Library** — pruebas unitarias
- **oxfmt** — formateo de código
- **GitHub Actions** — CI/CD (despliegue, auditoría Lighthouse, SonarCloud)

## Primeros pasos

Requiere [mise](https://mise.jdx.dev) (fija Node 22 y pnpm 10) o equivalentes instalados a mano.

```bash
pnpm install
pnpm dev        # servidor de desarrollo
```

### Scripts

| Script | Descripción |
|---|---|
| `pnpm dev` | Inicia el servidor de desarrollo |
| `pnpm build` | Construye la aplicación para producción |
| `pnpm preview` | Previsualiza el build de producción |
| `pnpm test` | Ejecuta la suite de pruebas (Vitest) |
| `pnpm format` | Formatea el código con oxfmt |

## Estructura del proyecto

```
├── .github/workflows/   # CI/CD: despliegue, Lighthouse, actualización de datos
├── public/
│   ├── data/            # projects.json (sincronizado por CI)
│   └── lighthouse-scores.json
└── src/
    ├── components/      # layout/, sections/ y ui/
    ├── data/            # datos estáticos (perfil, tecnologías, navegación)
    ├── hooks/           # hooks personalizados
    ├── i18n/            # traducciones y contexto de idioma
    ├── layouts/         # diseños de página
    ├── pages/           # páginas y vista de detalle de proyecto
    ├── styles/          # tokens de diseño y CSS global
    └── utils/           # funciones auxiliares (p. ej. scoreBand)
```

## Calidad

- **Pruebas:** Vitest + Testing Library (`pnpm test`)
- **Análisis estático:** SonarCloud con quality gate sobre código nuevo (fiabilidad y seguridad ≥ A)
- **Auditoría:** Lighthouse ejecutado en el sitio desplegado tras cada despliegue; las puntuaciones se publican en `public/lighthouse-scores.json` y se muestran en el footer

## Despliegue

El sitio se publica en **GitHub Pages** mediante el workflow `deploy.yml` en cada push a `main`. Tras un despliegue exitoso, el workflow `lighthouse.yml` audita la URL publicada y commitea las puntuaciones resultantes (con `[skip ci]` para evitar bucles). El proyecto también puede ejecutarse dentro de Figma Make: `vite.config.ts` ajusta la base y los plugins según el entorno.

El workflow `update-projects.yml` (disparación manual) reconstruye la API del repositorio `TapuLira-afk/info-github`, consulta los proyectos del usuario y actualiza `public/data/projects.json`.

## Autora

Desarrollado por Lira Acedo Gijon
