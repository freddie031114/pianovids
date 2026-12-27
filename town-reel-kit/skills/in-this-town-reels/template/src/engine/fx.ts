// Loose effects and ball flight. All deterministic in time.
import * as THREE from "three";
import { basic, rng, group, glow, clamp, V3, mat } from "./kit";

/** Parabolic shot from a release point to the rim, then either through the net or off the rim. */
export function shotPath(from: V3, rim: V3, p: number, made: boolean, missDir: V3 = [2.6, 0, 4]): THREE.Vector3 {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...rim);
  if (!made) b.z += 0.66, (b.y += 0.3);
  if (p <= 1) {
    const q = a.lerp(b, p);
    q.y += Math.sin(Math.PI * p) * 2.3;
    return q;
  }
  const k = p - 1;
  if (made) return new THREE.Vector3(b.x, Math.max(0.5, b.y - k * 9 - k * k * 6), b.z);
  return new THREE.Vector3(b.x + missDir[0] * k * 1.6, Math.max(0.5, b.y + k * 4.5 - k * k * 14), b.z + missDir[2] * k * 1.6);
}
/** A ball that drops and keeps bouncing lower. */
export function bounceY(t: number, h: number, period = 0.55, r = 0.5) {
  const n = Math.floor(t / period), k = (t % period) / period;
  return r + h * Math.pow(0.55, n) * 4 * k * (1 - k);
}

export class Streaks {
  root = new THREE.Group();
  private m: THREE.InstancedMesh;
  private seeds: number[][] = [];
  constructor(n = 500, color = "#a9c8ff", private box: V3 = [26, 16, 26]) {
    this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.75, 0.03), basic(color, { opacity: 0.5 }), n);
    const r = rng(21);
    for (let i = 0; i < n; i++) this.seeds.push([r(), r(), r(), 0.8 + r() * 0.4]);
    this.m.frustumCulled = false;
    this.root.add(this.m);
  }
  update(t: number, center: V3 = [0, 0, 0], amount = 1) {
    const d = new THREE.Object3D(), [w, h, l] = this.box;
    this.m.count = Math.floor(this.seeds.length * clamp(amount));
    for (let i = 0; i < this.m.count; i++) {
      const [a, b, c, s] = this.seeds[i];
      d.position.set(center[0] + (a - 0.5) * w, center[1] + h - ((b * h + t * 22 * s) % h), center[2] + (c - 0.5) * l);
      d.updateMatrix();
      this.m.setMatrixAt(i, d.matrix);
    }
    this.m.instanceMatrix.needsUpdate = true;
  }
}

export class Confetti {
  root = new THREE.Group();
  private bits: { m: THREE.Mesh; s: number[] }[] = [];
  constructor(n = 220) {
    const cols = ["#ff5f8f", "#ffd24a", "#4fd1ff", "#7dff9b", "#b58cff"], r = rng(33);
    const g = new THREE.PlaneGeometry(0.22, 0.34);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(g, basic(cols[i % 5], { side: THREE.DoubleSide }));
      this.bits.push({ m, s: [r(), r(), r(), r()] });
      this.root.add(m);
    }
  }
  update(t: number, center: V3 = [0, 0, 0], w = 18, h = 13) {
    for (const { m, s } of this.bits) {
      m.position.set(center[0] + (s[0] - 0.5) * w + Math.sin(t * 2 + s[3] * 9) * 0.5, center[1] + h - ((s[1] * h + t * (3 + s[3] * 3)) % h), center[2] + (s[2] - 0.5) * w * 0.7);
      m.rotation.set(t * 4 * s[3] + s[0] * 6, t * 3 * s[2], s[1] * 6);
    }
  }
}

export class Sparkles {
  root = new THREE.Group();
  private s: { sp: THREE.Sprite; k: number[] }[] = [];
  constructor(n: number, color: string) {
    const r = rng(9 + n);
    for (let i = 0; i < n; i++) {
      const sp = glow(this.root, 0.5, color, 0.95);
      this.s.push({ sp, k: [r(), r(), r(), r()] });
    }
  }
  /** Motes rising in a column around center. */
  update(t: number, center: V3, radius = 1.8, height = 6, size = 0.5) {
    for (const { sp, k } of this.s) {
      const life = (t * (0.35 + k[3] * 0.5) + k[1]) % 1;
      const a = k[0] * Math.PI * 2 + t * (k[2] - 0.5) * 3;
      sp.position.set(center[0] + Math.cos(a) * radius * (0.5 + k[2]), center[1] + life * height, center[2] + Math.sin(a) * radius * (0.5 + k[2]));
      const q = size * (0.5 + k[3]) * Math.sin(Math.PI * life);
      sp.scale.set(q, q, 1);
    }
  }
}

export function phone(parent: THREE.Object3D) {
  const g = group(parent);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.05, 0.1), mat("#14141c"));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.9), basic("#8fd4ff"));
  screen.position.z = 0.056;
  body.castShadow = true;
  g.add(body, screen);
  return g;
}
