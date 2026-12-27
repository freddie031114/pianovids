// Places: sky and light presets, basketball court, party room, street, houses, trees, fire truck.
import * as THREE from "three";
import { box, cyl, ball, cone, plane, group, mat, basic, canvas, canvasTex, rng, glow, textSprite } from "./kit";

export type EnvName = "night" | "golden" | "day" | "party" | "moon" | "diner" | "storm";
type Env = { top: string; bottom: string; fog: [number, number]; hemiSky: string; hemiGround: string; hemi: number; sun: string; sunI: number; dir: [number, number, number]; stars: number; rim: string; rimI: number };

export const ENVS: Record<EnvName, Env> = {
  night:  { top: "#1f2d5c", bottom: "#41538a", fog: [45, 190], hemiSky: "#d3d9ff", hemiGround: "#5a4e62", hemi: 1.85, sun: "#fff0e2", sunI: 2.25, dir: [5, 10, 12], stars: 1, rim: "#8aa2ff", rimI: 0.8 },
  golden: { top: "#f08a5d", bottom: "#ffd9a0", fog: [45, 200], hemiSky: "#ffe3c2", hemiGround: "#8a5a48", hemi: 1.55, sun: "#ffd39a", sunI: 2.1, dir: [-9, 8, 8], stars: 0, rim: "#ff9d5c", rimI: 0.8 },
  day:    { top: "#4aa8f0", bottom: "#c8ecff", fog: [70, 260], hemiSky: "#ffffff", hemiGround: "#7d8a66", hemi: 1.75, sun: "#fff3d6", sunI: 2.0, dir: [7, 14, 9], stars: 0, rim: "#ffffff", rimI: 0.35 },
  party:  { top: "#241a3e", bottom: "#3b2a5e", fog: [40, 90], hemiSky: "#d9c2ff", hemiGround: "#3a2a4a", hemi: 1.5, sun: "#fff0ff", sunI: 1.3, dir: [3, 10, 9], stars: 0, rim: "#ff5fc8", rimI: 0.9 },
  diner:  { top: "#f3d9b1", bottom: "#f7e8cf", fog: [60, 140], hemiSky: "#fff4e0", hemiGround: "#a07060", hemi: 1.7, sun: "#ffffff", sunI: 1.3, dir: [-4, 10, 9], stars: 0, rim: "#ffd7a8", rimI: 0.4 },
  moon:   { top: "#0c1234", bottom: "#27356b", fog: [70, 320], hemiSky: "#c6ccff", hemiGround: "#4c3f55", hemi: 1.6, sun: "#ffedd0", sunI: 2.15, dir: [-5, 9, 12], stars: 1, rim: "#8fa6ff", rimI: 1.0 },
  storm:  { top: "#2a2140", bottom: "#ff9d3c", fog: [60, 260], hemiSky: "#ffe7b0", hemiGround: "#4a3050", hemi: 1.6, sun: "#ffd36b", sunI: 2.0, dir: [2, 12, 9], stars: 0, rim: "#ffcf4a", rimI: 1.2 },
};

export class Atmosphere {
  root = new THREE.Group();
  private sky: THREE.Mesh;
  private stars: THREE.Points;
  private skyTex = new Map<string, THREE.CanvasTexture>();
  hemi = new THREE.HemisphereLight();
  sun = new THREE.DirectionalLight();
  rim = new THREE.DirectionalLight();

