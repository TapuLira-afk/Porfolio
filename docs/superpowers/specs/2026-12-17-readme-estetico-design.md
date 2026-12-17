# Diseño: README más estético con tema retro-pixel

**Fecha**: 2026-12-17
**Proyecto**: portfolio-lira (React 19 + Vite 8 + Tailwind 4, GitHub Pages)
**Sitio**: https://tapulira-afk.github.io/Porfolio/

## Intención y por qué

El README actual es completo en contenido pero visualmente plano (encabezados sin
estilo, badges apilados sin agrupar, sin cierre con enlaces). El sitio del portafolio
tiene una identidad retro-pixel / RPG (fondo `#0a0a0a`, púrpura `#5a2bff`, fuente
Pixelify Sans, diálogos y stats estilo videojuego). Objetivo: que el README sea
coherente con esa identidad y resulte más atractivo para quien lo visite (empleadores,
colaboradores), sin perder ni alterar la información técnica.

## Objetivos

- Encabezado centrado con el título y filas de badges agrupadas (CI/CD en una línea,
  stack en otra).
- Botón/enlace destacado a la demo en vivo.
- Encabezados de sección con emojis temáticos y separadores visuales.
- Intro del proyecto destacada (blockquote estilo diálogo).
- Tablas limpias (scripts) y bloque de estructura con formato cuidado.
- Pie de página con tarjeta de enlaces: sitio en vivo, GitHub, autoría.
- Contenido técnico intacto: scripts, estructura del proyecto, calidad, despliegue.

## No-objetivos

- Sin capturas de pantalla ni banners de imagen (no existen en el repo; se usa solo
  Markdown + badges de shields.io/CI existentes).
- Sin HTML/CSS personalizado (solo GitHub-Flavored Markdown estándar).
- Sin versión en inglés del README (se mantiene en español, como ahora).
- Sin cambiar los workflows ni los badges de CI existentes (mismas URLs).

## Restricciones

- GitHub-render: nada de `<style>`, ni atributos que GitHub elimine; los badges
  existentes deben seguir funcionando.
- Los enlaces vigentes (sitio en vivo, SonarCloud, workflows) se conservan.
- Tono y contenido en español; nombres técnicos se mantienen.

## Enfoques considerados

1. **Tema retro-pixel (elegido)** — coherente con la identidad del sitio: emojis
   temáticos en encabezados, intro en blockquote estilo diálogo RPG, badge de demo
   destacado, footer de enlaces. Más personalidade, a riesgo de recargarse si se
   abusa de decorados.
2. **Limpio y profesional** — sobrio y muy legible, pero menos coherente con la
   marca visual del proyecto. Descartado por elección de la usuaria.

## Decisiones de implementación (tomadas por el agente)

- **Emojis por sección**: ✨ Características, 🧰 Tecnologías, 🚀 Primeros pasos,
  ⚔️ Scripts (subsección), 🗂️ Estructura del proyecto, 🛡️ Calidad, ☁️ Despliegue,
  👾 Autora.
- **Intro destacada**: el párrafo descriptivo va en blockquote (`>`) para evocar el
  diálogo RPG del sitio, con el enlace a la demo en vivo como badge destacada justo
  debajo o dentro.
- **Badges**: se mantienen los actuales (CI + stack); se agrupan en dos filas con
  salto de línea explícito (dos espacios finales o `<br>` solo si es necesario para
  el render — preferir dos líneas separadas por línea en blanco cuando GitHub lo
  permita, si no, `<br>` es aceptable por ser HTML inline básico permitido).
- **Separadores**: `---` entre secciones principales grandes (tras badges, tras
  características, antes del footer).
- **Footer**: línea final con enlaces (🌐 Demo · 🐙 GitHub · 👤 Autora) y el badge de
  autoría existente enlazado.

## Queda para quien implemente

- Redacción exacta y ajuste fino de espaciado/emojis para que el render en GitHub
  quede equilibrado.
- Verificación del render (previsualización del Markdown) antes de dar por bueno.
