export type TechCategoryId =
  | "frontend"
  | "backend"
  | "databases"
  | "testing"
  | "devops"
  | "other"
  | "tools";

// Orden de renderizado de las categorías (pestañas del medallero).
// Las categorías vacías con los datos reales se ocultan solas en el render.
export const TECH_GROUP_IDS: TechCategoryId[] = [
  "frontend",
  "backend",
  "databases",
  "testing",
  "devops",
  "other",
  "tools",
];

// Tecnologías que quedan fuera del medallero (decisión con Lira, 2026-12-28).
// Sin esta lista, el fallback «tools» las devolvería a la pestaña Herramientas.
export const EXCLUDED_TECHS = new Set(["Laya", "Vite"]);

// Nombre de tecnología (tal cual aparece en `tecnologias[].nombre` de los JSON) → categoría.
export const techCategories: Record<string, TechCategoryId> = {
  // frontend
  HTML: "frontend",
  CSS: "frontend",
  JavaScript: "frontend",
  TypeScript: "frontend",
  React: "frontend",
  Angular: "frontend",
  "Tailwind CSS": "frontend",
  // backend
  Java: "backend",
  "Spring Boot": "backend",
  "Apache Kafka": "backend",
  // databases
  PostgreSQL: "databases",
  MariaDB: "databases",
  MongoDB: "databases",
  // testing
  Vitest: "testing",
  "JUnit 5": "testing",
  JaCoCo: "testing",
  Mockito: "testing",
  Testcontainers: "testing",
  Playwright: "testing",
  k6: "testing",
  // devops y despliegue
  Docker: "devops",
  "Docker Compose": "devops",
  Kubernetes: "devops",
  K3s: "devops",
  "GitLab CI/CD": "devops",
  // otros lenguajes
  Python: "other",
  // tools: vacía con los datos reales (Vite y Laya quedan excluidas arriba)
};

// Categoría de una tecnología; null si está excluida del medallero.
// Una tecnología desconocida cae en tools para no perderla.
// hasOwnProperty evita leer propiedades heredadas de Object.prototype
// (p. ej. "constructor" o "toString"), que se colarían sin el fallback.
export function techCategoryOf(name: string): TechCategoryId | null {
  if (EXCLUDED_TECHS.has(name)) return null;
  return Object.prototype.hasOwnProperty.call(techCategories, name)
    ? techCategories[name]
    : "tools";
}
