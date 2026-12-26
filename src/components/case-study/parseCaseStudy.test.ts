import { describe, expect, it } from "vitest";
import {
  buildApiSections,
  extractDiagram,
  extractMermaid,
  parseEndpointEntries,
  parseEndpointSection,
  parseTable,
  splitAvisos,
  splitSections,
} from "./parseCaseStudy";

describe("splitAvisos", () => {
  it("extrae la sección '## Avisos' hasta el siguiente encabezado ##", () => {
    const md = [
      "# Caso de estudio",
      "",
      "Texto del body antes.",
      "",
      "## Avisos",
      "",
      "- Cuidado con X.",
      "- No tocar Y.",
      "",
      "## Detalles",
      "",
      "Más texto después.",
    ].join("\n");
    const { avisos, body } = splitAvisos(md);
    expect(avisos).toBe("- Cuidado con X.\n- No tocar Y.");
    expect(body).toContain("Texto del body antes.");
    expect(body).toContain("Más texto después.");
    expect(body).not.toContain("Cuidado con X.");
  });

  it("la sección de avisos llega hasta el final del fichero si no hay más ##", () => {
    const md = "# Título\n\nintro\n\n## Avisos\n\n- Solo al final.";
    const { avisos, body } = splitAvisos(md);
    expect(avisos).toBe("- Solo al final.");
    expect(body).toBe("# Título\n\nintro");
  });

  it("acepta también '## Notices' y '## Warnings' (traducción EN)", () => {
    expect(splitAvisos("# T\n\n## Notices\n\n- a").avisos).toBe("- a");
    expect(splitAvisos("# T\n\n## Warnings\n\n- b").avisos).toBe("- b");
  });

  it("acepta '## Notes' (lo que DeepL traduce de '## Avisos')", () => {
    const md = "# T\n\nintro\n\n## Notes\n\n- There is no public demo.";
    const { avisos, body } = splitAvisos(md);
    expect(avisos).toBe("- There is no public demo.");
    expect(body).toContain("intro");
    expect(body).not.toContain("## Notes");
  });

  it("sin encabezado de avisos devuelve { avisos: null, body: md }", () => {
    const md = "# Título\n\n## Detalles\n\ntexto";
    const { avisos, body } = splitAvisos(md);
    expect(avisos).toBeNull();
    expect(body).toBe(md);
  });

  it("una sección '## Avisos' vacía deja avisos null y conserva el resto", () => {
    const md = "# Título\n\nantes\n\n## Avisos\n\n## Después\n\ndespués";
    const { avisos, body } = splitAvisos(md);
    expect(avisos).toBeNull();
    expect(body).toContain("antes");
    expect(body).toContain("## Después");
    expect(body).toContain("después");
    expect(body).not.toContain("## Avisos");
  });
});

// ---------------------------------------------------------------------------
// Fixtures reales (secciones de PORTFOLIO.md vía caseStudy JSON, ES y EN)
// ---------------------------------------------------------------------------

const TD_SERVICIOS = `Monolito no; microservicios con mensajes. Tabla de servicios:

| Servicio | Puerto | Persistencia | Interfaz | Rol |
| --- | --- | --- | --- | --- |
| \`frontend\` | 8088 | — | Web (nginx) | SPA Angular: tickets en \`/\` + decisiones en \`/decisiones/\` + gateway a ambos servicios |
| \`tickets-service\` | 8081 | PostgreSQL \`tickets_bd\` | REST | CRUD de tickets, historial, productor/consumidor de eventos |
| \`decisiones-service\` | 8082 | MongoDB \`decision_db\` | GraphQL (principal) + REST | Clasificación con Laya y persistencia de decisiones |
| \`kafka\` | 9092 | — | TCP | Comunicación asíncrona entre servicios |
| \`laya\` | 8765 | — | HTTP | Motor de decisiones (clasificación local) |`;

