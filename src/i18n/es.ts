const es = {
  lang: "es",
  nav: {
    aria: "Navegación principal",
    home: "lira, ir al inicio",
    github: "Visitar perfil de GitHub",
    switch: "cambiar idioma a inglés",
    skip: "saltar al contenido",
  },
  navItems: {
    "sobre-mi": ["sobre mí", "mí"],
    tecnologias: ["tecnologías", "tecnologías"],
    proyectos: ["proyectos", "proyectos"],
    ejercicios: ["ejercicios", "ejercicios"],
    contacto: ["contacto", "contacto"],
  } as Record<string, [string, string]>,
  role: "Estudiante de DAW2",
  intro: "¡Hola! Te doy la bienvenida a mi pequeño mundo de código.",
  seeProjects: "Ver proyectos",
  loading: "Cargando…",
  loadError: "No se pudieron cargar los proyectos.",
  retry: "reintentar",
  noDesc: "Sin descripción",
  loader: { text: "cargando", progress: "progreso de carga" },
  about: {
    title: "sobre mí",
    lines: [
      "Estudio Desarrollo de Aplicaciones Web y me encanta convertir ideas raras en aplicaciones que funcionan.",
      "Busco prácticas y mi primer proyecto real donde seguir aprendiendo con un buen equipo.",
      // "Fuera del código: videojuegos, pixel art y demasiado café.",
    ],
    motivation: "Motivación",
    coffee: "Café",
    statAria: (label: string, v: number, m: number) => `${label}: ${v} de ${m}`,
    portrait: "Retrato de Lira",
  },
  tech: {
    title: "tecnologías",
    groups: { frontend: "Frontend", backend: "Backend", tools: "Herramientas" } as Record<
      string,
      string
    >,
  },
  projects: {
    title: "proyectos",
    go: "ver",
    carousel: {
      prev: "Anterior",
      next: "Siguiente",
      hint: "← → o las flechas · arrastra · rueda",
    },
    levelMeter: (lvl: number) => `Nivel ${lvl} de 10`,
    desc: {
      // TASKQUEST: "Gestor de tareas gamificado con niveles y rachas diarias.",
      // "TIENDA PIXEL": "E-commerce de stickers con carrito, pedidos y panel de administración.",
      // "API BIBLIOTECA": "API REST para gestionar préstamos de una biblioteca escolar.",
      "EL RELOJ DEL JUICIO FINAL":
        "Tu edad en cifras raras, una cuenta atrás y la hora en otras ciudades, hecho con Day.js.",
      Login:
        "Lógica de login en JavaScript con validación, errores accesibles y mostrar/ocultar contraseña.",
      "Registro Enunciado":
        "Ejercicio de formulario de registro en HTML/CSS/JS que valida en el cliente nombre de usuario (formato y disponibilidad), email, fecha de nacimiento y contraseña con confirmación, mostrando errores accesibles.",
      "La Armeria RPG":
        "Práctica de JavaScript ES6 para crear una armería RPG con clases, catálogo, jugador, filtros, búsqueda, ofertas no acumulativas y compras con notificaciones.",
    } as Record<string, string>,
  },
  exercises: {
    title: "ejercicios prácticos",
  },
  detail: {
    back: "volver",
    code: "ver código",
    demo: "ver demo",
    tech: "tecnologías",
    image: "Captura de",
    notFound: "Proyecto no encontrado",
    noDemo: "demo no disponible",
    demoAria: (name: string) => `Demo de ${name}`,
    titleOf: (name: string) => `${name} | Mi Portafolio`,
    avisos: "avisos",
    loadDemo: "cargar vista previa",
    diagramLoading: "cargando diagrama…",
    isoTitle: "Arquitectura del sistema",
    isoHint: "Pasa el cursor o enfoca una pieza: se ilumina con sus enlaces.",
    isoOut: "llama a",
    isoIn: "llamada por",
    isoNumber: "#",
    isoPieces: "piezas",
    isoLinks: "enlaces",
    isoAreas: "áreas",
    isoExpand: "pantalla completa",
    isoClose: "cerrar",
    isoAreaUser: "quién lo usa",
    isoAreaExternal: "servicios externos",
    isoAreaRepo: "código y despliegue",
  },
  playground: {
    send: "enviar",
    sending: "enviando…",
    body: "cuerpo (JSON)",
    response: "respuesta",
    status: "estado",
    empty: "Elige un endpoint, rellena los campos y pulsa enviar.",
    simulated: "API simulada en tu navegador con datos de ejemplo; no hay servidor real.",
  },
  endpoints: {
    title: "endpoints",
    desc: {
      "/api/libros": "Lista el catálogo de libros.",
      "/api/libros/{id}": "Consulta un libro concreto.",
      "/api/prestamos": "Registra un nuevo préstamo.",
      "/api/prestamos/{id}/devolver": "Marca un préstamo como devuelto.",
      "/api/prestamos/{id}": "Cancela un préstamo.",
    } as Record<string, string>,
  },
  contact: { title: "contacto", text: "¿Hablamos?" },
  lighthouse: {
    title: "lighthouse",
    performance: "rendimiento",
    accessibility: "accesibilidad",
    bestPractices: "buenas prácticas",
    seo: "seo",
  },
  footer: "Desarrolladora Full Stack",
  bulb: { night: "Modo noche activado", day: "Modo día activado" },
};

export type Dict = typeof es;
export default es;
