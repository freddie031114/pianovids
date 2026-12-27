// FUNNY / BRAINROT: "In this town, everybody has an aura number over their head. Except me."
import * as THREE from "three";
import data from "../data/aura.json";
import { Shot, StageBase, Stickers, VideoDef, Times, Ctx } from "../engine/director";
import { Char, skinTone, Look } from "../engine/rig";
import { box, cyl, group, mat, basic, glow, rng, V3, clamp, smooth, lerp, backOut } from "../engine/kit";
import { street, diner, lamp } from "../engine/sets";
import { Sparkles, Confetti, phone } from "../engine/fx";
import { idle, walk, npcWalk, cheer, sixSeven, wave, fistPump, lookDownPhone, facepalm, point, armsUp } from "../engine/poses";

type S = StageBase & ReturnType<typeof build>;

const LOOKS: Look[] = [
  { shirt: "#e8615a", pants: "#3a3f5a", hair: "#3b2418", hairStyle: "short", skin: skinTone(1) },
  { shirt: "#f2b441", pants: "#54618c", hair: "#1f1612", hairStyle: "pigtails", skin: skinTone(2), size: 0.85 },
  { shirt: "#4cc3c9", pants: "#2f3244", hair: "#d9a441", hairStyle: "swoop" },
  { shirt: "#8f6fc4", pants: "#35384f", hair: "#c98b3a", hairStyle: "long", skin: skinTone(4) },
  { shirt: "#5aa879", pants: "#4a4038", hair: "#14100e", skin: skinTone(3), size: 1.12 },
  { shirt: "#f06a9b", pants: "#35384f", hair: "#7a3b1e", hairStyle: "bun", skin: skinTone(1) },
  { shirt: "#5f87e0", pants: "#2b2e3a", hat: "beanie", hatColor: "#e0453f", skin: skinTone(2) },
  { shirt: "#e98f4a", pants: "#3a3f5a", hair: "#2b1d18", hairStyle: "spiky", size: 0.8 },
  { shirt: "#d6d9e6", pants: "#54618c", hair: "#5a3826", glasses: true, skin: skinTone(4) },
  { shirt: "#c95555", pants: "#2f3244", hair: "#e6c067", hairStyle: "pigtails", size: 0.9 },
];
const AURA = ["+5,000", "+320", "+99K", "+1,200", "+1M", "+8,400", "+750", "+12", "+40K", "+2,100"];

