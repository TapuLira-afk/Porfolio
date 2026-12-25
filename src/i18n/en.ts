import type { Dict } from "./es";

const en: Dict = {
  lang: "en",
  nav: {
    aria: "Main navigation",
    home: "lira, go to top",
    github: "Visit GitHub profile",
    switch: "switch language to Spanish",
    skip: "skip to content",
  },
  navItems: {
    "sobre-mi": ["about me", "me"],
    tecnologias: ["technologies", "tech"],
    proyectos: ["projects", "projects"],
    ejercicios: ["exercises", "exercises"],
    contacto: ["contact", "contact"],
  },
  role: "DAW2 student",
  intro: "Hi! Welcome to my little world of code.",
  seeProjects: "See projects",
  loading: "Loading…",
  loadError: "Could not load the projects.",
  retry: "retry",
  noDesc: "No description",
  loader: { text: "loading", progress: "loading progress" },
  about: {
    title: "about me",
    lines: [
      "I study Web Application Development and love turning weird ideas into apps that actually work.",
      "I'm looking for an internship and my first real project, to keep learning with a great team.",
    ],
    motivation: "Motivation",
    coffee: "Coffee",
    statAria: (label, v, m) => `${label}: ${v} of ${m}`,
    portrait: "Portrait of Lira",
  },
  tech: {
    title: "technologies",
    groups: { frontend: "Frontend", backend: "Backend", tools: "Tools" },
  },
  projects: {
    title: "projects",
    go: "view",
    desc: {
      // TASKQUEST: "Gamified task manager with levels and daily streaks.",
      // "TIENDA PIXEL": "Sticker e-commerce with cart, orders and an admin panel.",
      "EL RELOJ DEL JUICIO FINAL":
        "Your age in weird numbers, a countdown and the time in other cities, built with Day.js.",
      Login: "Login logic in JavaScript with validation, accessible errors and show/hide password.",
      "Statement Registration":
        "Exercise of a registration form in HTML/CSS/JS that validates the username (format and availability), email, date of birth and password with confirmation on the client, showing accessible errors.",
      "The Armeria RPG":
        "Practice ES6 JavaScript to create an RPG armory with classes, catalog, player, filters, search, non-cumulative offers and purchases with notifications.",
      // "API BIBLIOTECA": "REST API to manage loans for a school library.",
    },
  },
  exercises: {
    title: "practice exercises",
  },
  detail: {
    back: "back",
    code: "view code",
    demo: "live demo",
    tech: "technologies",
    image: "Screenshot of",
    notFound: "Project not found",
    noDemo: "demo not available",
    demoAria: (name) => `Demo of ${name}`,
    titleOf: (name) => `${name} | My Portfolio`,
    avisos: "notices",
    apis: "apis",
    heroDiagram: "architecture diagram",
    loadDemo: "load preview",
    diagramLoading: "loading diagram…",
  },
  playground: {
    send: "send",
    sending: "sending…",
    body: "body (JSON)",
    response: "response",
    status: "status",
    empty: "Pick an endpoint, fill in the fields and hit send.",
    simulated: "API simulated in your browser with sample data; there is no real server.",
  },
  endpoints: {
    title: "endpoints",
    desc: {
      "/api/libros": "Lists the book catalogue.",
      "/api/libros/{id}": "Fetches a single book.",
      "/api/prestamos": "Registers a new loan.",
      "/api/prestamos/{id}/devolver": "Marks a loan as returned.",
      "/api/prestamos/{id}": "Cancels a loan.",
    },
  },
  contact: { title: "contact", text: "Want to talk?" },
  lighthouse: {
    title: "lighthouse",
    performance: "performance",
    accessibility: "accessibility",
    bestPractices: "best practices",
    seo: "seo",
  },
  footer: "made with pixels",
  bulb: { night: "Night mode on", day: "Day mode on" },
};

export default en;