  constructor() {
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 20), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false }));
    this.sky.renderOrder = -10;
    const r = rng(7), pts: number[] = [];
    for (let i = 0; i < 900; i++) {
      const a = r() * Math.PI * 2, y = 0.03 + Math.pow(r(), 1.4) * 0.97, q = Math.sqrt(1 - y * y);
      pts.push(Math.cos(a) * q * 560, y * 560, Math.sin(a) * q * 560);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const dot = canvasTex(32, 32, (c) => { c.fillStyle = "#fff"; c.beginPath(); c.arc(16, 16, 14, 0, 7); c.fill(); });
    this.stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 5, sizeAttenuation: false, map: dot, transparent: true, fog: false, depthWrite: false }));
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1536, 1536);
    Object.assign(this.sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60 });
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.055;
    this.sun.shadow.radius = 4;
    this.root.add(this.sky, this.stars, this.hemi, this.sun, this.sun.target, this.rim);
  }

  apply(name: EnvName, scene: THREE.Scene, focus: THREE.Vector3, camera: THREE.Vector3) {
    const e = ENVS[name];
    let t = this.skyTex.get(name);
    if (!t) {
      t = canvasTex(4, 512, (c) => {
        const gr = c.createLinearGradient(0, 0, 0, 256);
        gr.addColorStop(0, e.top);
        gr.addColorStop(1, e.bottom);
        c.fillStyle = gr; c.fillRect(0, 0, 4, 256);
        c.fillStyle = e.bottom; c.fillRect(0, 256, 4, 256);
      });
      this.skyTex.set(name, t);
    }
    const m = this.sky.material as THREE.MeshBasicMaterial;
    if (m.map !== t) { m.map = t; m.needsUpdate = true; }
    this.stars.visible = e.stars > 0;
    scene.fog = scene.fog ?? new THREE.Fog("#000000", 1, 100);
    const f = scene.fog as THREE.Fog;
    f.color.set(e.bottom); f.near = e.fog[0]; f.far = e.fog[1];
    this.hemi.color.set(e.hemiSky); this.hemi.groundColor.set(e.hemiGround); this.hemi.intensity = e.hemi;
    this.sun.color.set(e.sun); this.sun.intensity = e.sunI;
    // The key light travels with the camera, so faces are lit from every angle.
    const toCam = camera.clone().sub(focus).setY(0).normalize();
    const right = new THREE.Vector3(toCam.z, 0, -toCam.x);
    this.sun.position.copy(focus).addScaledVector(right, e.dir[0]).addScaledVector(toCam, e.dir[2]);
    this.sun.position.y += e.dir[1];
    this.sun.target.position.copy(focus);
    this.rim.color.set(e.rim); this.rim.intensity = e.rimI;
    this.rim.position.copy(right).multiplyScalar(-6).addScaledVector(toCam, -10);
    this.rim.position.y = 5;
  }
}

/** Ground plane painted on a canvas. size in world units. */
function painted(parent: THREE.Object3D, size: number, px: number, draw: (g: CanvasRenderingContext2D, u: (x: number) => number, s: number) => void, y = 0) {
  const t = canvasTex(px, px, (g) => draw(g, (x) => ((x + size / 2) / size) * px, px / size));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshLambertMaterial({ map: t }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function tree(parent: THREE.Object3D, x: number, z: number, s = 1, leaf = "#2f6b4f") {
  const g = group(parent, x, 0, z);
  g.scale.setScalar(s);
  cyl(g, 0.3, 0.42, 2.4, "#6a4332", 0, 1.2, 0, 8);
  ball(g, 1.5, mat(leaf, { flatShading: true }), 0, 3.4, 0, 9);
  ball(g, 1.05, mat(leaf, { flatShading: true }), 0.75, 4.2, 0.2, 8);
  ball(g, 0.95, mat(leaf, { flatShading: true }), -0.8, 4.0, -0.2, 8);
  return g;
}

export type House = { g: THREE.Group; windows: THREE.Mesh[]; lit: THREE.Material; dark: THREE.Material };
export function house(parent: THREE.Object3D, x: number, z: number, o: { w?: number; h?: number; d?: number; wall?: string; roof?: string; ry?: number; flat?: boolean; sign?: string; glowColor?: string } = {}): House {
  const { w = 8, h = 6, d = 6, wall = "#7a5c8e", roof = "#4a3a62", ry = 0, flat, sign, glowColor = "#ffdd8a" } = o;
  const g = group(parent, x, 0, z);
  g.rotation.y = ry;
  box(g, w, h, d, wall, 0, h / 2, 0, 0.18);
  if (flat) box(g, w + 0.7, 0.55, d + 0.7, roof, 0, h + 0.2, 0, 0.14);
  else {
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2 - 0.55, 0); shape.lineTo(0, h * 0.48); shape.lineTo(w / 2 + 0.55, 0); shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: d + 0.7, bevelEnabled: false });
    const r = new THREE.Mesh(geo, mat(roof));
    r.position.set(0, h, -(d + 0.7) / 2); r.castShadow = true; g.add(r);
    box(g, 0.8, 1.8, 0.8, "#8a4a44", w * 0.26, h + h * 0.34, -d * 0.15);
  }
  const lit = basic(glowColor), dark = mat("#26304e"), windows: THREE.Mesh[] = [];
  const cols = w >= 7 ? [-w * 0.3, w * 0.3] : [0];
  const rows = h >= 5.5 ? [h * 0.74, h * 0.3] : [h * 0.55];
  for (const y of rows)
    for (const wx of cols) {
      box(g, 1.5, 1.5, 0.16, "#efe7d8", wx, y, d / 2 + 0.02, 0.04, false);
      const win = plane(g, 1.22, 1.22, lit, wx, y, d / 2 + 0.11);
      windows.push(win);
      box(g, 0.1, 1.24, 0.05, "#efe7d8", wx, y, d / 2 + 0.13, 0.01, false);
      box(g, 1.24, 0.1, 0.05, "#efe7d8", wx, y, d / 2 + 0.13, 0.01, false);
    }
  if (w >= 7) { box(g, 1.7, 2.9, 0.2, "#c96a4a", 0, 1.45, d / 2 + 0.03, 0.08, false); ball(g, 0.13, "#f2c14e", 0.5, 1.4, d / 2 + 0.2, 10, false); }
  if (sign) {
    const t = canvasTex(512, 112, (c) => {
      c.fillStyle = "#1d1830"; c.fillRect(0, 0, 512, 112);
      c.fillStyle = "#ffffff"; c.font = "900 70px Nunito"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(sign, 256, 60);
    });
    plane(g, Math.min(w - 0.6, 5), Math.min(w - 0.6, 5) * 0.22, new THREE.MeshBasicMaterial({ map: t }), 0, h - 0.75, d / 2 + 0.2);
  }
  return { g, windows, lit, dark };
}

