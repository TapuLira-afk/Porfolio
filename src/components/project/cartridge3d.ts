// Expositor 3D de cartuchos: píxel a píxel vía InstancedMesh (misma técnica
// que la referencia de style-reference: mapa x,y → color + relieve z, tonos
// por cara, MeshBasicMaterial sin luces). three.js puro, sin React: el
// componente ProjectCarousel controla ciclo de vida y selección.
// Port fiel del prototipo verificado (cartucho-expositor.html).
// Imports nombrados (no `import * as THREE`): permiten que el bundler poda
// three.js — solo se usan estas clases.
import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Material,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PerspectiveCamera,
  Scene,
  Sprite,
  SpriteMaterial,
  WebGLRenderer,
} from "three";
import { hash32 } from "./projectIdentity";

export type CartridgeInput = {
  slug: string;
  mono: string; // monograma de hasta 2 letras (iniciales del nombre legible)
  accent: string; // color de marca de la etiqueta (#rrggbb)
};

export type SceneHandles = {
  /** Desplazamiento relativo de la posición destino (+1 / -1). */
  goTo(delta: number): void;
  /** Salto al índice absoluto por el camino más corto. */
  setIndex(index: number): void;
  /** Libera GPU, listeners y canvas. */
  dispose(): void;
};

// Distancia entre huecos de la fila (unidades de mundo).
const SPACING = 95;