const TD_ENDPOINTS = `**\`tickets-service\` (REST, base \`http://localhost:8081\`):**

| Método | Ruta | Descripción |
| --- | --- | --- |
| \`GET\` | \`/api/tickets\` | Lista todos los tickets |
| \`GET\` | \`/api/tickets/{id}\` | Detalle de un ticket |
| \`POST\` | \`/api/tickets\` | Crea un ticket (estado \`PENDIENTE\`) |
| \`PUT\` | \`/api/tickets/{id}\` | Actualización total (cambio manual) |
| \`DELETE\` | \`/api/tickets/{id}\` | Baja lógica (\`ELIMINADO\`) |
| \`GET\` | \`/api/tickets/{ticketId}/historial\` | Historial completo de cambios con origen |
| \`GET\` | \`/api/tickets/{ticketId}/historial/ultimo\` | Último cambio registrado |

**\`decisiones-service\` (GraphQL en \`POST /graphql\` + REST secundario, base \`http://localhost:8082\`):**

| Método | Ruta | Descripción |
| --- | --- | --- |
| \`GET\` | \`/api/decisions?limit=50\` | Lista decisiones |
| \`GET\` | \`/api/decisions/{eventId}\` | Decisión por \`eventId\` |
| \`POST\` | \`/api/decisions/analizar\` | Analiza un texto libre con Laya |
| \`GET\` | \`/api/decisions/stats\` | Estadísticas por categoría/urgencia |
| \`POST\` | \`/api/decisions/{eventId}/feedback\` | Validación humana de una decisión |

Documentación interactiva: Swagger UI (\`/swagger-ui.html\` en tickets, \`/docs\` en decisiones) y GraphiQL (\`/graphiql\`).`;

const P26_SERVICIOS = `Monolito modular (no microservicios), con la infraestructura de laboratorio alrededor:

| Componente | Rol |
| --- | --- |
| \`backend\` | Spring Boot en \`:8080\`: API REST, lógica de negocio, historial y exportación |
| \`database\` | PostgreSQL 16 con script \`init.sql\` y volumen persistente |
| \`frontend\` | Angular servido con nginx (\`:4201\` en local); en producción, GitHub Pages |
| \`playwright\` | Contenedor dedicado a las pruebas E2E |
| Traefik / MinIO / SonarQube / GitLab Runner | Infraestructura del laboratorio: ingress, caché S3 del runner |`;

const P26_ENDPOINTS = `| Recurso | Endpoints |
| --- | --- |
| **Tareas** | \`GET/POST /api/tasks\`, \`GET/PUT/DELETE /api/tasks/{id}\` |
| **Etiquetas** | \`GET/POST /api/tags\`, \`POST /api/tags/get-or-create\`, \`GET/DELETE /api/tags/{tagName}\` |
| **Historial** | \`GET/POST /api/history\`, \`DELETE /api/history\`, \`DELETE /api/history/{id}\`, \`DELETE /api/history/task/{taskId}\` |
| **Exportación** | \`GET /api/tasks/export/all\`, \`GET /api/tasks/export/status\`, \`GET /api/tasks/export/{id}\` |

Documentación interactiva en \`/scalar\` y especificación OpenAPI en \`/api-docs\`.`;

const TD_ARQUITECTURA = `Dos microservicios comunicados de forma asíncrona por Kafka:

\`\`\`mermaid
flowchart TB
    T["tickets-service — REST :8081"]
    L["Laya — motor IA local :8765"]
    T -->|HTTP| L
\`\`\`

Flujo extremo a extremo: el usuario crea un ticket y se publica el evento.`;

describe("splitSections", () => {
  it("parte el markdown por encabezados ## y conserva el heading sin marks", () => {
    const md = [
      "intro",
      "",
      "## Reto y rol",
      "",
      "Texto del reto.",
      "",
      "## Resultados",
      "",
      "- Uno",
      "- Dos",
    ].join("\n");
    const sections = splitSections(md);
    expect(sections.map((s) => s.heading)).toEqual(["Reto y rol", "Resultados"]);
    expect(sections[0].body).toContain("Texto del reto.");
    expect(sections[1].body).toContain("- Uno");
  });

  it("ignora los ## que aparecen dentro de un fence de código", () => {
    const md = ["## A", "", "```", "## no soy heading", "```", "", "## B", "", "texto"].join("\n");
    const sections = splitSections(md);
    expect(sections.map((s) => s.heading)).toEqual(["A", "B"]);
    expect(sections[0].body).toContain("## no soy heading");
  });
});

describe("parseTable", () => {
  it("extrae la primera tabla GFM con headers y filas", () => {
    const md = ["| A | B |", "| --- | --- |", "| 1 | 2 |", "| 3 | 4 |"].join("\n");
    expect(parseTable(md)).toEqual({
      headers: ["A", "B"],
      rows: [
        ["1", "2"],
        ["3", "4"],
      ],
    });
  });

  it("acepta separadores con dos puntos de alineación", () => {
    const md = ["| A | B |", "| :--- | ---: |", "| x | y |"].join("\n");
    expect(parseTable(md)?.rows).toEqual([["x", "y"]]);
  });

  it("devuelve null si no hay ninguna tabla", () => {
    expect(parseTable("Solo texto\n\n- lista")).toBeNull();
  });
});