export type Lamp = { g: THREE.Group; bulb: THREE.Mesh; halo: THREE.Sprite; pool: THREE.Mesh };
export function lamp(parent: THREE.Object3D, x: number, z: number): Lamp {
  const g = group(parent, x, 0, z);
  cyl(g, 0.13, 0.18, 7, "#2d3148", 0, 3.5, 0, 10);
  box(g, 1.2, 0.14, 0.14, "#2d3148", -0.5, 6.95, 0, 0.04);
  const bulb = box(g, 0.6, 0.3, 0.5, basic("#ffe2a0"), -1.0, 6.78, 0, 0.1, false);
  const halo = glow(g, 3.2, "#ffd37a", 0.75);
  halo.position.set(-1.0, 6.7, 0);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(2.6, 28), new THREE.MeshBasicMaterial({ color: "#ffd37a", transparent: true, opacity: 0.16, depthWrite: false }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(-1.0, 0.04, 0); g.add(pool);
  return { g, bulb, halo, pool };
}
export function lampColor(l: Lamp, c: string) {
  l.bulb.material = basic(c);
  (l.halo.material as THREE.SpriteMaterial).color.set(c);
  (l.pool.material as THREE.MeshBasicMaterial).color.set(c);
}

export function hoop(parent: THREE.Object3D, x: number, z: number) {
  const g = group(parent, x, 0, z);
  cyl(g, 0.17, 0.2, 7.6, "#22263a", 0, 3.8, -0.9, 10);
  box(g, 0.2, 0.2, 0.9, "#22263a", 0, 7.5, -0.5, 0.04);
  box(g, 3.7, 2.45, 0.16, "#eef1ff", 0, 8.1, 0, 0.07);
  const t = canvasTex(256, 170, (c) => {
    c.strokeStyle = "#d8473c"; c.lineWidth = 10; c.strokeRect(78, 62, 100, 74);
    c.strokeStyle = "#3f57a8"; c.lineWidth = 12; c.strokeRect(6, 6, 244, 158);
  });
  plane(g, 3.6, 2.38, new THREE.MeshBasicMaterial({ map: t, transparent: true, color: "#d8dcf0" }), 0, 8.1, 0.1);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.065, 10, 32), mat("#ff6a3d", { emissive: "#5a1d0a" }));
  rim.rotation.x = Math.PI / 2; rim.position.set(0, 7.25, 0.8); g.add(rim);
  const net = group(g, 0, 7.25, 0.8);
  const p: number[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, b = ((i + 1.5) / 12) * Math.PI * 2, c = ((i - 1.5) / 12) * Math.PI * 2;
    p.push(Math.cos(a) * 0.64, 0, Math.sin(a) * 0.64, Math.cos(b) * 0.4, -0.95, Math.sin(b) * 0.4);
    p.push(Math.cos(a) * 0.64, 0, Math.sin(a) * 0.64, Math.cos(c) * 0.4, -0.95, Math.sin(c) * 0.4);
  }
  const ng = new THREE.BufferGeometry();
  ng.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  net.add(new THREE.LineSegments(ng, new THREE.LineBasicMaterial({ color: "#f4f6ff" })));
  return { g, net, rimPos: new THREE.Vector3(x, 7.25, z + 0.8) };
}

