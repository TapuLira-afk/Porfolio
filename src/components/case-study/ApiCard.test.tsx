import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import ApiCard, { API_COLORS, SupportList } from "./ApiCard";
import type { ApiCardData, SupportService } from "./parseCaseStudy";

afterEach(() => cleanup());

const card: ApiCardData = {
  name: "tickets-service",
  badges: ["8081", "PostgreSQL `tickets_bd`", "REST"],
  rol: "CRUD de tickets, historial y eventos.",
  entries: [
    { methods: ["GET"], route: "/api/tickets", desc: "Lista todos los tickets", group: null },
    { methods: ["POST"], route: "/api/tickets", desc: "Crea un ticket", group: null },
    { methods: ["GET", "DELETE"], route: "/api/tickets/{id}", desc: null, group: null },
  ],
  groups: [],
};

describe("ApiCard", () => {
  it("pinta el nombre como h3 y expone data-api", () => {
    const { container } = render(<ApiCard card={card} index={0} />);
    const article = container.querySelector("article.api-card");
    expect(article?.getAttribute("data-api")).toBe("tickets-service");
    expect(article?.querySelector("h3")?.textContent).toBe("tickets-service");
  });

  it("pinta los badges en ul.api-card__badges", () => {
    const { container } = render(<ApiCard card={card} index={0} />);
    const badges = [...container.querySelectorAll(".api-card__badges li")].map(
      (li) => li.textContent,
    );
    expect(badges).toEqual(["8081", "PostgreSQL `tickets_bd`", "REST"]);
  });

  it("pinta el rol como markdown en .api-card__rol", () => {
    const { container } = render(<ApiCard card={card} index={0} />);
    expect(container.querySelector(".api-card__rol")?.textContent).toContain(
      "CRUD de tickets",
    );
  });

  it("sin rol no se pinta .api-card__rol", () => {
    const { container } = render(<ApiCard card={{ ...card, rol: null }} index={0} />);
    expect(container.querySelector(".api-card__rol")).toBeNull();
  });

  it("cada endpoint lleva chip de método con clase por verbo, ruta en <code> y descripción", () => {
    const { container } = render(<ApiCard card={card} index={0} />);
    const endpoints = [...container.querySelectorAll(".api-endpoint")];
    expect(endpoints).toHaveLength(3);
    expect(endpoints[0].querySelector(".api-method--get")?.textContent).toBe("GET");
    expect(endpoints[1].querySelector(".api-method--post")?.textContent).toBe("POST");
    // Un verbo por chip: GET+DELETE en la misma entry → dos chips.
    expect(endpoints[2].querySelector(".api-method--get")?.textContent).toBe("GET");
    expect(endpoints[2].querySelector(".api-method--delete")?.textContent).toBe("DELETE");
    expect(endpoints[0].querySelector("code")?.textContent).toBe("/api/tickets");
    expect(endpoints[0].querySelector(".api-endpoint__desc")?.textContent).toBe(
      "Lista todos los tickets",
    );
    // Sin descripción no se pinta el span.
    expect(endpoints[2].querySelector(".api-endpoint__desc")).toBeNull();
  });

  it("el color de la tarjeta llega como --api-color y cicla por índice", () => {
    const { container: c0 } = render(<ApiCard card={card} index={0} />);
    expect(c0.querySelector("article.api-card")?.getAttribute("style")).toContain(
      API_COLORS[0],
    );
    const { container: c4 } = render(<ApiCard card={card} index={4} />);
    expect(c4.querySelector("article.api-card")?.getAttribute("style")).toContain(
      API_COLORS[4],
    );
    // El ciclo envuelve: el índice 5 repite el primero.
    const { container: c5 } = render(<ApiCard card={card} index={5} />);
    expect(c5.querySelector("article.api-card")?.getAttribute("style")).toContain(
      API_COLORS[0],
    );
  });

  it("shape B: un h4 por grupo de recurso y sus entradas debajo", () => {
    const grouped: ApiCardData = {
      name: "backend",
      badges: [],
      rol: "Spring Boot",
      entries: [
        { methods: ["GET", "POST"], route: "/api/tasks", desc: null, group: "Tareas" },
        { methods: ["GET"], route: "/api/history", desc: null, group: "Historial" },
      ],
      groups: ["Tareas", "Historial"],
    };
    const { container } = render(<ApiCard card={grouped} index={0} />);
    const heads = [...container.querySelectorAll(".api-card__resource")].map(
      (h) => h.textContent,
    );
    expect(heads).toEqual(["Tareas", "Historial"]);
    // Cada encabezado precede a sus propias entradas.
    const first = container.querySelector(".api-card__resource")!.nextElementSibling;
    expect(first?.querySelector("code")?.textContent).toBe("/api/tasks");
    const heads2 = [...container.querySelectorAll(".api-card__resource")];
    const second = heads2[1].nextElementSibling;
    expect(second?.querySelector("code")?.textContent).toBe("/api/history");
  });
});

describe("SupportList", () => {
  const support: SupportService[] = [
    { name: "frontend", badges: ["8088", "—", "Web (nginx)"], rol: "SPA Angular" },
    { name: "kafka", badges: ["9092", "—", "TCP"], rol: "Mensajería" },
  ];

  it("pinta un li por servicio con punto de color, nombre y badges unidos", () => {
    const { container } = render(<SupportList support={support} />);
    const items = [...container.querySelectorAll("ul.api-support > li")];
    expect(items).toHaveLength(2);
    expect(items[0].querySelector(".api-dot")).toBeTruthy();
    expect(items[0].textContent).toContain("frontend");
    expect(items[0].textContent).toContain("8088 · — · Web (nginx)");
  });

  it("los puntos ciclan el color por posición", () => {
    const { container } = render(<SupportList support={support} />);
    const dots = [...container.querySelectorAll(".api-dot")];
    expect(dots[0].getAttribute("style")).toContain(API_COLORS[0]);
    expect(dots[1].getAttribute("style")).toContain(API_COLORS[1]);
  });
});