function build(root: THREE.Group) {
  const streetSet = group(root), dinerSet = group(root);
  const { houses, lamps } = street(streetSet, { seed: 5 });
  lamps.forEach((l) => { l.halo.visible = l.pool.visible = false; });
  const { table, plate } = diner(dinerSet);

  const hero = new Char({ shirt: "#2fb56c", hoodie: true, pants: "#2f3550", shoes: "#f4f1ea", hair: "#e27a35", hairStyle: "swoop", shades: true }, root);
  const folk = LOOKS.map((l) => new Char(l, root));
  const gran = new Char({ shirt: "#b58cc9", pants: "#6a5a7a", hair: "#dcdce4", hairStyle: "bun", glasses: true, size: 0.9 }, root);
  const waver = new Char({ shirt: "#4f8fe0", pants: "#35384f", hair: "#2b1d18", hairStyle: "swoop", skin: skinTone(2) }, root);
  const behind = new Char({ shirt: "#e0a34f", pants: "#3a3f5a", hair: "#5a3826", hairStyle: "long", skin: skinTone(1) }, root);
  const waiter = new Char({ shirt: "#f4f1ea", pants: "#222530", hair: "#14100e", mustache: true, skin: skinTone(3), size: 1.05 }, root);
  box(waiter.torso, 1.5, 1.1, 0.1, "#262833", 0, 0.45, 0.55, 0.04);
  box(waiter.torso, 0.5, 0.22, 0.1, "#262833", 0, 1.78, 0.56, 0.04);

  const mayorHat = group(hero.head);
  cyl(mayorHat, 0.56, 0.6, 1.05, "#1d1f2b", 0, 2.02, 0);
  cyl(mayorHat, 0.98, 0.98, 0.1, "#1d1f2b", 0, 1.5, 0, 28);
  cyl(mayorHat, 0.61, 0.62, 0.22, "#e9b949", 0, 1.66, 0);
  const sash = box(hero.torso, 0.42, 2.45, 0.06, "#e0453f", 0, 1.0, 0.56, 0.02);
  sash.rotation.z = -0.75;

  const phones = folk.map((c) => { const p = phone(c.handR); p.position.set(-0.25, 0.1, 0.45); p.rotation.x = -0.9; return p; });
  const myPhone = phone(root);
  const door = group(streetSet, 0, 0, 0);
  for (const x of [-1.75, 1.75]) box(door, 0.35, 6.3, 0.5, "#f4f1ea", x, 3.15, 0, 0.08);
  box(door, 3.85, 0.35, 0.5, "#f4f1ea", 0, 6.4, 0, 0.08);
  const panel = group(door, -1.55, 0, 0);
  box(panel, 3.1, 6.1, 0.2, "#b8624a", 1.55, 3.05, 0, 0.08);
  box(panel, 2.2, 2.0, 0.08, "#9fd6ff", 1.55, 4.4, 0.12, 0.05);
  cyl(panel, 0.14, 0.14, 0.4, "#f2c14e", 2.65, 2.9, 0.2, 10);
  const podium = group(streetSet, 0, 0, 0);
  box(podium, 5.4, 1.5, 3.4, "#8a5a44", 0, 0.75, 0, 0.14);
  box(podium, 5.8, 0.26, 3.8, "#e9b949", 0, 1.56, 0, 0.1);

  // cracks in the sky: jagged bright shards, revealed outward
  const cracks = group(streetSet, 0, 26, -46);
  const shards: THREE.Mesh[] = [];
  const r = rng(77);
  for (let arm = 0; arm < 9; arm++) {
    let x = 0, y = 0, a = (arm / 9) * Math.PI * 2 + r() * 0.4;
    for (let k = 0; k < 9; k++) {
      const len = 3 + r() * 3.4, na = a + (r() - 0.5) * 1.5;
      const nx = x + Math.cos(na) * len, ny = y + Math.sin(na) * len;
      const m = box(cracks, len * 1.06, Math.max(0.16, 0.85 - k * 0.08), 0.1, basic("#fffbe0", { fog: false }), (x + nx) / 2, (y + ny) / 2, 0, 0.02, false);
      m.rotation.z = na;
      m.userData.k = k;
      shards.push(m);
      x = nx; y = ny;
      a = (arm / 9) * Math.PI * 2 + (r() - 0.5) * 0.5;
    }
  }
  const crackGlow = glow(cracks, 70, "#ffd46b", 0.75);
  crackGlow.position.z = -1;

  const auraGlow = group(root);
  const g1 = glow(auraGlow, 9, "#ffd23a", 0.36); g1.position.y = 2.8;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.09, 8, 48), basic("#ffe36b", { add: true }));
  ring.rotation.x = Math.PI / 2; auraGlow.add(ring);
  const motes = new Sparkles(46, "#ffe58a");
  root.add(motes.root);
  const confetti = new Confetti(240);
  streetSet.add(confetti.root);

  const stickers = new Stickers();
  return {
    sets: { street: streetSet, diner: dinerSet },
    cast: [hero, ...folk, gran, waver, behind, waiter], stickers,
    hero, folk, gran, waver, behind, waiter, mayorHat, sash, phones, myPhone, door, panel, podium, cracks, shards, auraGlow, ring, motes, confetti, table, plate, houses,
    clear() {
      mayorHat.visible = sash.visible = myPhone.visible = door.visible = podium.visible = cracks.visible = false;
      auraGlow.visible = motes.root.visible = confetti.root.visible = false;
      phones.forEach((p) => (p.visible = false));
      plate.position.set(0.3, 2.25, 0.2);
      door.position.set(0, 0, 0);
    },
  };
}

