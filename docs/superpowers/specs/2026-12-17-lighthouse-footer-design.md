# Diseño: puntuaciones de Lighthouse automáticas en el footer

**Fecha**: 2026-12-17
**Proyecto**: portfolio-lira (React 19 + Vite 8 + Tailwind 4, GitHub Pages)
**Sitio**: https://tapulira-afk.github.io/Porfolio/

## Intención y por qué

Mostrar en el footer las 4 puntuaciones de Lighthouse (Performance, Accessibility,
Best Practices, SEO) como anillos de color estilo Lighthouse, actualizadas
automáticamente después de cada deploy. Sirve como prueba viva de la calidad del
sitio ante empleadores, clientes y colaboradores.

## Objetivos

- El footer muestra los 4 scores en anillos coloreados (verde ≥ 90, naranja 50–89,
  rojo < 50), con la puntuación 0–100 dentro.
- Actualización automática: un workflow de GitHub Actions audita la URL publicada
  tras cada deploy exitoso y commitea el resultado.
- Degradación elegante: si el JSON no existe o el fetch falla (p. ej. preview de
  Figma, primer arranque), no se muestra nada y el footer queda intacto.
- Los anillos enlazan al informe completo de Lighthouse cuando existe.

## No-objetivos

- No métricas de campo (CrUX) ni datos de usuarios reales.
- No histórico de puntuaciones (solo la última).
- No auditar otras URLs o rutas del sitio.

## Restricciones

- El deploy usa `actions/deploy-pages` (no existe rama `gh-pages`), así que el JSON
  debe vivir en `public/` y publicarse con el sitio.
- Lighthouse necesita la URL pública ya desplegada: el score commiteado refleja el
  deploy _anterior_ al commit del JSON (desfase inherente de un ciclo, aceptado).
- Evitar bucles de CI: el commit del JSON lleva `[skip ci]` y el workflow tiene
  `concurrency` propia.
- Debe funcionar también en el preview de Figma (fetch tolerante a fallos, `base`
  configurable vía `import.meta.env.BASE_URL`).

## Enfoques considerados

1. **CI + JSON en `public/` + fetch en el footer (elegido)** — workflow disparado
   con `workflow_run` tras `Deploy to GitHub Pages`; `treosh/lighthouse-ci-action@v13`
   con `runs: 1` y `temporaryPublicStorage: true`; se extrae el `summary` del output
   `manifest` y se commitea `public/lighthouse-scores.json` con `[skip ci]`.
   Automático, sin coste en runtime, sigue el patrón ya usado por
   `update-projects.yml`.
2. **Badges SVG generados en CI** — descartado: imagen estática sin enlace al
   informe, menos accesible y menos flexible visualmente.
3. **API PageSpeed Insights en runtime** — descartado: 5–30 s por visita, rate
   limits/CAPTCHA y puntuaciones que fluctúan entre visitas.
4. **Plugin de Vite con Lighthouse en el build** — descartado: +30–60 s de build y
   no equivale a auditar el sitio en vivo.

## Decisiones de implementación (tomadas por el agente)

- **Archivo de datos**: `public/lighthouse-scores.json` con forma:
  `{ "url": "...", "generatedAt": "ISO-8601", "reportUrl": "...", "scores": { "performance": 0.99, "accessibility": 1, "bestPractices": 0.78, "seo": 1 } }`
- **Workflow**: `.github/workflows/lighthouse.yml`, trigger `workflow_run` sobre
  "Deploy to GitHub Pages" (`conclusion == success`), `permissions: contents: write`,
  `concurrency: lighthouse-scores`. Extrae los scores con un script Node inline que
  lee los outputs `manifest` y `links` de la action.
- **Componente**: `src/components/layout/LighthouseScores.tsx`, montado dentro de
  `Footer.tsx`. Fetch a `${import.meta.env.BASE_URL}lighthouse-scores.json`;
  renderiza `null` ante cualquier error.
- **i18n**: etiquetas de categoría en español e inglés siguiendo el patrón existente
  de `src/i18n/` (contexto `useLanguage`).
- **Estilos**: en `src/styles/sections.css`, junto a las reglas actuales del footer.
- **Estética (pedido de la usuaria)**: los anillos deben seguir la estética artística
  de la página (portafolio "preciosa en plan artística", estilo Jesse Zhou): usar la
  paleta y tipografías existentes (Gaegu / Pixelify Sans), animaciones suaves y
  transiciones coherentes con el resto del sitio, sin introducir colores fuera del
  lenguaje visual del proyecto. Los colores semánticos Lighthouse (verde/naranja/rojo) se
  integran con la paleta actual en lugar de imponerse en crudo.
- **Siembra inicial**: commitear un `public/lighthouse-scores.json` inicial (con la
  última auditoría conocida: perf 0.99, a11y 1.0, bp 0.78, seo 1.0) para que el
  footer funcione desde el primer momento, sin esperar al primer workflow.

## Queda para quien implemente

- Script exacto de extracción del `manifest` dentro del workflow.
- Detalles de accesibilidad (aria-labels) y estados hover/focus de los anillos.
- Verificación local con `vite preview` y prueba del workflow en el primer push.