/* ---- utilidades de color ---- */
function hexToRgb(h: string): [number, number, number] {
  const s = h.replace("#", "");
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
}
function rgbToHex(r: number, g: number, b: number): string {
  return (
    "#" +
    [r, g, b]
      .map((v) =>
        Math.round(Math.max(0, Math.min(255, v)))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
function mixHex(a: string, b: string, t: number): string {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}
function shade(h: string, f: number): string {
  const c = hexToRgb(h);
  return rgbToHex(c[0] * f, c[1] * f, c[2] * f);
}

/* ---- utilidades de píxel (mapa x,y -> color + relieve z) ---- */
const W = 64;
type Px = { x: number; y: number; c: string; z: number };
type PxMap = Map<string, Px>;
const makePx = (): PxMap => new Map();
function p(px: PxMap, x: number, y: number, c: string, z: number): void {
  px.set(`${x},${y}`, { x, y, c, z });
}
function r(px: PxMap, x: number, y: number, w: number, h: number, c: string, z: number): void {
  for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) p(px, i, j, c, z);
}
// Trama de dithering 4×4 (0..15)/16, como en la referencia.
function trama(i: number, j: number): number {
  return (
    [
      [0, 8, 2, 10],
      [12, 4, 14, 6],
      [3, 11, 1, 9],
      [15, 7, 13, 5],
    ][j & 3][i & 3] / 16
  );
}

/* ---- carcasa del cartucho (misma técnica que la referencia) ---- */
function buildShell(px: PxMap): void {
  const dentro = (x: number, y: number): boolean => {
    if (x < 0 || x > 63 || y < 0 || y > 65) return false;
    const e = Math.min(x, 63 - x);
    if (y < 6 && e < 6 && (6 - e) ** 2 + (6 - y) ** 2 > 38) return false;
    return !(y > 54 && e < Math.min(6, y - 54));
  };
  for (let x = 0; x < W; x++)
    for (let y = 0; y < 66; y++) {
      if (!dentro(x, y)) continue;
      const linea = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([a, b]) => !dentro(x + a, y + b));
      let c = "#6a55c8";
      if (x < 4 || y < 4) c = "#9b87f0";
      if (x > 58 || y > 61) c = "#453589";
      if (x > 55 && x <= 58 && trama(x, y) < 0.5) c = "#453589";
      if (linea) c = "#1b1238";
      p(px, x, y, c, linea ? 2 : 3);
    }
  // Ranuras de ventilación.
  for (let y = 12; y < 50; y += 4)
    [3, 56].forEach((x) => {
      r(px, x, y, 5, 1, "#2c2063", 2);
      r(px, x, y + 1, 5, 1, "#b4a3ff", 3);
    });
  // Remaches metálicos.
  (
    [
      [5, 6],
      [55, 6],
      [30, 57],
    ] as const
  ).forEach(([x, y]) => {
    r(px, x, y, 4, 4, "#c9cde0", 4);
    r(px, x, y, 3, 1, "#fff", 4);
    r(px, x + 1, y + 3, 3, 1, "#767b96", 4);
    r(px, x + 1, y + 1, 2, 2, "#4b4f68", 3);
  });
  // Conector dorado inferior.
  r(px, 12, 66, 40, 6, "#14603f", 1);
  for (let x = 14; x < 50; x += 4) {
    r(px, x, 66, 2, 6, "#f2c14e", 2);
    r(px, x, 66, 1, 6, "#ffe79a", 2);
  }
}

/* ---- etiqueta procedural por proyecto ---- */
// Rasteriza el monograma en un canvas y devuelve los píxeles encendidos.
function monogramPts(text: string): {
  on: [number, number][];
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
} {
  const cv = document.createElement("canvas");
  const CW = 180;
  const CH = 120;
  cv.width = CW;
  cv.height = CH;
  const ctx = cv.getContext("2d");
  const on: [number, number][] = [];
  let minX = CW;
  let minY = CH;
  let maxX = 0;
  let maxY = 0;
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#fff";
    ctx.font = '900 96px "Arial Black", Arial, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, CW / 2, CH / 2);
    const img = ctx.getImageData(0, 0, CW, CH).data;
    for (let y = 0; y < CH; y++)
      for (let x = 0; x < CW; x++) {
        if (img[(y * CW + x) * 4 + 3] > 100) {
          on.push([x, y]);
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
  }
  return { on, minX, minY, maxX, maxY };
}

function stampMonogram(px: PxMap, text: string, cx: number, cy: number): void {
  const m = monogramPts(text);
  if (!m.on.length) return;
  const bw = m.maxX - m.minX + 1;
  const bh = m.maxY - m.minY + 1;
  const targetH = 24;
  const targetW = Math.min(34, Math.round(bw * (targetH / bh)));
  const sy = targetH / bh;
  const sx = targetW / bw;
  const ox = Math.round(cx - targetW / 2);
  const oy = Math.round(cy - targetH / 2);
  const map = (x: number, y: number): [number, number] => [
    Math.round(ox + (x - m.minX) * sx),
    Math.round(oy + (y - m.minY) * sy),
  ];
  // Sombra primero, glifo blanco encima.
  for (const [x, y] of m.on) {
    const [lx, ly] = map(x, y);
    p(px, lx + 1, ly + 1, "#1b1238", 4);
  }
  for (const [x, y] of m.on) {
    const [lx, ly] = map(x, y);
    p(px, lx, ly, "#ffffff", 6);
  }
}

function buildLabel(px: PxMap, mono: string, accent: string, seed: number): void {
  r(px, 10, 6, 44, 46, "#1b1238", 4);
  r(px, 11, 7, 42, 44, "#0a0626", 4);
  // Degradado vertical en 6 pasos del acento con dithering.
  const x0 = 12;
  const y0 = 8;
  const x1 = 51;
  const y1 = 42;
  const stops: string[] = [];
  for (let i = 0; i < 6; i++) stops.push(mixHex("#0a0626", accent, 0.12 + i * 0.15));
  for (let x = x0; x < x1; x++)
    for (let y = y0; y < y1; y++) {
      const v = ((y - y0) / (y1 - y0)) * 5;
      p(px, x, y, stops[Math.min(5, Math.max(0, Math.floor(v + trama(x, y + seed))))], 3);
    }
  // Estrellas deterministas (LCG sembrado con el hash del slug).
  let s = (seed * 2654435761) >>> 0;
  const rnd = (): number => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 9; i++) {
    const x = x0 + 1 + Math.floor(rnd() * (x1 - x0 - 2));
    const y = y0 + 1 + Math.floor(rnd() * 16);
    p(px, x, y, rnd() < 0.3 ? "#fff" : "#cfd6ff", 4);
  }
  // Suelo con perspectiva (líneas horizontales + radiales).
  r(px, 12, 42, 40, 8, "#181040", 3);
  const floorC = mixHex(accent, "#181040", 0.45);
  for (let x = 12; x < 52; x++)
    for (let y = 42; y < 50; y++) {
      const d = (x - 31.5) / (y - 38);
      if (y === 42 || y === 44 || y === 47 || Math.abs(d / 1.6 - Math.round(d / 1.6)) < 0.07)
        p(px, x, y, floorC, 3);
    }
  // Franja superior del acento.
  r(px, 12, 8, 40, 3, shade(accent, 0.55), 4);
  r(px, 12, 8, 40, 1, shade(accent, 1.15), 4);
  stampMonogram(px, mono, 31.5, 26);
}

/* ---- instanciado: píxeles -> InstancedMesh con sombreado por cara ---- */
const TONOS = [0.7, 0.55, 0.95, 0.45, 1, 0.8];
function makeCartridgeMesh(px: PxMap): InstancedMesh {
  const geo = new BoxGeometry(1, 1, 1);
  const col: number[] = [];
  TONOS.forEach((t) => {
    for (let i = 0; i < 4; i++) col.push(t, t, t);
  });
  geo.setAttribute("color", new Float32BufferAttribute(col, 3));
  const mesh = new InstancedMesh(geo, new MeshBasicMaterial({ vertexColors: true }), px.size);
  const o = new Object3D();
  let n = 0;
  px.forEach(({ x, y, c, z }) => {
    const fondo = y > 65 ? -1 : -5;
    o.position.set(x - 31.5, 35.5 - y, (z + fondo) / 2);
    o.scale.set(1, 1, z - fondo);
    o.updateMatrix();
    mesh.setMatrixAt(n, o.matrix);
    mesh.setColorAt(n++, new Color(c));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}

// Grupo por cartucho: userData lleva phase (flotación), mesh (tinte de
// vecindad) y cur (estado interpolado x/z/escala/tinte/rotación).
function makeCartridge(input: CartridgeInput, index: number): Group {
  const px = makePx();
  buildShell(px);
  buildLabel(px, input.mono, input.accent, hash32(input.slug));
  const g = new Group();
  const mesh = makeCartridgeMesh(px);
  g.add(mesh);
  g.rotation.y = -0.28;
  g.userData = {
    phase: index * 0.7,
    mesh,
    cur: { x: 0, z: 0, s: 0, b: 0, ry: -0.28 },
  };
  return g;
}

/* ---- halo dorado detrás del cartucho seleccionado ---- */
function makeGlowTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d");
  if (x) {
    const g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, "rgba(255,214,106,.8)");
    g.addColorStop(0.45, "rgba(255,214,106,.22)");
    g.addColorStop(1, "rgba(255,214,106,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
  }
  return new CanvasTexture(c);
}

type CartridgeUserData = {
  phase: number;
  mesh: InstancedMesh;
  cur: { x: number; z: number; s: number; b: number; ry: number };
};

/**
 * Monta la escena dentro de `container` (el canvas se añade como hijo).
 * `onSel` avisa al componente cuando cambia el cartucho seleccionado
 * (durante la transición, al cruzar el punto medio). Lanza si no hay
 * WebGL disponible: el componente decide el fallback.
 */
export function createScene(
  container: HTMLElement,
  cartridges: CartridgeInput[],
  onSel: (index: number) => void,
): SceneHandles {
  const N = cartridges.length;
  const reduced =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Sondeo explícito del contexto antes de crear el renderer: si no hay
  // WebGL, fallo aquí con un mensaje claro (jsdom y GPU bloqueada).
  const canvas = document.createElement("canvas");
  const gl =
    canvas.getContext("webgl2", { antialias: true }) ??
    canvas.getContext("webgl", { antialias: true });
  if (!gl) throw new Error("WebGL no disponible");
  // Canvas transparente: los cartuchos flotan sobre el fondo del sitio
  // (sin caja propia ni estrella) — el usuario lo pidió así.
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearAlpha(0);
  const el = renderer.domElement;
  container.appendChild(el);

  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 1, 3000);

  const glow = new Sprite(
    new SpriteMaterial({
      map: makeGlowTexture(),
      transparent: true,
      opacity: 0,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  // 125 entra completo en el encuadre visible (~145 de alto útil a esa
  // profundidad); con 190 el halo se cortaba arriba y abajo.
  glow.scale.set(125, 125, 1);
  glow.position.set(0, 0, -40);
  scene.add(glow);

  const group = new Group();
  scene.add(group);
  const carts = cartridges.map((c, i) => makeCartridge(c, i));
  carts.forEach((g) => group.add(g));

  /* ---- navegación por índices (offsets con signo, envuelto) ---- */
  const mod = (v: number, n: number) => ((v % n) + n) % n;
  let target = 0;
  let pos = 0;
  let sel = 0;
  let pop = 0;

  function goTo(delta: number): void {
    target += delta;
  }
  function setIndex(index: number): void {
    const cur = mod(target, N);
    let d = mod(index - cur, N);
    if (d > N / 2) d -= N;
    target += d;
  }

  /* ---- arrastre con puntero sobre el canvas ---- */
  let dragging = false;
  let dragBase = 0;
  let dragX0 = 0;
  let dragDX = 0;

  const onPointerDown = (e: PointerEvent) => {
    dragging = true;
    dragBase = target;
    dragX0 = e.clientX;
    dragDX = 0;
    el.setPointerCapture(e.pointerId);
    el.classList.add("grabbing");
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) return;
    dragDX = e.clientX - dragX0;
    const off = -dragDX * 0.012;
    pos = dragBase + Math.max(-1.25, Math.min(1.25, off));
  };
  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    el.classList.remove("grabbing");
    if (Math.abs(dragDX) > 36) goTo(dragDX < 0 ? 1 : -1);
    else target = Math.round(pos);
  };
  el.addEventListener("pointerdown", onPointerDown);
  el.addEventListener("pointermove", onPointerMove);
  el.addEventListener("pointerup", endDrag);
  el.addEventListener("pointercancel", endDrag);

  /* ---- rueda (lock 140 ms, umbral 24) ---- */
  let wheelLock = 0;
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const now = performance.now();
    if (now - wheelLock < 140) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(d) < 24) return;
    wheelLock = now;
    goTo(d > 0 ? 1 : -1);
  };
  el.addEventListener("wheel", onWheel, { passive: false });

  /* ---- resize ---- */
  function ajustar(): void {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = Math.max(190, 240 / camera.aspect);
    camera.updateProjectionMatrix();
  }
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(ajustar) : null;
  ro?.observe(container);
  window.addEventListener("resize", ajustar);
  ajustar();

  /* ---- bucle ---- */
  let prevT = performance.now();
  renderer.setAnimationLoop(() => {
    const now = performance.now();
    const dt = Math.min(0.05, (now - prevT) / 1000);
    prevT = now;

    // Avance hacia el índice destino (salvo arrastre activo).
    if (!dragging) {
      const k = reduced ? 1 : 1 - Math.exp(-dt * 7.5);
      pos += (target - pos) * k;
      if (Math.abs(target - pos) < 1e-4) pos = target;
    }
    const newSel = mod(Math.round(pos), N);
    if (newSel !== sel) {
      sel = newSel;
      if (!reduced) pop = 1;
      onSel(sel);
    }
    pop *= Math.exp(-dt * 4.2);

    carts.forEach((g, i) => {
      let off = mod(i - pos, N);
      if (off > N / 2) off -= N;
      const a = Math.abs(off);
      const u = g.userData as CartridgeUserData;
      const c = u.cur;
      // Objetivos continuos en f(a): durante la transición off es fraccional,
      // así los cartuchos se deslizan sin saltos de hueco.
      const sg = Math.sign(off);
      const fx = a <= 1 ? a * 0.94 : a <= 2 ? 0.94 + (a - 1) * 0.78 : 1.72;
      const xT = sg * SPACING * fx;
      const zT = a <= 1 ? 16 - 42 * a : a <= 2 ? -26 - 38 * (a - 1) : -90;
      const sT = a <= 2 ? 1.12 - (0.36 * Math.min(a, 2)) / 2 : 0;
      const bT = a <= 1 ? 1 - 0.34 * a : a <= 2 ? 0.66 - 0.24 * (a - 1) : 0;
      const ryT = a <= 1 ? -0.13 - 0.21 * a : -0.34;
      const k = 1 - Math.exp(-dt * 9);
      c.x += (xT - c.x) * k;
      c.z += (zT - c.z) * k;
      c.s += (sT - c.s) * k;
      c.b += (bT - c.b) * k;
      c.ry += (ryT - c.ry) * k;
      const popS = i === sel ? 1 + 0.16 * pop : 1;
      g.visible = c.s > 0.02;
      g.position.set(c.x, reduced ? 0 : Math.sin(now * 0.0009 + u.phase) * 2.2, c.z);
      g.scale.setScalar(c.s * popS);
      g.rotation.y = c.ry + (reduced ? 0 : Math.sin(now * 0.0006 + u.phase) * 0.04);
      (u.mesh.material as MeshBasicMaterial).color.setScalar(c.b);
    });

    glow.material.opacity = reduced ? 0.3 : 0.3 + 0.45 * pop;
    glow.scale.setScalar(125 + 12 * pop);
    renderer.render(scene, camera);
  });

  return {
    goTo,
    setIndex,
    dispose() {
      renderer.setAnimationLoop(null);
      ro?.disconnect();
      window.removeEventListener("resize", ajustar);
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", endDrag);
      el.removeEventListener("pointercancel", endDrag);
      el.removeEventListener("wheel", onWheel);
      scene.traverse((obj) => {
        const m = obj as Mesh;
        m.geometry?.dispose();
        const mat = m.material as Material | Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
      renderer.dispose();
      el.remove();
    },
  };
}
