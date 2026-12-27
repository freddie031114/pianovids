// Small helpers: deterministic random, easing, cached materials and rounded boxes, canvas textures.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const smoother = (t: number) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
export const backOut = (t: number) => { t = clamp(t); const s = 1.9, u = t - 1; return u * u * ((s + 1) * u + s) + 1; };
export const pulse = (t: number, dur: number) => (t < 0 || t > dur ? 0 : Math.sin((Math.PI * t) / dur));
export const step = (t: number, at: number, dur: number) => smooth((t - at) / dur);

export type V3 = [number, number, number];

const mats = new Map<string, THREE.Material>();
type MatOpts = { emissive?: string; ei?: number; side?: THREE.Side; opacity?: number; flatShading?: boolean };
export function mat(color: string, o: MatOpts = {}) {
  const key = "L" + color + JSON.stringify(o);
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) {
    m = new THREE.MeshLambertMaterial({
      color, emissive: o.emissive ?? "#000000", emissiveIntensity: o.ei ?? 1,
      side: o.side ?? THREE.FrontSide, transparent: o.opacity !== undefined, opacity: o.opacity ?? 1,
    });
    if (o.flatShading) (m as any).flatShading = true;
    mats.set(key, m);
  }
  return m;
}
export function basic(color: string, o: { opacity?: number; side?: THREE.Side; fog?: boolean; add?: boolean } = {}) {
  const key = "B" + color + JSON.stringify(o);
  let m = mats.get(key) as THREE.MeshBasicMaterial | undefined;
  if (!m) {
    m = new THREE.MeshBasicMaterial({
      color, side: o.side ?? THREE.FrontSide, fog: o.fog ?? true,
      transparent: o.opacity !== undefined || !!o.add, opacity: o.opacity ?? 1,
      blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !(o.opacity !== undefined || o.add),
    });
    mats.set(key, m);
  }
  return m;
}

const geos = new Map<string, THREE.BufferGeometry>();
export function rgeo(w: number, h: number, d: number, r: number) {
  const rr = Math.max(0.001, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
  const key = `${w},${h},${d},${rr}`;
  let g = geos.get(key);
  if (!g) { g = new RoundedBoxGeometry(w, h, d, 3, rr); geos.set(key, g); }
  return g;
}
const place = (parent: THREE.Object3D | null, m: THREE.Mesh, x: number, y: number, z: number, shadow: boolean) => {
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent?.add(m);
  return m;
};
export function box(parent: THREE.Object3D | null, w: number, h: number, d: number, m: THREE.Material | string, x = 0, y = 0, z = 0, r = 0.08, shadow = true) {
  return place(parent, new THREE.Mesh(rgeo(w, h, d, r), typeof m === "string" ? mat(m) : m), x, y, z, shadow);
}
export function cyl(parent: THREE.Object3D | null, rt: number, rb: number, h: number, m: THREE.Material | string, x = 0, y = 0, z = 0, seg = 20, shadow = true) {
  const key = `c${rt},${rb},${h},${seg}`;
  let g = geos.get(key);
  if (!g) { g = new THREE.CylinderGeometry(rt, rb, h, seg); geos.set(key, g); }
  return place(parent, new THREE.Mesh(g, typeof m === "string" ? mat(m) : m), x, y, z, shadow);
}
export function ball(parent: THREE.Object3D | null, r: number, m: THREE.Material | string, x = 0, y = 0, z = 0, seg = 20, shadow = true) {
  const key = `s${r},${seg}`;
  let g = geos.get(key);
  if (!g) { g = new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.7)); geos.set(key, g); }
  return place(parent, new THREE.Mesh(g, typeof m === "string" ? mat(m) : m), x, y, z, shadow);
}
export function cone(parent: THREE.Object3D | null, r: number, h: number, m: THREE.Material | string, x = 0, y = 0, z = 0, seg = 16, shadow = true) {
  const key = `k${r},${h},${seg}`;
  let g = geos.get(key);
  if (!g) { g = new THREE.ConeGeometry(r, h, seg); geos.set(key, g); }
  return place(parent, new THREE.Mesh(g, typeof m === "string" ? mat(m) : m), x, y, z, shadow);
}
export function group(parent: THREE.Object3D | null, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent?.add(g);
  return g;
}

export function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
}
export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = canvas(w, h);
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export function plane(parent: THREE.Object3D | null, w: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  me.position.set(x, y, z);
  parent?.add(me);
  return me;
}

export const FONT = "Nunito";

/** A camera-facing text sticker. height is the world height of one line. */
const texts = new Map<string, THREE.SpriteMaterial>();
export function textSprite(text: string, height: number, color = "#ffffff", stroke = "#111111", bg?: string) {
  const key = `${text}|${color}|${stroke}|${bg}`;
  let m = texts.get(key);
  let aspect: number;
  if (!m) {
    const px = 128;
    const probe = canvas(4, 4).getContext("2d")!;
    probe.font = `900 ${px}px ${FONT}`;
    const w = Math.ceil(probe.measureText(text).width + px * 0.6);
    const h = Math.ceil(px * 1.45);
    const tex = canvasTex(w, h, (g) => {
      g.font = `900 ${px}px ${FONT}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      if (bg) {
        g.fillStyle = bg;
        g.beginPath();
        g.roundRect(6, 6, w - 12, h - 12, h * 0.36);
        g.fill();
      }
      g.lineJoin = "round";
      g.lineWidth = px * 0.2;
      g.strokeStyle = stroke;
      g.strokeText(text, w / 2, h / 2 + px * 0.04);
      g.fillStyle = color;
      g.fillText(text, w / 2, h / 2 + px * 0.04);
    });
    m = new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, fog: false });
    m.userData.aspect = w / h;
    texts.set(key, m);
  }
  aspect = m.userData.aspect;
  const s = new THREE.Sprite(m);
  s.renderOrder = 20;
  s.scale.set(height * aspect, height, 1);
  s.userData.base = [height * aspect, height];
  return s;
}
export function popScale(s: THREE.Sprite, k: number) {
  const [w, h] = s.userData.base;
  s.scale.set(w * k, h * k, 1);
}

/** Soft radial glow (moon, lamps, aura). */
let glowTex: THREE.CanvasTexture | undefined;
export function glow(parent: THREE.Object3D | null, size: number, color: string, opacity = 0.8) {
  if (!glowTex)
    glowTex = canvasTex(256, 256, (g) => {
      const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      r.addColorStop(0, "rgba(255,255,255,1)");
      r.addColorStop(0.35, "rgba(255,255,255,0.45)");
      r.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = r;
      g.fillRect(0, 0, 256, 256);
    });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.set(size, size, 1);
  parent?.add(s);
  return s;
}