export function basketball(parent: THREE.Object3D, r = 0.52) {
  const t = canvasTex(512, 256, (g) => {
    g.fillStyle = "#e9822e"; g.fillRect(0, 0, 512, 256);
    g.strokeStyle = "#2a1a12"; g.lineWidth = 7;
    for (const x of [0, 128, 256, 384, 512]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
    g.beginPath(); g.moveTo(0, 128); g.lineTo(512, 128); g.stroke();
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), new THREE.MeshLambertMaterial({ map: t }));
  m.castShadow = true;
  parent.add(m);
  return m;
}

export function court(root: THREE.Group) {
  painted(root, 100, 2048, (g, u, s) => {
    g.fillStyle = "#2f5141"; g.fillRect(0, 0, 2048, 2048);
    const rect = (x0: number, z0: number, x1: number, z1: number, c: string) => { g.fillStyle = c; g.fillRect(u(x0), u(z0), u(x1) - u(x0), u(z1) - u(z0)); };
    rect(-15, -10, 15, 24, "#59627d");
    rect(-4, -9, 4, 2.6, "#8b4b4c");
    g.strokeStyle = "#e9ecf7"; g.lineWidth = 0.17 * s;
    const line = (x0: number, z0: number, x1: number, z1: number) => { g.beginPath(); g.moveTo(u(x0), u(z0)); g.lineTo(u(x1), u(z1)); g.stroke(); };
    const arc = (x: number, z: number, r: number, a0: number, a1: number) => { g.beginPath(); g.arc(u(x), u(z), r * s, a0, a1); g.stroke(); };
    g.strokeRect(u(-13.5), u(-9), u(13.5) - u(-13.5), u(22) - u(-9));
    g.strokeRect(u(-4), u(-9), u(4) - u(-4), u(2.6) - u(-9));
    arc(0, 2.6, 4, 0, Math.PI);
    arc(0, -6.2, 11, 0.06, Math.PI - 0.06);
    line(-11, -9, -11, -5.5); line(11, -9, 11, -5.5);
    g.fillStyle = "#e9c57e"; g.beginPath(); g.arc(u(0), u(15), 4.4 * s, 0, 7); g.fill();
    line(-13.5, 15, 13.5, 15); arc(0, 15, 4.4, 0, 7);
  });
  const h = hoop(root, 0, -8);
  for (let x = -18; x <= 18; x += 3) cyl(root, 0.09, 0.09, 3.2, "#3a4058", x, 1.6, -12, 8, false);
  for (const y of [3.1, 1.7]) box(root, 36, 0.12, 0.12, "#3a4058", 0, y, -12, 0.03, false);
  const r = rng(11);
  for (let i = 0; i < 14; i++) tree(root, -30 + i * 4.6 + r() * 2, -17 - r() * 5, 0.9 + r() * 0.5);
  house(root, -17, -30, { w: 9, h: 7, wall: "#8a5a4e", roof: "#4d3242" });
  house(root, 3, -36, { w: 8, h: 8, wall: "#6a5b96", roof: "#3c325e" });
  house(root, 20, -29, { w: 9, h: 6, wall: "#4f7a86", roof: "#2f4657" });
  const bench = group(root, 3.5, 0, -2.4);
  bench.rotation.y = -0.5;
  box(bench, 3.4, 0.22, 1.0, "#9a6a45", 0, 1.05, 0, 0.07);
  box(bench, 3.4, 0.7, 0.16, "#9a6a45", 0, 1.8, -0.5, 0.06);
  for (const x of [-1.4, 1.4]) box(bench, 0.18, 1.0, 0.9, "#2d3148", x, 0.5, 0, 0.04);
  return { hoop: h, bench };
}

export function fireTruck(parent: THREE.Object3D) {
  const g = group(parent);
  const red = "#d8362f";
  box(g, 6.2, 2.4, 3.0, red, -1.0, 2.0, 0, 0.3);
  box(g, 3.0, 3.0, 3.0, red, 3.6, 2.3, 0, 0.42);
  box(g, 2.0, 1.05, 3.06, basic("#bfe6ff"), 4.05, 3.0, 0, 0.16, false);
  box(g, 9.4, 0.3, 3.1, "#f4f1ea", 0.5, 1.75, 0, 0.06);
  for (const x of [-2.9, -0.2, 3.7]) for (const z of [-1.45, 1.45]) {
    const w = cyl(g, 0.82, 0.82, 0.5, "#17171d", x, 0.82, z, 20); w.rotation.x = Math.PI / 2;
    const hub = cyl(g, 0.34, 0.34, 0.54, "#c9ccd8", x, 0.82, z, 16, false); hub.rotation.x = Math.PI / 2;
  }
  for (const z of [-0.75, 0.75]) box(g, 6.4, 0.14, 0.14, "#d9dce8", -1.0, 3.55, z, 0.03);
  for (let x = -4; x <= 2; x += 0.6) box(g, 0.1, 0.08, 1.5, "#d9dce8", x, 3.55, 0, 0.02, false);
  const lights = [box(g, 0.6, 0.35, 0.8, basic("#ff4b3a"), 3.1, 3.98, -0.6, 0.1, false), box(g, 0.6, 0.35, 0.8, basic("#5aa9ff"), 3.1, 3.98, 0.6, 0.1, false)];
  const halos = [glow(g, 4.5, "#ff4b3a", 0.8), glow(g, 4.5, "#5aa9ff", 0.8)];
  halos[0].position.set(3.1, 4.1, -0.6); halos[1].position.set(3.1, 4.1, 0.6);
  const flash = (t: number) => {
    const a = Math.floor(t * 7) % 2;
    lights[0].visible = halos[0].visible = a === 0;
    lights[1].visible = halos[1].visible = a === 1;
  };
  return { g, flash };
}

export function partyRoom(root: THREE.Group) {
  const floor: THREE.Mesh[] = [];
  const cols = ["#ff6ec7", "#4fe3ff", "#ffe25a", "#7dff9b", "#b58cff"];
  for (let i = -5; i <= 5; i++)
    for (let j = -5; j <= 4; j++) floor.push(box(root, 2.35, 0.2, 2.35, mat(cols[(i + j * 2 + 40) % 5]), i * 2.4, -0.1, j * 2.4, 0.05, false));
  box(root, 32, 18, 0.5, "#3a2a5a", 0, 9, -12.5, 0.02, false);
  for (const x of [-13.5, 13.5]) box(root, 0.5, 18, 28, "#33264f", x, 9, 0, 0.02, false);
  const bunting = ["#ff5f8f", "#ffd24a", "#4fd1ff", "#7dff9b"];
  for (let i = 0; i < 26; i++) {
    const x = -12.5 + i;
    const c = cone(root, 0.42, 0.85, basic(bunting[i % 4]), x, 9.3 - Math.sin((i / 25) * Math.PI) * 0.9, -11.9, 3, false);
    c.rotation.z = Math.PI;
  }
  const bulbs: THREE.Mesh[] = [];
  for (let i = 0; i < 19; i++) bulbs.push(ball(root, 0.2, basic("#fff6d0"), -11.7 + i * 1.3, 11.2 - Math.sin((i / 18) * Math.PI) * 1.1, -10.5, 10, false));
  const disco = group(root, 0, 10.2, -5);
  const geo = new THREE.IcosahedronGeometry(1.5, 2).toNonIndexed();
  const n = geo.attributes.position.count, col = new Float32Array(n * 3), r = rng(5);
  for (let i = 0; i < n; i += 3) { const v = r() > 0.42 ? 1 : 0.18 + r() * 0.3; for (let k = 0; k < 9; k++) col[i * 3 + k] = v; }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const mirror = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true }));
  disco.add(mirror);
  cyl(disco, 0.05, 0.05, 6, "#999", 0, 4.4, 0, 6, false);
  glow(disco, 6.5, "#ffffff", 0.35);
  const spots = ["#ff3fa4", "#3fd0ff", "#ffd23f"].map((c, i) => { const s = glow(root, 9, c, 0.33); s.position.set((i - 1) * 8, 7, -10); return s; });
  const animate = (t: number) => {
    mirror.rotation.y = t * 1.4;
    const beat = Math.floor(t * 2.07);
    floor.forEach((m, i) => (m.material = mat(cols[(i + beat) % 5], { emissive: cols[(i + beat) % 5], ei: (i + beat) % 3 === 0 ? 0.35 : 0.05 })));
    spots.forEach((s, i) => (s.position.x = Math.sin(t * 1.7 + i * 2.1) * 9));
  };
  return { animate };
}