/** Floating number over a head. */
function tag(s: S, c: Char, key: string, text: string, age: number, color = "#7dff8a", h = 0.82, lift = 2.45) {
  s.stickers.show(key, text, c.top(lift), h, age, color);
}
/** The town out on the road. */
function crowd(s: S, t: number, o: { z?: number; spread?: number; face?: "smile" | "neutral" | "shocked" | "laugh" | "awe" | "blank"; numbers?: number; skip?: number[] } = {}) {
  const { z = 0, spread = 1, face = "smile", numbers, skip = [] } = o;
  const spots: V3[] = [[-3.7, 0, -1.2], [3.4, 0, -0.6], [-2.0, 0, -4.4], [2.2, 0, -4.8], [-5.8, 0, -3.6], [5.7, 0, -3.4], [0.2, 0, -7.0], [-4.1, 0, -7.6], [4.4, 0, -7.4], [-7.6, 0, -0.8]];
  s.folk.forEach((c, i) => {
    if (skip.includes(i)) return;
    const [x, , dz] = spots[i];
    c.show(x * spread, z + dz, -x * 0.04);
    idle(c, t, i * 1.7);
    c.face(face);
    if (numbers !== undefined) tag(s, c, "f" + i, AURA[i], numbers - i * 0.05, "#7dff8a", 0.82, 2.3 + (i % 3) * 0.55);
  });
}
/** Hero with the golden glow. */
function auraOn(s: S, t: number, x: number, y: number, z: number, k = 1) {
  s.auraGlow.visible = s.motes.root.visible = true;
  s.auraGlow.position.set(x, y, z);
  s.auraGlow.scale.setScalar(k);
  s.ring.position.y = 0.2 + ((t * 2.2) % 1) * 4.5;
  s.motes.update(t, [x, y, z], 2.2 * k, 7 * k, 0.55);
}

