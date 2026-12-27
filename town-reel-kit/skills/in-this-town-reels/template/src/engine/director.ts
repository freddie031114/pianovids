// Turns a shot list into a posed scene for any frame. Shot lists are plain data plus run() functions,
// so tools can read cue points from them without a browser.
import * as THREE from "three";
import { Atmosphere, EnvName } from "./sets";
import { Char } from "./rig";
import { clamp, smoother, smooth, V3, textSprite, popScale, backOut, pulse } from "./kit";

export const FPS = 30;

export type Word = { l: number; w: string; s: number; e: number; chant?: boolean; beat?: boolean };
export type Data = { dur: number; words: Word[] };

export class Times {
  constructor(public data: Data) {}
  private line(l: number) {
    const w = this.data.words.filter((x) => x.l === l);
    if (!w.length) throw new Error(`no words for line ${l}`);
    return w;
  }
  /** Start of word i on line l (negative counts from the end). */
  s(l: number, i = 0) { const w = this.line(l); return w[i < 0 ? w.length + i : i].s; }
  e(l: number, i = -1) { const w = this.line(l); return w[i < 0 ? w.length + i : i].e; }
  /** Start time of each chant shout on line l. */
  beats(l: number) { return this.line(l).filter((x) => x.beat).map((x) => x.s); }
  /** Seconds since the last chant shout on line l (large before the first), for one move per shout. */
  since(l: number, t: number) { return this.beats(l).reduce((d, b) => (t >= b - 1e-4 ? t - b : d), 99); }
  get dur() { return this.data.dur; }
}

export type Cam = { p: V3; t: V3; fov?: number };
export type Sfx = [name: string, offset?: number, gain?: number];
export type Fx = { flash?: number; shake?: number; sat?: number; bright?: number; tint?: string; lines?: boolean; vignette?: number; hideCaptions?: boolean };
export type Ctx = { t: number; lt: number; u: number; len: number; stage: StageBase };
export type Shot<S extends StageBase = StageBase> = {
  at: number; set: string; env: EnvName; cam: Cam; to?: Cam; ease?: "linear" | "smooth" | "out";
  focus?: V3; run?: (c: Ctx, s: S) => void; sfx?: Sfx[]; fx?: Fx;
};
export type StageBase = {
  sets: Record<string, THREE.Object3D>;
  cast: Char[];
  stickers: Stickers;
  /** hide loose props before a shot poses them */
  clear?: () => void;
  /** runs after the camera is placed (billboards) */
  after?: (c: Ctx, camera: THREE.PerspectiveCamera) => void;
};
export type VideoDef<S extends StageBase = StageBase> = {
  id: string; data: Data;
  build: (root: THREE.Group) => S;
  shots: (w: Times) => Shot<S>[];
};

export class Stickers {
  root = new THREE.Group();
  private pool = new Map<string, THREE.Sprite>();
  /** The camera this frame, set by the director, for labels pinned to the screen. */
  view?: { p: THREE.Vector3; look: THREE.Vector3; fov: number };
  /** Like show(), but at a fixed place on screen whatever the camera does: y from the top (0 to 1), height as a share of the frame. */
  pin(key: string, text: string, y: number, height: number, age: number, color = "#ffffff", stroke = "#111111", bg?: string) {
    if (age < 0 || !this.view) return;
    const { p, look, fov } = this.view, d = 6, half = Math.tan((fov * Math.PI) / 360) * d;
    const ahead = look.clone().sub(p).normalize();
    const up = ahead.clone().cross(new THREE.Vector3(0, 1, 0)).normalize().cross(ahead);
    const pos = p.clone().addScaledVector(ahead, d).addScaledVector(up, half * (1 - 2 * y));
    const s = this.show(key, text, pos, height * 2 * half, age, color, stroke, bg)!;
    const [bw, bh] = s.userData.base, k = (height * 2 * half) / bh;
    s.userData.base = [bw * k, bh * k];
    popScale(s, age < 0.22 ? Math.max(0.05, backOut(age / 0.22)) : 1);
  }
  hide() { this.pool.forEach((s) => (s.visible = false)); }
  /** Show a sticker this frame. age drives the pop-in; negative age hides it. */
  show(key: string, text: string, pos: V3 | THREE.Vector3, height: number, age: number, color = "#ffffff", stroke = "#111111", bg?: string) {
    if (age < 0) return;
    const id = key + "|" + text + color + (bg ?? "");
    let s = this.pool.get(id);
    if (!s) { s = textSprite(text, height, color, stroke, bg); this.pool.set(id, s); this.root.add(s); }
    s.visible = true;
    if (Array.isArray(pos)) s.position.set(...pos); else s.position.copy(pos);
    popScale(s, age < 0.22 ? Math.max(0.05, backOut(age / 0.22)) : 1);
    return s;
  }
}

