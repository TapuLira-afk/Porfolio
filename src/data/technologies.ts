export type TechCategoryId = "frontend" | "backend" | "tools";

// Orden de renderizado de las categorías.
export const TECH_GROUP_IDS: TechCategoryId[] = ["frontend", "backend", "tools"];

// Nombre de tecnología (tal cual aparece en `tecnologias[].nombre` de los JSON) → categoría.
export const techCategories: Record<string, TechCategoryId> = {
  // frontend
  HTML: "frontend",
  CSS: "frontend",
  JavaScript: "frontend",
  TypeScript: "frontend",
  React: "frontend",
  Angular: "frontend",
  Vite: "frontend",
  "Tailwind CSS": "frontend",
  // backend
  Java: "backend",
  "Spring Boot": "backend",
  Express: "backend",
  PostgreSQL: "backend",
  MariaDB: "backend",
  MongoDB: "backend",
  "Apache Kafka": "backend",
  // tools
  Docker: "tools",
  "Docker Compose": "tools",
};

// Una tecnología desconocida cae en tools para no perderla.
// hasOwnProperty evita leer propiedades heredadas de Object.prototype
// (p. ej. "constructor" o "toString"), que se colarían sin el fallback.
export function techCategoryOf(name: string): TechCategoryId {
  return Object.prototype.hasOwnProperty.call(techCategories, name)
    ? techCategories[name]
    : "tools";
}
