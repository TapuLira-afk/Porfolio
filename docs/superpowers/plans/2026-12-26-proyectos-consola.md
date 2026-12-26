# Plan — Sección Proyectos como carrusel de consola (estilo Switch home)

Fecha: 2026-12-26 · Rama: `2026-12-26-proyectos-carousel` · Repo: Porfolio

## Contexto

La home (`#proyectos`) muestra hoy una rejilla de 13 `CharacterCard`s
(`src/components/sections/Projects.tsx` + `.cards`/`.char-card` en
`src/styles/sections.css`). Lira pidió un menú de consola estilo Nintendo
Switch home (fotos de referencia): fila horizontal de tarjetas, la
seleccionada agrandada, y que las tarjetas "vayan pasando de un lado a
otro" con animaciones.

## Decisiones del usuario (2026-12-26, confirmadas por cuestionario)

1. **Fidelidad**: SOLO carrusel. Sin cromo de consola (nada de barra de
   estado con reloj/batería ni fila de iconos de apps).
2. **Movimiento**: AUTO + MANUAL. Deriva continua en reposo que se pausa
   al interactuar; además flechas ‹ ›, teclado ←/→/Home/End y arrastre.
3. **Portadas**: PROCEDURALES CSS (cero assets, cero imágenes IA):
   monograma pixel del proyecto + paleta derivada de su stack + patrón
   retro + scanlines.
4. **Fila de iconos inferiores**: NINGUNA.

## Restricciones duras

- `CharacterCard`, `.cards`, `.char-card` se QUEDAN tal cual: `Exercises.tsx`
  los sigue usando. Solo `Projects` cambia de rejilla a carrusel.
- No tocar `update-projects.yml`, `src/data/projectsData.test.ts`,
  `parseCaseStudy.ts`.
- i18n ES/EN: claves nuevas en ambos diccionarios con la misma estructura
  (`src/i18n/es.ts`, `en.ts`; `i18n.test.ts` solo comprueba elipsis, pero la
  paridad ES/EN es convención del repo).
- Sin dependencias nuevas. `pnpm`. Formateo: oxfmt.
- `prefers-reduced-motion`: sin deriva automática ni scroll suave; los
  controles manuales siguen funcionando.
- Accesibilidad: teclado completo, foco centra la tarjeta, botones con
  `aria-label`, `role="region"` + `aria-roledescription="carousel"`,
  contraste AA (la sección ya se auditó antes).
- jsdom-safe: `IntersectionObserver`, `requestAnimationFrame` y
  `matchMedia` se protegen con guards (vitest corre en jsdom).
- Datos: `public/data/*` inyectados solo en preview; nunca se commitean.

## Arquitectura

### 1. i18n — `src/i18n/es.ts` + `src/i18n/en.ts`

Bajo `projects`, añadir `carousel: { prev, next, hint }`:

- ES: prev "Anterior", next "Siguiente", hint "← → para navegar · arrastra o pasa el ratón"
- EN: prev "Previous", next "Next", hint "← → to navigate · drag or hover"

### 2. `src/components/project/ProjectCover.tsx` (nuevo)

Portada procedural determinista (mismo slug → misma portada):

- Hash FNV-1a sobre `slug` → índice de patrón (0–4: rayas diagonales,
  retícula, damero, chevrons, ruido cuadrado) + jitter de matiz.