export function diner(root: THREE.Group) {
  painted(root, 40, 1024, (g, u, s) => {
    for (let i = -20; i < 20; i += 2) for (let j = -20; j < 20; j += 2) { g.fillStyle = (i + j) % 4 === 0 ? "#f3efe6" : "#c4524c"; g.fillRect(u(i), u(j), 2 * s + 1, 2 * s + 1); }
  });
  box(root, 30, 16, 0.5, "#e8c99a", 0, 8, -8.5, 0.02, false);
  box(root, 30, 2.6, 0.3, "#7a3f3c", 0, 1.3, -8.1, 0.05, false);
  for (const x of [-6, 6]) { box(root, 5.4, 4.2, 0.2, "#f7f3ea", x, 6.6, -8.15, 0.05, false); plane(root, 4.9, 3.7, basic("#9fd6ff"), x, 6.6, -8.0); }
  const table = group(root, 0, 0, 0.6);
  cyl(table, 1.5, 1.5, 0.18, "#f7f3ea", 0, 2.1, 0, 32);
  cyl(table, 0.16, 0.16, 2.0, "#888ea0", 0, 1.05, 0, 10);
  const plate = group(table, 0.3, 2.25, 0.2);
  cyl(plate, 0.62, 0.55, 0.08, "#ffffff", 0, 0, 0, 24);
  ball(plate, 0.34, "#d99a4e", 0, 0.14, 0, 14).scale.y = 0.55;
  cyl(plate, 0.36, 0.36, 0.09, "#6b3a22", 0, 0.29, 0, 16);
  ball(plate, 0.35, "#e2a655", 0, 0.42, 0, 14).scale.y = 0.6;
  return { table, plate };
}

