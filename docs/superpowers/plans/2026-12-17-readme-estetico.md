# README retro-pixel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reestilizar `README.md` con la identidad retro-pixel/RPG del sitio (tema oscuro, púrpura, diálogos) sin alterar el contenido técnico.

**Architecture:** Un único cambio de archivo: reescritura de `README.md` en GitHub-Flavored Markdown con HTML inline mínimo (`<div align="center">`, `<br>`), conservando badges, enlaces y toda la información técnica existente.

**Tech Stack:** GitHub-Flavored Markdown, badges de shields.io / GitHub Actions / SonarCloud (URLs existentes).

**Spec:** `docs/superpowers/specs/2026-12-17-readme-estetico-design.md`

## Global Constraints

- Solo Markdown estándar de GitHub + HTML inline básico permitido (`<div align="center">`, `<br>`); nada de `<style>` ni atributos que GitHub elimine.
- Conservar todas las URLs de badges CI existentes (deploy, Lighthouse, SonarCloud ×3).
- Conservar todos los enlaces vigentes: `https://tapulira-afk.github.io/Porfolio/`, SonarCloud, workflows.
- Contenido técnico intacto: 7 características, 8 tecnologías, nota de mise, 5 scripts, estructura del proyecto, calidad (3 puntos), despliegue (2 párrafos), autora.
- README se mantiene en español.

## Review Focus

- Badges con URL mal formada → shields.io muestra "invalid badge": verificar cada URL con `curl -I` (esperar 200).
- Contenido perdido al reestilizar (features/scripts/estructura): comparar contra `git show HEAD:README.md` y confirmar que cada ítem original sigue presente.
- Enlaces externos rotos (sitio en vivo, SonarCloud, workflows): `curl -I` sobre cada URL enlazada.
- Markdown que no renderiza como se espera en GitHub (cercos de código sin cerrar, tablas con columnas desiguales, `<div>`/`<br>` mal posicionados): revisión estructural del archivo final.
- Badges apilados verticalmente por accidento (párrafos en vez de `<br>`): revisar que el bloque de badges del header sea un solo párrafo con `<br>`.

---

### Task 1: Reescribir `README.md` con el tema retro-pixel

**Files:**
- Modify: `README.md` (reescritura completa)

**Interfaces:**
- Consumes: URLs de badges y enlaces tal como están en `README.md` actual (no se inventan nuevas URLs salvo el badge de demo).
- Produces: `README.md` reestilizado; los pasos siguientes solo lo verifican, no hay interfaces entre tareas.

- [ ] **Step 1: Reescribir `README.md`** siguiendo este esqueleto fijo (decisiones ya tomadas; la prosa se mantiene fiel a la actual):

  ````markdown
  <div align="center">

  # Portafolio Personal

  [los 5 badges CI existentes en una sola línea]
  <br>
  [los 7 badges de stack existentes en una sola línea]
  <br>
  [![Ver demo en vivo](https://img.shields.io/badge/VER_DEMO_EN_VIVO-5a2bff?style=for-the-badge)](https://tapulira-afk.github.io/Porfolio/)

  </div>
  ````

  - Intro en blockquote estilo diálogo RPG, conservando la información del párrafo original:
    `> 🎮 **Modo retro activado.**` + texto original reformateado (React 19, Vite, Tailwind v4, retro-pixel responsive, Lighthouse en el footer actualizado en cada despliegue).
  - `---` tras el bloque del header.
  - Secciones con estos encabezados exactos: `## ✨ Características`, `## 🧰 Tecnologías`, `## 🚀 Primeros pasos`, `### ⚔️ Scripts`, `## 🗂️ Estructura del proyecto`, `## 🛡️ Calidad`, `## ☁️ Despliegue`, `## 👾 Autora`.
  - Listas, tabla de scripts y bloque de estructura se conservan tal cual (sin cambiar contenido).
  - `---` tras la sección de Características.
  - Sección 👾 Autora: línea "Desarrollado por [Lira Acedo Gijon](...)" conservada + línea final de enlaces `🌐 [Demo en vivo](https://tapulira-afk.github.io/Porfolio/) · 🐙 [Repositorio](https://github.com/TapuLira-afk/Porfolio)`.

  Nota: el badge de demo usa el color `#5a2bff` (token `--space` del sitio) y formato `for-the-badge`, sin emoji en la URL (riesgo de codificación).

- [ ] **Step 2: Verificar conservación de contenido**

  Run: `git diff README.md` y comparar contra `git show HEAD:README.md`
  Expected: cada ítem del original sigue presente (7 viñetas de características, 8 tecnologías, nota mise, 5 filas de scripts, árbol de estructura, 3 puntos de calidad, ambos párrafos de despliegue, autora). Solo cambian formato/decoración, no información.

- [ ] **Step 3: Verificar URLs**

  Run: `curl -sI -o /dev/null -w "%{http_code} %{url_effective}\n"` sobre: cada badge del README, el sitio en vivo, el repo de GitHub y la página de SonarCloud.
  Expected: 200 (o 301/302 redirección esperada) en todas; ninguna 404/422.

- [ ] **Step 4: Revisión estructural del Markdown**

  Run: inspección del archivo final (o `grep -c '^\`\`\`' README.md` para cercos pares)
  Expected: número par de cercos de código; todas las tablas con mismo número de columnas por fila; `<div align="center">` y su `</div>` balanceados; badges del header en un solo párrafo unidos por `<br>`; sin líneas huérfanas de HTML.

- [ ] **Step 5: Commit**

  ```bash
  git add README.md docs/superpowers/specs/2026-12-17-readme-estetico-design.md docs/superpowers/plans/2026-12-17-readme-estetico.md
  git commit -m "docs: restyle README with retro pixel theme"
  ```