- Color de acento: primer `tecnologias[].hex`; si no, mapa por
  `lenguajes[0]` (HTML #e34c26, CSS #2965f1, JavaScript #f1e05a,
  TypeScript #3178c6, Python #3572A5, Rust #dea584, Solidity #aa6746,
  Go #00ADD8, Java #b07219, C# #178600, PHP #4f5d95, …); si no, paleta
  retro elegida por hash.
- DOM: `<span class="pcover" data-pattern={n} style="--acc:…">` con el
  monograma (iniciales de `prettyName`, máx. 2) y las capas de patrón /
  scanlines hechas en CSS. Sin `<img>`.

### 3. `src/components/project/ProjectCarousel.tsx` (nuevo)

- Props: `{ projects: Project[] }`.
- Scroller NATIVO con `scroll-snap-type: x mandatory` + `scroll-snap-align:
  center` por tarjeta (el arrastre táctil y la rueda horizontal funcionan
  gratis; la rueda vertical NO se secuestra).
- Selección: índice de la tarjeta más cercana al centro del viewport,
  recalculado en `scroll` (throttle por rAF), en `focusin` y en los pasos
  de teclado. La seleccionada recibe `.is-selected` (scale ~1.1 + glow
  neón + z-index); las vecinas ~0.94 para dar profundidad.
- Deriva automática (ping-pong entre extremos, ~18 px/s) mediante rAF;
  activa solo si: en viewport (IntersectionObserver), documento visible,
  sin `prefers-reduced-motion`, y sin interacción reciente (hover, foco,
  puntero abajo o teclado en los últimos ~3 s).
- Controles: botones ‹ › con `aria-label` (i18n) que hacen `scrollTo` al
  snap adyacente; `keydown` en el viewport: ArrowLeft/ArrowRight/Home/End;
  arrastre con Pointer Events en ratón (si el puntero se mueve >6 px se
  suprime el `click` para no abrir el proyecto al arrastrar).
- Panel de detalle bajo la pista (como el título+meta bajo la tarjeta
  seleccionada en la foto 2 de Switch): nombre, LVL con barra, descripción
  (fallback `t.noDesc`), chips de tecnología (`ApiTechIcon`) o etiquetas de
  lenguaje, y enlace "ver" (`t.projects.go`) a `#/proyecto/{slug}`. Se
  actualiza con la selección; al estar fuera de la pista movida, evita
  saltos de layout.
- Entrada: las tarjetas aparecen con stagger (fade+slide) la primera vez
  que la sección entra en viewport; sin animación si reduced-motion.

### 4. `src/components/sections/Projects.tsx` (reescrito)

Se mantienen los estados loading/error tal cual. En success:
`<h2 className="scene-title">{…}</h2>` + `<ProjectCarousel projects={…} />`.
Ya no se importa `CharacterCard` aquí (sigue existiendo para Exercises).

### 5. `src/styles/carousel.css` (nuevo) + import en `src/index.css`

- `.pcar` (relative), `.pcar-viewport` (overflow-x auto, snap, scrollbar
  fina visible pero discreta), `.pcar-track` (flex + gap + padding-inline
  para que la primera/última tarjeta puedan centrarse).
- `.pcar-card`: `<a>` con ancho `clamp(190px, 24vw, 270px)`, borde 3 px,
  radio, transición de transform/box-shadow; `.is-selected` agranda +
  glow; hover leve.
- `.pcover` + `data-pattern` 0–4: capas `repeating-linear-gradient` /
  `radial-gradient` con `--acc`, monograma en Pixelify con sombra neón,
  scanlines superpuestas.
- `.pcar-name` (franja de nombre bajo la portada), `.pcar-detail`
  (panel: nombre+LVL / desc / tech / go), `.pcar-nav` botones redondos
  neón con ‹ ›.
- `@media (prefers-reduced-motion: reduce)`: transiciones y animaciones
  a `none`, scroll suave desactivado.
- Móvil <640 px: tarjetas ~62vw, el snap y el arrastre táctil siguen.

### 6. `src/components/sections/Projects.test.tsx` (actualizado)

- Título `{ proyectos }` sigue igual.
- Con 1 proyecto: un enlace `#/proyecto/...` y los botones prev/next con
  su aria-label.
- Lista vacía: sin tarjetas ni pista (el `#proyectos .char-card` del test
  viejo pasa a comprobar que no hay enlaces ni región de carrusel).
- Click en "siguiente" no lanza errores (en jsdom el scroll es no-op).

## Verificación (comandos reales, salida en la sesión)

1. `pnpm exec vitest run` — todos verdes (recuento puede cambiar de 123).
2. `pnpm exec tsc --noEmit`.
3. `pnpm build`.
4. `pnpm exec oxfmt --check .` (o el script de formato del repo).
5. `impeccable detect --changed` → `[]`.
6. Capturas puppeteer (chromium headless) desktop 1440 + móvil 390, con
   pliegues/deriva: inspeccionar con Vi3ion; comprobar selección agrandada
   y panel de detalle.
7. `prefers-reduced-motion` emulado: sin deriva (scrollLeft estable tras
   2 s) y sin transiciones.
8. Sonda de contraste AA sobre el panel de detalle y nombres.
9. Preview 8443 vivo para revisión de Lira antes de commitear.

## Estado (2026-12-26) — ✅ implementado y verificado

1. ✅ `pnpm exec vitest run` — 18 files / 124 tests passed.
2. ✅ `pnpm exec tsc --noEmit` — OK.
3. ✅ `pnpm build` — OK.
4. ✅ `pnpm exec oxfmt src` — clean (82 files).
5. ✅ `impeccable detect --changed` — sin hallazgos (regex-only; contraste
   medido en página viva, ver 8).
6. ✅ Capturas desktop 1440 + móvil 390 inspeccionadas con Vi3ion:
   seleccionada agrandada (339×336 vs 250×224 vecina), panel de detalle
   navy legible, hint y tags sin cortes; móvil con wrap correcto.
7. ✅ Reduced-motion: delta 0 px tras 3 s; manuales intactos.
8. ✅ Sonda de contraste: 20 mediciones, 0 fallos AA en `#proyectos`.
9. ✅ Preview 8443 vivo para revisión de Lira.

Desviación del plan (aprobada por Lira en sesión): animaciones con la
librería `motion` (`motion@15.0.3`) — el plan decía "sin dependencias
nuevas", pero la petición explícita de Motion prevalece. Motion owns:
stagger entrance, spring de selección, crossfade del detalle (AnimatePresence),
whileTap; la deriva sigue imperativa (scrollLeft continuo + rAF).

## Lecciones (raíces del bug de la deriva — 3 causas encadenadas)

1. `.pcar-track` con `width: auto` llenaba el contenedor → items comían el
   padding → overflow 0. Fix: `width: max-content`.
2. `scroll-snap-type: x proximity` atrae el `scrollLeft` programático al
   punto de snap más cercano cada frame → la deriva rebobinaba. Fix: soltar
   el snap (`scrollSnapType: none`) mientras deriva, restaurar al pausar.
3. `html { scroll-behavior: smooth }` se HEREDA: cada `scrollLeft =` dentro
   del rAF relanzaba una animación suave en v=0 → pista congelada. Fix:
   `scroll-behavior: auto` explícito en `.pcar-viewport`.
4. Bonus (este Chromium): `scrollLeft` se redondea a píxel entero
   (1.3 → 1), así que leer-escribirlo cada frame congela la deriva por
   cuantización (1 + 0.3 → 1…). Fix: acumulador float en ref que nunca se
   cuantiza, resincronizado al reanudar tras interacción.

Regla general: una deriva rAF sobre `scrollLeft` necesita las tres
protecciones a la vez (max-content, snap suelto, behavior auto) + acumulador
float si el entorno cuantiza.

## Cierre

- Commit(s) tras aprobación de Lira, conventional en inglés, autor
  `TapuLira-afk <tapulira21@gmail.com>`; nada de push sin visto bueno.
- `git checkout -- public/data/` antes de commitear; reinyectar con
  `/tmp/opencode/sync-portfolio-preview.py` después.
## Ronda 2 — expositor 3D (three.js) y ajustes de Lira (2026-12-26)

El carrusel Motion se sustituyó por un expositor 3D de cartuchos pixel
(`src/components/project/cartridge3d.ts`, InstancedMesh + vertexColors,
port fiel de `/tmp/opencode/cartridge-expositor.html`). `motion/react`
queda sin usuarios en src/. three 0.188 en chunk dinámico (lazy: main
221 kB, chunk 3D 556 kB fuera del bundle inicial); sin WebGL → lista de
enlaces de respaldo; StrictMode: dispose completo en el cleanup.

Ajustes pedidos por Lira tras ver la integración:
1. Sin caja propia en el escenario: canvas `alpha: true` +
   `setClearAlpha(0)`, fuera `scene.background` y el starfield; los
   cartuchos flotan sobre el fondo del sitio.
2. El cuadro de descripción ocupa el mismo ancho que el escenario
   (`width: 100%`, antes `min(640px, 100%)`).
3. El CTA "ver" al patrón del resto del portfolio (`.char-go` /
   `.project-code`): fila con `pad-btn` ✕ + etiqueta pixel en mayúsculas;
   fuera la caja CTA morada y la flecha de la imagen.
4. Escenario móvil más alto: `clamp(320px, 55svh, 470px)` (el prototipo
   usaba ~55% del viewport; con 42svh el cartucho quedaba apretado).
5. Hint enumerando affordances ("← → o las flechas · arrastra · rueda"),
   es/en.

Verificación: tsc OK, 125/125 tests, build OK, puppeteer 0 errores de
consola, WebGL vivo (swiftshader), interacciones OK (flechas/teclado/End).

## Ronda 3 — botones con lenguaje del portfolio (2026-12-26)

Pedido de Lira: las flechas deben *parecer botones* y animar al pasar y al
pulsar, igual que el botón "ver".

- `.pcar-arrow` adopta el lenguaje `pad-btn`/`project-code` de
  `sections.css`: fondo `--space-deep`, borde 3px `--void`, bisel pixel
  (inset blanco arriba-izq / negro abajo-der), sombra dura `4px 4px`,
  transición `steps(2)`.
- Hover: fondo `--space` + la flecha se adelanta 3px (paso 2).
- Press (`:active`): hundimiento `translate(2px,2px)` y sombra reducida.
- `.pcar-go`: el pad-btn ✕ se hunde al hover/focus (2px) y al press (4px),
  como `char-card:is(:hover,:focus-visible) .pad-btn`.
- `prefers-reduced-motion`: transiciones y desplazamientos desactivados.

Verificación: tsc OK, 125/125 tests, build OK; capturas puppeteer de los
5 estados (flecha reposo/hover/press, ver hover/press) confirman el
cambio visual.

## Ronda 4 — flechas redondas y animación idéntica a los demás botones (2026-12-26)

1. `.pcar-arrow` pasa a `border-radius: 50%` (mismo lenguaje que `pad-btn`).
2. Animación clonada de `.project-code:is(:hover,:focus-visible) .pad-btn` /
   `:active`: hover/focus hunde 2px + sombra 2px; press hunde 4px sin sombra
   exterior; `steps(2)`. Fuera el cambio de fondo y el adelanto del icono
   (los otros botones no los tienen). Reduced-motion conserva `transition:none`.

## Ronda 5 — crossfade del panel y halo sin cortes (2026-12-26)

1. Panel de detalle: crossfade real (el contenido saliente recibe `pcar-out`
   160ms ease-in; el montado nuevo `key=shown` entra con `pcar-in` 340ms
   cubic-bezier(0.22,1,0.36,1), sin rebote). Antes había un "bounce"
   overshoot (0.3s, bezier 1.2) con corte instantáneo del contenido viejo.
   Reduced-motion → cambio directo. Tests: se espera el cruce con `waitFor`.
2. Halo dorado: escalaba 190–220 y el alto visible a su profundidad (~230
   de distancia, fov 35°) es ~145 → se cortaba arriba y abajo. Ahora
   125 + 12*pop (pico 137), entra completo y el degradado llega a alfa 0
   antes de los bordes. Verificado: dev server sirve 125; capturas de
   reposo y pico sin cortes.

## Ronda 6 — imágenes a WebP (2026-12-26)

Pedido de Lira: las imágenes deben ser .webp para ocupar menos.

- Únicos PNG del bundle: 4 sprites (arrow-left/right, cross, dot-gold,
  849 B entre 4). Convertidos a WebP **lossless** (magick): 260 B (~70%
  menos). Lossy quedó más grande en estos íconos de color plano (q92:
  138–212 B), así que lossless gana en tamaño y en fidelidad pixel.
- `foto.webp` ya era WebP. Imports en ProjectCarousel.tsx actualizados;
  PNG borrados. Main bundle 221.61 → 220.98 kB (gzip 70.95 → 70.24).
- Regla para el repo: assets planos/pixel → WebP lossless; fotos → WebP
  lossy (la foto existente ya sigue ese criterio).

## Ronda 7 — pasar Lighthouse (2026-12-26)

Requisito de Lira: el sitio debe pasar la auditoría de Lighthouse.

Medición inicial (móvil, throttled): Performance 72 · Accessibility 100 ·
Best Practices 100 · SEO 100. Causa: TBT 1,590 ms (score 0.12) y TTI 5.0 s —
el chunk three.js (556 kB) se importaba en el montaje (useEffect con import
dinámico disparado en la carga inicial) y bloqueaba el hilo principal.

Fix: en ProjectCarousel.tsx el arranque de la escena queda gated por
IntersectionObserver (rootMargin 200px): el chunk solo se pide cuando el
escenario entra en el viewport. Sin IO disponible (jsdom de los tests) la
escena arranca directo, así que los tests no cambian.

Resultado (build de producción servido con pnpm preview):
- Móvil: Performance 72 → 99 (TBT 40 ms, TTI 1.7 s, LCP 1.1 s, CLS 0.057).
- Escritorio: Performance 100.
- Run completo: Performance 99 · Accessibility 100 · Best Practices 100 · SEO 100.

Verificación funcional en navegador (puppeteer): canvas ausente tras la carga
con la sección fuera de vista; canvas presente al entrar en vista; flechas y
crossfade siguen operativos. tsc OK, 125/125 tests, build OK.

Nota: `valid-source-maps` sale 0 pero sin peso (no afecta a Best Practices).