export function street(root: THREE.Group, o: { seed?: number } = {}) {
  painted(root, 140, 2048, (g, u, s) => {
    g.fillStyle = "#3c6b48"; g.fillRect(0, 0, 2048, 2048);
    const rect = (x0: number, z0: number, x1: number, z1: number, c: string) => { g.fillStyle = c; g.fillRect(u(x0), u(z0), (x1 - x0) * s, (z1 - z0) * s); };
    rect(-70, -7, 70, 13, "#b9bccb");
    for (let x = -70; x < 70; x += 2.5) rect(x, -7, x + 0.12, -3.6, "#9ea1b2");
    for (let x = -70; x < 70; x += 2.5) rect(x, 9.6, x + 0.12, 13, "#9ea1b2");
    rect(-70, -3.6, 70, 9.6, "#4a4e63");
    for (let x = -70; x < 70; x += 5) rect(x, 2.8, x + 2.6, 3.2, "#e8d98a");
  });
  const palette: [string, string][] = [["#c9705a", "#6e3b4a"], ["#7d68b4", "#453a70"], ["#4f93a0", "#2f5566"], ["#d7a24e", "#8a5535"], ["#8aa85a", "#4d6338"]];
  const houses: House[] = [];
  const r = rng(o.seed ?? 3);
  [-33, -22, -11, 11, 22, 33].forEach((x, i) => {
    const [wall, roof] = palette[i % 5];
    houses.push(house(root, x + r() * 1.5 - 0.7, -13 - r() * 1.5, { w: 8, h: 5.8 + r() * 1.4, wall, roof }));
  });
  const lamps = [-16, -5.5, 6.5, 17].map((x) => lamp(root, x, -4.6));
  for (let i = 0; i < 12; i++) tree(root, -46 + i * 8.4, -23 - r() * 7, 1.1 + r() * 0.6);
  return { houses, lamps };
}
