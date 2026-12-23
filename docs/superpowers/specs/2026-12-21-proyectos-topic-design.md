# Diseño: sección "Proyectos" por topic + "Ejercicios prácticos"

Fecha: 2026-12-21
Estado: aprobado en conversación (2026-12-21)

## Intención

Dividir la sección actual "Proyectos" en dos:

1. **"Proyectos"**: los repos con el topic `proyecto` de GitHub, servidos por el
   endpoint ya existente de la API `info-github`
   (`GET /api/projects/{user}/topic/{topic}`). Son los proyectos "reales".
2. **"Ejercicios prácticos"**: la sección actual, renombrada, con el resto de
   repos (excluyendo los que tienen el topic, para no duplicar tarjetas).

## Objetivos

- Nueva sección que lee `public/data/proyectos.json`, generado por el mismo
  workflow (`update-projects.yml`) que ya genera `projects.json`.
- La sección actual pasa a llamarse "Ejercicios prácticos" (id `#ejercicios`)
  y excluye los repos que aparecen en la lista de proyectos.
- El detalle de proyecto (`#/proyecto/<slug>`) sigue funcionando para ambas
  listas (lee de `projects.json`, que contiene todos los repos).
- Nav con cinco entradas: sobre mí, tecnologías, proyectos, ejercicios, contacto.

## No objetivos

- No se modifica `info-github`: el endpoint por topic ya existe.
- No hay llamadas a la API en runtime desde el navegador (la API no está
  desplegada públicamente; los datos los hornea el CI).
- Puntajes de Lighthouse de repos desplegados: feature aparte, siguiente ronda.

## Restricciones

- `update-projects.yml` se dispara a mano (`workflow_dispatch`); sigue siendo
  el generador canónico de ambos JSON.
- La forma de `projects.json` (tipo `ProjectJson`) no cambia; `proyectos.json`
  usa la misma forma.
- El lockfile debe seguir en versión 9.0 (CI usa pnpm 9).

## Enfoques considerados

1. **Dos JSON generados por el workflow existente (elegido)**: el workflow hace
   una segunda llamada a `/api/projects/TapuLira-afk/topic/proyecto` y guarda
   `public/data/proyectos.json`. `projects.json` conserva todos los repos
   (fuente de verdad para el detalle). El frontend filtra los ejercicios.
   - Alternativa A: filtrar dentro del workflow (escribir `projects.json` =
     todos − topic). Descartada: `ProjectPage` perdería los proyectos con topic
     al buscar por slug, obligando a fusionar listas en el detalle.
   - Alternativa B: añadir `topics` al DTO de la API y filtrar en el frontend.
     Descartada: exige tocar `info-github` y regenerar todo.

## Decisiones

- Topic: `proyecto` (singular). Verificado en vivo: el único repo con topic es
  `Project-2026`; el README de la API usa ese mismo ejemplo.
- Los ejercicios excluyen los repos cuyo `name` aparece en `proyectos.json`
  (el slug se deriva del nombre, así que el nombre es la clave estable).
- `proyectos.json` inicial: se siembra localmente reproduciendo el mapper de la
  API con la API pública de GitHub (sin token): `name`, `description`,
  `lenguajes` (GET `/repos/{owner}/{repo}/languages`), `enlaceDemo`
  (`https://github.com/{owner}/{repo}`), `enlacePage`
  (`https://{owner-en-minusculas}.github.io/{repo}/`), `imgUserUrl` (avatar del
  owner) y `nameUserUrl` (owner en minúsculas).
- i18n: bloque nuevo `exercises` con `title` = "ejercicios prácticos" (ES) /
  "practice exercises" (EN); se añade la clave `ejercicios` a `navItems` en
  ambos idiomas. El bloque `projects` existente conserva su título.
- Orden de secciones: Hero → Tecnologías → Proyectos → Ejercicios prácticos →
  Contacto.
- `useProjects` se parameteriza por archivo de datos con caché por archivo
  (mismo patrón actual: caché a nivel de módulo, retry, derivación de
  slug/level/prettyName). Los consumidores existentes no deben cambiar de API
  pública más allá de lo necesario.

## Qué queda al constructor

- Extender el hook sin romper a los consumidores actuales (sección Proyectos y
  `ProjectPage`).
- Las tarjetas reutilizan `CharacterCard` (misma forma de dato, mismo enlace a
  `#/proyecto/<slug>`); el mapa `projects.desc` de i18n se indexa por
  `prettyName` y se conserva tal cual para ambas secciones.
- Tests: añadir/ajustar los que cubran el hook parameterizado (hoy solo hay
  tests de Footer, LighthouseScores y utils/lighthouse).