describe("parseEndpointEntries", () => {
  const tablaA = [
    "| Método | Ruta | Descripción |",
    "| --- | --- | --- |",
    "| `GET` | `/api/tickets` | Lista todos los tickets |",
    "| `POST` | `/api/tickets` | Crea un ticket |",
  ].join("\n");

  it("shape A (Método|Ruta|Descripción): métodos, ruta y descripción por fila", () => {
    const entries = parseEndpointEntries(parseTable(tablaA)!);
    expect(entries).toEqual([
      { methods: ["GET"], route: "/api/tickets", desc: "Lista todos los tickets", group: null },
      { methods: ["POST"], route: "/api/tickets", desc: "Crea un ticket", group: null },
    ]);
  });

  it("shape A en EN (Method|Route|Description)", () => {
    const tabla = [
      "| Method | Route | Description |",
      "| --- | --- | --- |",
      "| `GET` | `/api/tickets` | List all tickets |",
    ].join("\n");
    expect(parseEndpointEntries(parseTable(tabla)!)).toEqual([
      { methods: ["GET"], route: "/api/tickets", desc: "List all tickets", group: null },
    ]);
  });

  it("una celda de método con varios verbos 'GET/POST' los separa", () => {
    const tabla = [
      "| Method | Route | Description |",
      "| --- | --- | --- |",
      "| `GET/POST` | `/api/tasks` | Tasks |",
    ].join("\n");
    expect(parseEndpointEntries(parseTable(tabla)!)?.[0].methods).toEqual(["GET", "POST"]);
  });

  it("shape B (Recurso|Endpoints): group desde la celda Recurso y desc null", () => {
    const tabla = [
      "| Recurso | Endpoints |",
      "| --- | --- |",
      "| **Tareas** | `GET/POST /api/tasks`, `GET/PUT/DELETE /api/tasks/{id}` |",
    ].join("\n");
    expect(parseEndpointEntries(parseTable(tabla)!)).toEqual([
      { methods: ["GET", "POST"], route: "/api/tasks", desc: null, group: "Tareas" },
      { methods: ["GET", "PUT", "DELETE"], route: "/api/tasks/{id}", desc: null, group: "Tareas" },
    ]);
  });

  it("encabezados desconocidos devuelven null", () => {
    const tabla = ["| Foo | Bar |", "| --- | --- |", "| a | b |"].join("\n");
    expect(parseEndpointEntries(parseTable(tabla)!)).toBeNull();
  });
});

describe("parseEndpointSection", () => {
  it("tdsgt: dos grupos con nombre, sus entradas y el párrafo final", () => {
    const { groups, tail, plain } = parseEndpointSection(TD_ENDPOINTS);
    expect(plain).toEqual([]);
    expect(groups.map((g) => g.name)).toEqual(["tickets-service", "decisiones-service"]);
    expect(groups[0].entries).toHaveLength(7);
    expect(groups[1].entries).toHaveLength(5);
    expect(groups[0].entries[0]).toEqual({
      methods: ["GET"],
      route: "/api/tickets",
      desc: "Lista todos los tickets",
      group: null,
    });
    expect(tail).toContain("Documentación interactiva");
  });

  it("Project-2026: tabla sin grupos → plain con group por recurso", () => {
    const { groups, plain, tail } = parseEndpointSection(P26_ENDPOINTS);
    expect(groups).toEqual([]);
    expect(plain.map((e) => e.group)).toEqual([
      "Tareas",
      "Tareas",
      "Etiquetas",
      "Etiquetas",
      "Etiquetas",
      "Historial",
      "Historial",
      "Historial",
      "Historial",
      "Exportación",
      "Exportación",
      "Exportación",
    ]);
    expect(plain[0]).toEqual({
      methods: ["GET", "POST"],
      route: "/api/tasks",
      desc: null,
      group: "Tareas",
    });
    expect(tail).toContain("/scalar");
  });
});