function shots(w: Times): Shot<S>[] {
  const pick = (b: number[]) => [0, 2, 3].map((k) => b[k]);
  const chant1 = pick(w.beats(3)), chant2 = pick(w.beats(18));
  const list: Shot<S>[] = [];
  const add = (at: number, sh: Omit<Shot<S>, "at">) => list.push({ at, ...sh });
  const street_ = (at: number, sh: Omit<Shot<S>, "at" | "set" | "env"> & { env?: Shot<S>["env"] }) => add(at, { set: "street", env: "day", ...sh });

  // 0: everyone has a number
  street_(0, {
    cam: { p: [2.5, 9.5, 19], t: [0, 3.2, -2], fov: 44 }, to: { p: [0.6, 4.6, 14], t: [0, 3.9, -1], fov: 42 }, ease: "out",
    run: (c, s) => {
      crowd(s, c.t, { numbers: c.t - 0.05, spread: 0.8 });
      s.hero.show(0, 2.6); idle(s.hero, c.t); s.hero.face("blank");
      tag(s, s.hero, "hero", "???", c.t - 0.05, "#ffffff", 1.2, 3.5);
    },
    sfx: [["whoosh", 0, 0.6], ["pop", 0.15, 0.7], ["pop", 0.3, 0.6], ["pop", 0.45, 0.6], ["pop", 0.6, 0.5]],
  });
  street_(w.s(0, 3), {
    cam: { p: [-2.4, 4.4, 10.4], t: [-1.8, 3.5, -2], fov: 42 }, to: { p: [1.2, 4.4, 10.4], t: [1.5, 3.5, -2], fov: 42 }, ease: "linear",
    run: (c, s) => {
      s.folk[0].show(-3.6, -0.6, 0.15); s.folk[7].show(-1.0, -2.0, 0); s.gran.show(1.4, -0.8, -0.1); s.folk[4].show(4.0, -1.6, -0.2);
      [s.folk[0], s.folk[7], s.gran, s.folk[4]].forEach((m, i) => { idle(m, c.t, i * 2); m.face(i === 3 ? "smug" : "smile"); });
      tag(s, s.folk[0], "a", "+5,000", c.lt); tag(s, s.folk[7], "b", "+12", c.lt - 0.1); tag(s, s.gran, "c", "+99,999", c.lt - 0.2, "#ffd24a"); tag(s, s.folk[4], "d", "+1M", c.lt - 0.3, "#ffd24a");
    },
    sfx: [["coin", 0.05, 0.5], ["coin", 0.55, 0.5]],
  });
  // 1: except me
  street_(w.s(1), {
    cam: { p: [0, 2.6, 11.5], t: [0, 4.35, 0], fov: 38 }, to: { p: [0, 2.8, 9.8], t: [0, 4.4, 0], fov: 36 }, ease: "out",
    run: (c, s) => {
      crowd(s, c.t, { z: -3, spread: 1.25, face: "neutral" });
      s.hero.show(0, 0); idle(s.hero, c.t); s.hero.face("blank");
      tag(s, s.hero, "hero", "???", c.lt, "#ffffff", 0.95);
    },
    sfx: [["boom", 0, 0.6]], fx: { sat: 0.8 },
  });
  // 2: six seven
  street_(w.s(2), {
    cam: { p: [0, 3.4, 10.5], t: [0, 5.0, 0], fov: 38 }, to: { p: [0, 3.6, 9.2], t: [0, 5.1, 0], fov: 36 },
    run: (c, s) => {
      s.hero.show(0, 0); idle(s.hero, c.t); s.hero.head.rotation.x = -0.22; s.hero.face("nervous", { lookY: -1 });
      const six = c.t >= w.s(2, 2), seven = c.t >= w.s(2, 3);
      tag(s, s.hero, "hero", seven ? "6 7" : six ? "6" : "???", seven ? c.t - w.s(2, 3) : six ? c.t - w.s(2, 2) : 1, seven ? "#ffd24a" : "#ffffff", seven ? 1.5 : 1.0);
    },
    sfx: [["pop", w.s(2, 2) - w.s(2), 0.9], ["pop", w.s(2, 3) - w.s(2), 1.0]],
  });
  street_(w.e(2) + 0.02, {
    cam: { p: [1.2, 6.2, 15], t: [0, 3.4, -1.5], fov: 42 }, to: { p: [-0.8, 5.0, 13], t: [0, 3.5, -1.5], fov: 42 },
    run: (c, s) => {
      crowd(s, c.t, { face: "laugh" });
      s.folk.forEach((m) => sixSeven(m, c.t));
      s.hero.show(0, 2.2); sixSeven(s.hero, c.t); s.hero.face("shocked");
      s.stickers.show("big67", "6 7", [0, 8.0, -1], 2.3, c.lt, "#ffd24a");
    },
    sfx: [["boom", 0, 0.9], ["cheer", 0.02, 0.45]], fx: { flash: 0.5, shake: 0.03, sat: 1.25 },
  });
  // 3: LOCK IN x3
  const lockCams: [V3, V3, number][] = [
    [[0, 4.0, 8.4], [0, 4.45, 0], 36],
    [[-6.5, 3.6, 7.2], [0, 4.0, 0], 38],
    [[0.6, 0.9, 7.0], [0, 4.6, 0], 48],
  ];
  chant1.forEach((b, i) => {
    street_(b, {
      cam: { p: lockCams[i][0], t: lockCams[i][1], fov: lockCams[i][2] },
      run: (c, s) => {
        crowd(s, c.t, { z: -6, spread: 1.4, face: "shocked", skip: [6] });
        s.hero.show(0, 0, i === 1 ? -0.3 : 0);
        s.hero.shades!.visible = true;
        s.hero.shades!.position.y = 0.8 + (i === 0 ? (1 - clamp(c.lt / 0.16)) * 1.3 : 0);
        s.hero.face(w.since(3, c.t) < 0.13 ? "shout" : "determined");
        if (i > 0) fistPump(s.hero, w.since(3, c.t) * 1.5);
        if (i === 2) auraOn(s, c.t, 0, 0, 0, 1);
      },
      sfx: [["shout_hit", 0, 0.8], ["shing", 0.04, 0.7]],
      fx: { flash: 0.16, shake: 0.035, lines: true, sat: 1.3 },
    });
  });
  // 4: so I locked in
  street_(w.s(4), {
    cam: { p: [0, 1.6, 11], t: [0, 3.7, 0], fov: 40 }, to: { p: [0, 1.8, 9.4], t: [0, 3.8, 0], fov: 38 },
    run: (c, s) => {
      crowd(s, c.t, { z: -6, spread: 1.4, face: "awe" });
      s.hero.show(0, -2.2 + c.lt * 1.6); walk(s.hero, c.t, 0.95); s.hero.face("sigma"); s.hero.shades!.visible = true;
      auraOn(s, c.t, 0, 0, -2.2 + c.lt * 1.6, 0.8);
    },
    sfx: [["whoosh", 0, 0.6]],
  });
  // 5: day one, the door
  const dayTag = (s: S, text: string, age: number) => s.stickers.pin("day" + text, text, 0.14, 0.062, age, "#111322", "#ffffff", "#ffd24a");
  const doorScene = (c: Ctx, s: S) => {
    s.door.visible = true;
    const open = smooth(clamp((c.t - w.s(5, 2)) / 0.3));
    s.panel.rotation.y = open * 1.75;
    s.hero.show(-2.6, 0.9, 0.75); s.hero.shades!.visible = false;
    s.hero.armR.rotation.x = -1.45; s.hero.armR.rotation.z = 0.15;
    const g = clamp((c.t - w.s(5, 2)) / 2.0);
    s.gran.show(lerp(0.4, 1.0, g), lerp(-2.6, 3.2, g), 0.05); walk(s.gran, c.t, 0.55); s.gran.head.rotation.y = -0.45 * smooth((g - 0.3) / 0.3);
    s.gran.face("smile");
  };
  street_(w.s(5), {
    cam: { p: [2.4, 4.8, 16.5], t: [-1.0, 3.9, 0], fov: 40 }, to: { p: [1.2, 4.4, 14.4], t: [-1.0, 3.8, 0], fov: 40 }, ease: "linear",
    run: (c, s) => { doorScene(c, s); s.hero.face("smile"); dayTag(s, "DAY 1", c.lt); },
    sfx: [["ding", 0.02, 0.6], ["click", w.s(5, 2) - w.s(5), 0.9]],
  });
  street_(w.s(6), {
    cam: { p: [-2.2, 4.2, 10.4], t: [-2.6, 4.6, 0.9], fov: 40 }, to: { p: [-2.3, 4.2, 9.4], t: [-2.6, 4.7, 0.9], fov: 38 },
    run: (c, s) => {
      doorScene(c, s); s.gran.root.visible = false; s.hero.face("smug");
      tag(s, s.hero, "plus", "+500 AURA", c.lt, "#7dff8a", 0.66);
      auraOn(s, c.t, -2.75, 0, 0.9, 0.7);
    },
    sfx: [["coin", 0, 1.0], ["sparkle", 0.1, 0.7]], fx: { flash: 0.2, sat: 1.25 },
  });
  // 6: day two, the wave
  street_(w.s(7), {
    cam: { p: [-1.0, 5.0, -11.5], t: [-0.1, 3.8, 2], fov: 40 }, to: { p: [-1.0, 4.8, -10], t: [-0.1, 3.8, 2], fov: 40 },
    run: (c, s) => {
      // seen over the hero's shoulder: someone far off waving
      s.hero.show(1.95, -2.2, 0); wave(s.hero, c.t, "L");
      s.waver.show(-1.5, 4.4, Math.PI); wave(s.waver, c.t + 0.3); s.waver.face("laugh");
      dayTag(s, "DAY 2", c.lt);
    },
    sfx: [["ding", 0.02, 0.6]],
  });
  street_(w.s(7, 2), {
    cam: { p: [0.4, 4.0, 12.5], t: [-0.2, 3.9, -1], fov: 40 }, to: { p: [0.3, 3.9, 11], t: [-0.2, 3.9, -1], fov: 40 },
    run: (c, s) => {
      s.hero.show(0.9, 1.6, -0.15); wave(s.hero, c.t); s.hero.face("laugh");
      const late = c.t >= w.s(7, -3);
      s.behind.show(-1.5, -3.2, 0.2); if (late) wave(s.behind, c.t, "L"); s.behind.face(late ? "laugh" : "neutral");
      if (late) { s.hero.face("nervous", { lookX: -1 }); s.hero.head.rotation.y = -0.45; }
    },
  });
  street_(w.s(8), {
    cam: { p: [0.9, 4.3, 8.0], t: [0.9, 4.75, 1.6], fov: 38 }, to: { p: [0.9, 4.3, 6.9], t: [0.9, 4.85, 1.6], fov: 36 },
    run: (c, s) => {
      s.hero.show(0.9, 1.6, -0.1); s.hero.armR.rotation.z = 2.45; s.hero.face("shocked");
      s.behind.show(-2.2, -3.2, 0.25); s.behind.face("blank");
      tag(s, s.hero, "minus", "-10,000", c.lt, "#ff5a4d", 0.68);
    },
    sfx: [["scratch", 0, 0.9], ["buzz", 0.25, 0.9]], fx: { sat: 0.55, shake: 0.02 },
  });
  // 7: day three, the waiter
  const dinerShot = (at: number, sh: Omit<Shot<S>, "at" | "set" | "env">) => add(at, { set: "diner", env: "diner", ...sh });
  dinerShot(w.s(9), {
    cam: { p: [0.4, 5.2, 14], t: [0, 3.7, 0], fov: 40 }, to: { p: [0.3, 5.0, 12.4], t: [0, 3.7, 0], fov: 40 },
    run: (c, s) => {
      s.hero.show(1.7, -0.9, -0.35); idle(s.hero, c.t); s.hero.face("smile", { lookX: -1 });
      const a = smooth(clamp(c.lt / 0.7));
      s.waiter.show(lerp(-5.5, -1.9, a), -0.4, 0.5); if (a < 1) walk(s.waiter, c.t, 0.9);
      s.waiter.armR.rotation.x = -1.4; s.waiter.armL.rotation.x = -1.4; s.waiter.face("smile");
      s.plate.position.set(lerp(-4.6, -0.2, a), 2.9 - 0.65 * smooth(clamp((c.lt - 0.6) / 0.3)), 0.5);
      dayTag(s, "DAY 3", c.lt);
    },
    sfx: [["ding", 0.02, 0.6]],
  });
  dinerShot(w.s(9, 4), {
    cam: { p: [1.2, 4.6, 8.6], t: [-1.5, 4.5, -0.4], fov: 40 },
    run: (c, s) => {
      s.waiter.show(-1.9, -0.4, 0.45); idle(s.waiter, c.t); s.waiter.face("smile", { talk: (Math.floor(c.t * 9) % 2) + 0.3 });
      s.hero.show(1.7, -0.9, -0.35); s.hero.face("smile");
      s.plate.position.set(-0.2, 2.25, 0.5);
    },
  });
  dinerShot(w.s(9, -3), {
    cam: { p: [-1.6, 4.6, 8.0], t: [1.3, 4.55, -0.9], fov: 38 }, to: { p: [-1.3, 4.6, 7.0], t: [1.4, 4.6, -0.9], fov: 36 },
    run: (c, s) => {
      s.hero.show(1.7, -0.9, -0.5); idle(s.hero, c.t); s.hero.face("laugh", { talk: 1 });
      s.hero.armR.rotation.z = 2.3;
      s.plate.position.set(-0.2, 2.25, 0.5);
    },
  });
  dinerShot(w.e(9) + 0.05, {
    cam: { p: [1.3, 4.7, 7.2], t: [-1.9, 4.75, -0.4], fov: 36 },
    run: (c, s) => { s.waiter.show(-1.9, -0.4, 0.35); s.waiter.face("blank"); s.plate.position.set(-0.2, 2.25, 0.5); },
    fx: { sat: 0.7 },
  });
  dinerShot(w.s(10), {
    cam: { p: [0.4, 4.2, 9.4], t: [1.5, 4.6, -0.9], fov: 36 }, to: { p: [0.8, 4.2, 7.8], t: [1.6, 4.7, -0.9], fov: 34 },
    run: (c, s) => {
      s.hero.show(1.7, -0.9, -0.2); facepalm(s.hero); s.hero.face("cry", { tear: (c.t * 1.5) % 1 });
      tag(s, s.hero, "mil", "-1,000,000", c.lt, "#ff4136", 0.6);
    },
    sfx: [["boom", 0, 1.0], ["buzz", 0.15, 0.8]], fx: { flash: 0.35, shake: 0.04, sat: 0.6, vignette: 0.55 },
  });
  // 8: NPC
  street_(w.s(11), {
    cam: { p: [0.5, 5.2, 14.5], t: [0, 3.8, -1], fov: 40 }, to: { p: [-0.5, 4.8, 13], t: [0, 3.8, -1], fov: 40 }, ease: "linear",
    run: (c, s) => {
      crowd(s, c.t, { z: -2.5, spread: 1.05, face: "laugh" });
      [0, 1, 2, 3].forEach((i) => point(s.folk[i], i % 2 ? "L" : "R", -1.5));
      const x = lerp(-2.2, 0.9, c.u); // keep the tag inside the narrow frame
      s.hero.show(x, 2.4, Math.PI / 2 * 0.55); npcWalk(s.hero, c.t); s.hero.face("blank");
      tag(s, s.hero, "npc", "NPC", c.t - w.s(11, -1), "#c9ccd8", 1.1);
    },
    sfx: [["tick", 0, 0.8], ["tick", 0.35, 0.8], ["tick", 0.7, 0.8], ["tick", 1.05, 0.8], ["tick", 1.4, 0.8], ["buzz", w.s(11, -1) - w.s(11), 0.6]],
  });
  // 9: the one thing nobody can do
  const staring = (c: Ctx, s: S, looking = true) => {
    crowd(s, c.t, { z: -1.5, spread: 0.95, face: looking ? "blank" : "shocked", skip: [6] });
    s.folk.forEach((m, i) => { if (looking) { lookDownPhone(m); s.phones[i].visible = i !== 6; } else m.head.rotation.x = 0; });
  };
  street_(w.s(12), {
    cam: { p: [0, 3.8, 9.5], t: [0, 4.4, 1.5], fov: 38 }, to: { p: [0, 3.9, 7.6], t: [0, 4.5, 1.5], fov: 34 },
    run: (c, s) => {
      staring(c, s);
      s.hero.show(0, 1.8); s.hero.face("determined"); lookDownPhone(s.hero); s.hero.head.rotation.x = -0.02;
      s.myPhone.visible = true; s.myPhone.position.set(0, 2.85, 3.3); s.myPhone.rotation.set(-0.5, 0, 0);
    },
    sfx: [["heartbeat", 0.05, 0.8], ["heartbeat", 0.8, 0.8]], fx: { vignette: 0.55, sat: 0.85 },
  });
  street_(w.s(13), {
    cam: { p: [4.6, 3.6, 12], t: [0, 3.2, 2.6], fov: 40 }, to: { p: [4.4, 2.8, 11.4], t: [0, 2.6, 2.9], fov: 40 },
    run: (c, s) => {
      const down = smooth(clamp((c.t - w.s(13, 1)) / 0.55));
      staring(c, s, down < 0.95);
      s.hero.show(0, 1.8); s.hero.face("determined", { lookY: down });
      s.hero.body.rotation.x = 0.16 * down; s.hero.armR.rotation.x = -1.05 + 0.45 * down; s.hero.armL.rotation.x = -0.2;
      s.myPhone.visible = true;
      s.myPhone.position.set(0.35, lerp(2.9, 0.12, down), lerp(3.3, 4.2, down));
      s.myPhone.rotation.set(lerp(-0.5, -Math.PI / 2, down), 0, down * 0.3);
    },
    sfx: [["thud", w.s(13, -1) - w.s(13) + 0.1, 0.9], ["gasp", w.e(13) - w.s(13), 0.9]],
  });
  // 10: four whole seconds
  const count = w.s(14), span = w.s(15) - count;
  for (let k = 0; k < 4; k++) {
    const at = count + (span / 4) * k;
    const cams: [V3, V3, number][] = [
      [[0, 4.4, 9.2], [0, 4.5, 1.8], 38], [[-3.3, 4.6, 7.6], [-2.6, 4.4, -1.6], 40], [[3.2, 4.6, 7.8], [2.6, 4.4, -1.8], 40], [[0, 4.5, 7.6], [0, 4.9, 1.8], 36],
    ];
    street_(at, {
      cam: { p: cams[k][0], t: cams[k][1], fov: cams[k][2] },
      run: (c, s) => {
        staring(c, s, false);
        s.hero.show(0, 1.8); s.hero.face(k === 3 ? "shocked" : "blank", { lookY: k === 3 ? -1 : 0 });
        s.stickers.show("count" + k, String(k + 1), k === 1 ? [-2.6, 6.8, -1.6] : k === 2 ? [2.6, 6.8, -1.8] : k === 3 ? [0, 6.05, 2.4] : [0, 6.35, 1.8], k === 3 ? 0.75 : k === 0 ? 1.0 : 1.4, c.lt, "#ffffff");
      },
      sfx: [["tock", 0, 1.0]], fx: { sat: 0.6 },
    });
  }
  // 11: the sky cracked open
  const skyRun = (c: Ctx, s: S, grow: number) => {
    s.cracks.visible = true;
    s.shards.forEach((m) => (m.visible = m.userData.k <= grow * 9));
    crowd(s, c.t, { face: "shocked" });
    s.folk.forEach((m) => (m.head.rotation.x = -0.45));
  };
  add(w.s(15), {
    set: "street", env: "storm", cam: { p: [0, 3.0, 17], t: [0, 8.5, -8], fov: 50 }, to: { p: [0, 2.4, 15], t: [0, 12, -12], fov: 52 },
    run: (c, s) => {
      skyRun(c, s, clamp(c.lt / 0.9));
      s.hero.show(0, 3.2, Math.PI); s.hero.head.rotation.x = -0.5;
    },
    sfx: [["thunder", 0.02, 1.0], ["riser", 0.1, 0.6]], fx: { flash: 0.85, shake: 0.06, sat: 1.2, bright: 1.05 },
  });
  // 12: infinite aura
  add(w.s(16), {
    set: "street", env: "storm", cam: { p: [0, 1.2, 12], t: [0, 5.4, 2], fov: 46 }, to: { p: [0.8, 1.6, 10], t: [0, 6.0, 2], fov: 44 },
    run: (c, s) => {
      skyRun(c, s, 1);
      const y = smooth(clamp(c.lt / 0.8)) * 2.2;
      s.hero.show(0, 2, 0, y + Math.sin(c.t * 3) * 0.12);
      s.hero.armL.rotation.z = -1.25; s.hero.armR.rotation.z = 1.25; s.hero.face("soft");
      auraOn(s, c.t, 0, y, 2, 1.25);
      s.stickers.show("inf", "∞ AURA", [0, y + 7.3, 2], 1.25, c.lt - 0.1, "#ffe36b");
    },
    sfx: [["boom", 0, 0.9], ["shimmer", 0.05, 0.9]], fx: { flash: 0.6, bright: 1.08, sat: 1.3 },
  });
  // 13: mayor
  const mayorRun = (c: Ctx, s: S) => {
    s.podium.visible = true; s.confetti.root.visible = true; s.confetti.update(c.t, [0, 0, 1], 20, 14);
    s.hero.show(0, 0, 0, 1.68); s.mayorHat.visible = s.sash.visible = true;
    const spots: V3[] = [[-4.6, 0, 2.2], [4.6, 0, 2.2], [-5.6, 0, -0.6], [5.6, 0, -0.6], [-4.0, 0, 5.0], [4.0, 0, 5.0], [-6.6, 0, -3], [6.6, 0, -3], [-4.2, 0, -5], [4.2, 0, -5]];
    s.folk.forEach((m, i) => { m.show(spots[i][0], spots[i][2], -spots[i][0] * 0.05); });
  };
  street_(w.s(17), {
    cam: { p: [2.0, 6.6, 16], t: [0, 4.6, 0], fov: 42 }, to: { p: [0.8, 6.0, 13.5], t: [0, 5.0, 0], fov: 40 },
    run: (c, s) => {
      mayorRun(c, s);
      s.hero.face("laugh"); armsUp(s.hero, 0.85);
      s.folk.forEach((m, i) => { cheer(m, c.t, i * 1.3); m.face("laugh"); });
    },
    sfx: [["cheer", 0, 0.8], ["pop", 0, 1.0]], fx: { flash: 0.45, sat: 1.25 },
  });
  // 14: everybody locks in
  const finalCams: [V3, V3, number][] = [
    [[0, 5.2, 8.6], [0, 6.1, 0], 40],
    [[-4.2, 4.2, 8.6], [0, 5.7, 0], 42],
    [[0, 11.5, 17], [0, 3.6, 0], 46],
  ];
  chant2.forEach((b, i) => {
    street_(b, {
      cam: { p: finalCams[i][0], t: finalCams[i][1], fov: finalCams[i][2] },
      run: (c, s) => {
        mayorRun(c, s);
        if (i < 2) [0, 1, 4, 5].forEach((k) => (s.folk[k].root.visible = false));
        const d = w.since(18, c.t);
        s.hero.shades!.visible = true; fistPump(s.hero, d * 1.5); s.hero.face(d < 0.13 ? "shout" : "determined");
        s.folk.forEach((m) => { fistPump(m, d * 1.5); m.face("shout"); m.body.position.y = Math.sin(clamp(d / 0.2) * Math.PI) * 0.45; });
      },
      sfx: [["shout_hit", 0, 0.9], ["shing", 0.04, 0.5]],
      fx: { flash: 0.16, shake: 0.04, lines: true, sat: 1.3 },
    });
  });
  // 15: your aura?
  street_(w.s(19), {
    cam: { p: [0, 4.6, 11], t: [0, 5.75, 0], fov: 40 }, to: { p: [0, 4.7, 9.8], t: [0, 5.85, 0], fov: 39 },
    run: (c, s) => {
      mayorRun(c, s); s.confetti.root.visible = false;
      s.hero.face("smile", { talk: (Math.floor(c.t * 8) % 2) * 0.8 }); point(s.hero, "R", -1.6);
      s.folk.forEach((m, i) => idle(m, c.t, i));
      s.stickers.show("yours", "YOUR AURA?", [0, 8.45, 0], 0.72, c.lt - 0.2, "#111322", "#ffffff", "#7dff8a");
    },
    sfx: [["pop", 0.2, 0.9]],
  });
  street_(w.s(19, -2), {
    cam: { p: [0, 6.0, 6.4], t: [0, 5.9, 0], fov: 34 }, to: { p: [0, 6.0, 5.6], t: [0, 5.95, 0], fov: 32 },
    run: (c, s) => { mayorRun(c, s); s.confetti.root.visible = false; s.hero.shades!.visible = false; s.hero.face("smug"); },
    sfx: [["ding", 0.05, 0.6]],
  });
  return list;
}

const video: VideoDef<S> = { id: "aura", data, build, shots };
export default video;
