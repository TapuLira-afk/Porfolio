import { describe, expect, it } from "vitest";
import projects from "../../public/data/projects.json";
import proyectos from "../../public/data/proyectos.json";

// Regresión del bloqueante de la revisión final: todo proyecto que aparece en la
// sección Proyectos (proyectos.json) debe existir también en projects.json, la
// fuente de verdad de los slugs de detalle. Sin esa entrada, el enlace
// #/proyecto/<slug> apunta a "Proyecto no encontrado".
describe("projects.json (fuente de verdad de los slugs de detalle)", () => {
    it("incluye una entrada por cada proyecto de proyectos.json", () => {
        expect(proyectos.length).toBeGreaterThan(0);
        for (const t of proyectos) {
            const found = projects.some((p) => p.name === t.name);
            expect(found, `projects.json no tiene ${t.name} → el enlace de detalle se rompería`).toBe(true);
        }
    });
});