describe("buildApiSections", () => {
  it("tdsgt: una card por API casada con badges y rol, el resto como support", () => {
    const result = buildApiSections(TD_SERVICIOS, TD_ENDPOINTS);
    expect(result).not.toBeNull();
    const { cards, support, tail } = result!;
    expect(cards).toHaveLength(2);
    const tickets = cards[0];
    expect(tickets.name).toBe("tickets-service");
    expect(tickets.badges).toEqual(["8081", "PostgreSQL `tickets_bd`", "REST"]);
    expect(tickets.rol).toBe("CRUD de tickets, historial, productor/consumidor de eventos");
    expect(tickets.entries).toHaveLength(7);
    expect(tickets.groups).toEqual([]);
    expect(cards[1].name).toBe("decisiones-service");
    expect(cards[1].entries).toHaveLength(5);
    expect(support.map((s) => s.name)).toEqual(["frontend", "kafka", "laya"]);
    expect(support[0].badges).toEqual(["8088", "—", "Web (nginx)"]);
    expect(support[0].rol).toContain("SPA Angular");
    expect(tail).toContain("Documentación interactiva");
  });

  it("Project-2026: las entradas sin grupo se anexan a la primera card (backend)", () => {
    const result = buildApiSections(P26_SERVICIOS, P26_ENDPOINTS);
    expect(result).not.toBeNull();
    const { cards, support } = result!;
    expect(cards).toHaveLength(1);
    expect(cards[0].name).toBe("backend");
    expect(cards[0].badges).toEqual([]);
    expect(cards[0].rol).toContain("Spring Boot");
    expect(cards[0].groups).toEqual(["Tareas", "Etiquetas", "Historial", "Exportación"]);
    expect(cards[0].entries).toHaveLength(12);
    expect(support.map((s) => s.name)).toEqual([
      "database",
      "frontend",
      "playwright",
      "Traefik / MinIO / SonarQube / GitLab Runner",
    ]);
  });

  it("funciona con encabezados EN (los que produce DeepL)", () => {
    const servicios = [
      "| Service | Port | Persistence | Interface | Role |",
      "| --- | --- | --- | --- | --- |",
      "| `frontend` | 8088 | — | Web (nginx) | Angular SPA |",
      "| `tickets-service` | 8081 | PostgreSQL `tickets_bd` | REST | Ticket CRUD |",
    ].join("\n");
    const endpoints = [
      "**`tickets-service` (REST, base `http://localhost:8081`):**",
      "",
      "| Method | Route | Description |",
      "| --- | --- | --- |",
      "| `GET` | `/api/tickets` | List all tickets |",
    ].join("\n");
    const result = buildApiSections(servicios, endpoints);
    expect(result).not.toBeNull();
    expect(result!.cards).toHaveLength(1);
    expect(result!.cards[0].name).toBe("tickets-service");
    expect(result!.cards[0].rol).toBe("Ticket CRUD");
    expect(result!.support.map((s) => s.name)).toEqual(["frontend"]);
  });

  it("sin tabla de servicios devuelve null (el llamante degrada)", () => {
    expect(buildApiSections("Prosa sin tabla.", TD_ENDPOINTS)).toBeNull();
  });
});

describe("extractMermaid", () => {
  it("extrae el primer fence mermaid y deja el resto sin el fence", () => {
    const { code, rest } = extractMermaid(TD_ARQUITECTURA);
    expect(code).toContain("flowchart TB");
    expect(code).toContain('L["Laya — motor IA local :8765"]');
    expect(rest).not.toContain("```mermaid");
    expect(rest).toContain("Dos microservicios");
    expect(rest).toContain("Flujo extremo a extremo");
  });

  it("sin fence devuelve code null y el body intacto", () => {
    expect(extractMermaid("Solo prosa.")).toEqual({ code: null, rest: "Solo prosa." });
  });
});

describe("extractDiagram", () => {
  const body = [
    "Prosa de arquitectura antes del diagrama.",
    "",
    "```isoplan",
    '{ "zones": [], "nodes": [ { "id": "web", "label": "SPA", "kind": "web" } ], "edges": [] }',
    "```",
    "",
    "Prosa después del diagrama.",
  ].join("\n");

  it("extrae el primer fence isoplan con su JSON intacto y deja la prosa", () => {
    const { code, rest } = extractDiagram(body);
    expect(code).not.toBeNull();
    const parsed = JSON.parse(code!);
    expect(parsed.nodes[0].id).toBe("web");
    expect(rest).not.toContain("```isoplan");
    expect(rest).toContain("Prosa de arquitectura antes del diagrama.");
    expect(rest).toContain("Prosa después del diagrama.");
  });

  it("sin fence devuelve code null y el body intacto", () => {
    expect(extractDiagram("Solo prosa.")).toEqual({ code: null, rest: "Solo prosa." });
  });

  it("un fence mermaid no se confunde con isoplan", () => {
    const { code, rest } = extractDiagram("```mermaid\nflowchart TB\n```");
    expect(code).toBeNull();
    expect(rest).toBe("```mermaid\nflowchart TB\n```");
  });
});
