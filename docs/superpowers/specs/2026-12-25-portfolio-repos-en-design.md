# Diseño: repositorios en inglés en el portafolio

**Fecha:** 2026-12-25
**Estado:** propuesto (pendiente de aprobación)
**Repo:** `TapuLira-afk/Porfolio` (rama `main`)

## Intención y por qué

El portafolio ya tiene un toggle **ES/EN** (`Navbar.tsx` → `useLanguage()` de
`src/i18n/LanguageContext.tsx`) que hoy solo cambia los textos de la interfaz
(diccionarios `es.ts`/`en.ts`). La API `info-github` ya sabe traducir las
descripciones de los repos con `?lang=en` (DeepL API Free). Queremos que el
mismo toggle cambie también **las descripciones de los proyectos/ejercicios** a
inglés, reutilizando los datos estáticos que ya genera el workflow.

## Objetivos

- Con `lang === "en"`, las tarjetas de proyecto muestran la descripción en inglés.
- Los datos siguen siendo **archivos estáticos** en `public/data/` (el sitio se
  publica en GitHub Pages; no se llama a la API en runtime).
- El sitio **nunca se rompe** si aún no existe la versión `.en` (caída al archivo
  en español).

## No-objetivos

- No traducir nada más que `description` (nombres, tecnologías y enlaces son
  nombres propios/URLs y se quedan igual).
- No tocar la API `info-github` (ya terminado).
- No mostrar contenido bilingüe a la vez (no paralelo ES+EN).

## Restricciones

- `ProjectJson` (`src/types/projects.ts`) **no cambia**: la API devuelve el mismo
  DTO con la `description` traducida, así que el shape es idéntico para `.json` y
  `.en.json`.
- El workflow `update-projects.yml` necesita el secret `TRANSLATION_API_KEY`
  (opcional: sin clave, la API devuelve el original y los `.en` quedarían en
  español, sin error).
- `projectsData.test.ts` ya está en rojo y **se deja como está** (no se arregla).

## Enfoques considerados

- **A (elegido): archivos `.en` separados + selección por idioma en el hook.**
  El workflow baja también las variantes `?lang=en` a `projects.en.json` /
  `proyectos.en.json`; `useProjects` elige el archivo según el idioma activo, con
  caída al base si falta. Encaja exactamente con el diseño `?lang=en` de la API.
  Coste: dos archivos por conjunto (cuatro en total).
- **B: un solo archivo con ambos idiomas.** Descartado: la API devuelve un idioma
  por petición; fusionar es/en añadiría lógica al workflow y al tipo.
- **C: pedir la API en runtime.** Descartado: sitio estático en GitHub Pages;
  justamente por eso existe el workflow que pre-genera los JSON.

## Diseño (la parte del "cómo" decidida)

### 1. Workflow `.github/workflows/update-projects.yml`

- Añadir `TRANSLATION_API_KEY: ${{ secrets.TRANSLATION_API_KEY }}` al `env` del
  paso _Build API and fetch JSON_.
- Tras descargar los dos JSON en español, descargar también las variantes
  inglesas y guardarlas junto a las originales en `public/data/`:
  - `/api/projects/TapuLira-afk?lang=en` → `projects.en.json`
  - `/api/projects/TapuLira-afk/topic/proyecto?lang=en` → `proyectos.en.json`
- `git add` de los **cuatro** archivos (`projects.json`, `projects.en.json`,
  `proyectos.json`, `proyectos.en.json`).
- El endpoint `?lang=en` nunca falla (la API cae al original si no hay clave o
  DeepL falla), así que se puede tratar igual que los fetch base (fail-fast).

### 2. Hook `src/hooks/useProjects.ts`

- Leer el idioma activo con `useLanguage()` dentro del hook.
- Resolver el archivo a pedir:
  - `lang === "es"` → `baseFile` (p. ej. `projects.json`).
  - `lang === "en"` → `baseFile.replace(/\.json$/, ".en.json")`.
- **Fallback:** si pedir el archivo `.en` falla (p. ej. 404 antes de la primera
  ejecución del workflow), pedir el `baseFile`. El estado solo pasa a `error` si
  también falla el respaldo.
- **Caché:** la caché a nivel de módulo se clavea por el archivo resuelto, de modo
  que cambiar de idioma dispara la petición correspondiente y ES/EN se cachean por
  separado. El `useEffect` debe depender del archivo resuelto (o del idioma).
- La firma pública `useProjects(file = "projects.json")` **no cambia**; los
  llamadores (`Projects.tsx`, `Exercises.tsx`, `ProjectPage.tsx`) siguen igual.

### 3. Tipos y UI

- Sin cambios: `ProjectJson`/`Project` ya cubren la versión inglesa;
  `CharacterCard` ya pinta `project.description`.

### 4. Tests

- `useProjects.test.ts`: añadir casos de `lang === "en"` (carga el `.en`) y de
  fallback al base cuando el `.en` no existe.
- Revisar los tests de sección (`Projects.test.tsx`, `Exercises.test.tsx`) y
  `ProjectPage.test.tsx` por si necesitan el contexto de idioma mockeado tras el
  cambio del hook.
- No tocar `projectsData.test.ts` (rojo aceptado).

## Qué queda para quien implemente

- La mecánica exacta de caché/fallback dentro de `fetchProjects` (intentar `.en`,
  y si falla el base, sin propagar el error al UI cuando hay respaldo).
- Confirmar que `ProjectPage.tsx` está dentro del `LanguageProvider` (ya lo usan
  `Projects`/`Exercises`, así que debería ser así) antes de llamar a `useLanguage`
  desde `useProjects`.
- Detalle de cómo se mockea `useLanguage` en los tests de sección.
