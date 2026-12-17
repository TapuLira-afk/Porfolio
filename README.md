<div align="center">

# Portafolio Personal

[![Deploy to GitHub Pages](https://github.com/TapuLira-afk/Porfolio/actions/workflows/deploy.yml/badge.svg)](https://github.com/TapuLira-afk/Porfolio/actions/workflows/deploy.yml)
[![Lighthouse](https://github.com/TapuLira-afk/Porfolio/actions/workflows/lighthouse.yml/badge.svg)](https://github.com/TapuLira-afk/Porfolio/actions/workflows/lighthouse.yml)
<a href="https://sonarcloud.io/project/overview?id=TapuLira-afk_Porfolio"><img src="https://sonarcloud.io/api/project_badges/quality_gate?project=TapuLira-afk_Porfolio" alt="Quality Gate" height="20"></a>
[![Reliability](https://sonarcloud.io/api/project_badges/measure?project=TapuLira-afk_Porfolio&metric=reliability_rating)](https://sonarcloud.io/project/overview?id=TapuLira-afk_Porfolio)
[![Security](https://sonarcloud.io/api/project_badges/measure?project=TapuLira-afk_Porfolio&metric=security_rating)](https://sonarcloud.io/project/overview?id=TapuLira-afk_Porfolio)
<br>
![React](https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-9135FF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-00FF74?style=for-the-badge&logo=vitest&logoColor=black)
![pnpm](https://img.shields.io/badge/pnpm-F69220?style=for-the-badge&logo=pnpm&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)
<br>
[![Ver demo en vivo](https://img.shields.io/badge/VER_DEMO_EN_VIVO-5a2bff?style=for-the-badge)](https://tapulira-afk.github.io/Porfolio/)

</div>

> 🎮 **Modo retro activado.** Aplicación de portafolio personal construida con React 19, Vite y Tailwind CSS v4: proyectos, habilidades y experiencia profesional en un formato retro-pixel responsive, con las puntuaciones de Lighthouse del pie de página actualizadas automáticamente en cada despliegue.

---

## ✨ Características

- React 19 + TypeScript con navegación por hash para las vistas de proyecto
- Estilos con Tailwind CSS v4 y tokens de diseño propios (paleta pixel-art)
- Internacionalización (i18n) español / inglés
- Carga progresiva con loader animado
- Puntuaciones de Lighthouse (rendimiento, accesibilidad, buenas prácticas, SEO) en el footer, actualizadas por CI tras cada despliegue
- Catálogo de proyectos sincronizado automáticamente desde una API Java externa
- Diseño responsive

---

## 🧰 Tecnologías

- **React 19** — interfaz de usuario
- **Vite 8** — build y dev server
- **Tailwind CSS v4** — estilos utilitarios (`@tailwindcss/vite`)
- **TypeScript 5.7** — tipado estático
- **Vitest + Testing Library** — pruebas unitarias
- **oxfmt** — formateo de código
- **GitHub Actions** — CI/CD (despliegue, auditoría Lighthouse, SonarCloud)

## 🚀 Primeros pasos

Requiere [mise](https://mise.jdx.dev) (fija Node 22 y pnpm 10) o equivalentes instalados a mano.

```bash
pnpm install
pnpm dev        # servidor de desarrollo
```

### ⚔️ Scripts

| Script | Descripción |
|---|---|
| `pnpm dev` | Inicia el servidor de desarrollo |
| `pnpm build` | Construye la aplicación para producción |
| `pnpm preview` | Previsualiza el build de producción |
| `pnpm test` | Ejecuta la suite de pruebas (Vitest) |
| `pnpm format` | Formatea el código con oxfmt |

## 🗂️ Estructura del proyecto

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

## 🛡️ Calidad

- **Pruebas:** Vitest + Testing Library (`pnpm test`)
- **Análisis estático:** SonarCloud con quality gate sobre código nuevo (fiabilidad y seguridad ≥ A)
- **Auditoría:** Lighthouse ejecutado en el sitio desplegado tras cada despliegue; las puntuaciones se publican en `public/lighthouse-scores.json` y se muestran en el footer

## ☁️ Despliegue

El sitio se publica en **GitHub Pages** mediante el workflow `deploy.yml` en cada push a `main`. Tras un despliegue exitoso, el workflow `lighthouse.yml` audita la URL publicada y commitea las puntuaciones resultantes (con `[skip ci]` para evitar bucles). El proyecto también puede ejecutarse dentro de Figma Make: `vite.config.ts` ajusta la base y los plugins según el entorno.

El workflow `update-projects.yml` (disparación manual) reconstruye la API del repositorio `TapuLira-afk/info-github`, consulta los proyectos del usuario y actualiza `public/data/projects.json`.

---

## 👾 Autora

Desarrollado por [Lira Acedo Gijon](https://github.com/TapuLira-afk)

🌐 [Demo en vivo](https://tapulira-afk.github.io/Porfolio/) · 🐙 [Repositorio](https://github.com/TapuLira-afk/Porfolio)