export class Director<S extends StageBase> {
  root = new THREE.Group();
  stage: S;
  shots: Shot<S>[];
  times: Times;
  atmos = new Atmosphere();
  private beats: number[];

  constructor(public video: VideoDef<S>, private scene: THREE.Scene) {
    this.times = new Times(video.data);
    this.stage = video.build(this.root);
    this.root.add(this.atmos.root, this.stage.stickers.root);
    this.shots = video.shots(this.times).slice().sort((a, b) => a.at - b.at);
    this.beats = video.data.words.filter((w) => w.beat).map((w) => w.s);
  }

  shotAt(t: number) {
    let i = 0;
    while (i + 1 < this.shots.length && this.shots[i + 1].at <= t + 1e-4) i++;
    return i;
  }

  update(frame: number, camera: THREE.PerspectiveCamera) {
    const t = frame / FPS;
    const i = this.shotAt(t);
    const shot = this.shots[i];
    const end = i + 1 < this.shots.length ? this.shots[i + 1].at : this.times.dur;
    const len = Math.max(0.05, end - shot.at);
    const lt = Math.max(0, t - shot.at);
    const ctx: Ctx = { t, lt, len, u: clamp(lt / len), stage: this.stage };

    this.stage.cast.forEach((c) => c.reset());
    this.stage.stickers.hide();
    this.stage.clear?.();
    for (const k in this.stage.sets) this.stage.sets[k].visible = k === shot.set;
    const to = shot.to ?? shot.cam;
    const k = (shot.ease === "linear" ? (x: number) => x : shot.ease === "out" ? (x: number) => 1 - Math.pow(1 - x, 3) : smoother)(ctx.u);
    const p = new THREE.Vector3(...shot.cam.p).lerp(new THREE.Vector3(...to.p), k);
    const look = new THREE.Vector3(...shot.cam.t).lerp(new THREE.Vector3(...to.t), k);
    let fov = (shot.cam.fov ?? 40) + ((to.fov ?? shot.cam.fov ?? 40) - (shot.cam.fov ?? 40)) * k;
    // never fully still: a slow creep on holds
    if (!shot.to) p.lerp(look, 0.035 * smooth(ctx.u));
    // punch in on every chant shout, and a small settle on every cut
    for (const b of this.beats) if (t >= b && t < b + 0.3) fov *= 1 - 0.13 * pulse(t - b, 0.3);
    if (lt < 0.14 && i > 0) fov *= 1 - 0.04 * (1 - lt / 0.14);
    const shake = shot.fx?.shake ?? 0;
    if (shake) {
      p.x += Math.sin(t * 61) * shake * 0.6; p.y += Math.sin(t * 47 + 2) * shake;
      look.x += Math.sin(t * 53 + 1) * shake * 0.4;
    }
    this.atmos.apply(shot.env, this.scene, new THREE.Vector3(...(shot.focus ?? [look.x, 0, look.z])), p);
    this.stage.stickers.view = { p, look, fov };
    shot.run?.(ctx, this.stage);
    camera.position.copy(p);
    camera.fov = fov;
    camera.near = 0.3;
    camera.far = 1500;
    camera.updateProjectionMatrix();
    camera.lookAt(look);
    camera.updateMatrixWorld();
    this.stage.after?.(ctx, camera);
  }
}
