// MYSTERY: "In this town, everybody is asleep by nine. Except me."
import * as THREE from "three";
import data from "../data/moon.json";
import { Shot, StageBase, Stickers, VideoDef, Times, Ctx } from "../engine/director";
import { Char, skinTone } from "../engine/rig";
import { box, cyl, ball, cone, group, plane, mat, basic, glow, canvasTex, rng, V3, clamp, smooth, lerp, backOut } from "../engine/kit";
import { street, house, lampColor } from "../engine/sets";
import { Sparkles } from "../engine/fx";
import { idle, wave, sit } from "../engine/poses";

type S = StageBase & ReturnType<typeof build>;
type Mood = "sleep" | "one" | "stare" | "down" | "surprised" | "happy" | "sad" | "wink" | "front";

const moonTex = new Map<Mood, THREE.CanvasTexture>();
function moonFace(m: Mood) {
  let t = moonTex.get(m);
  if (t) return t;
  t = canvasTex(1024, 1024, (g) => {
    const body = g.createRadialGradient(400, 380, 40, 512, 512, 500);
    body.addColorStop(0, "#fffbe6"); body.addColorStop(0.7, "#f6e7ac"); body.addColorStop(1, "#d8c278");
    g.fillStyle = body; g.beginPath(); g.arc(512, 512, 500, 0, 7); g.fill();
    g.save(); g.clip();
    const r = rng(12);
    for (let i = 0; i < 26; i++) {
      const x = 60 + r() * 900, y = 60 + r() * 900, q = 14 + r() * 62;
      g.fillStyle = "rgba(170,146,82,0.20)"; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill();
      g.fillStyle = "rgba(255,250,220,0.35)"; g.beginPath(); g.arc(x + q * 0.14, y + q * 0.16, q * 0.72, 0, 7); g.fill();
    }
    g.restore();
    const INK = "#4a3414";
    g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 30;
    const L = 340, R = 684, Y = 440;
    const closed = (x: number) => { g.beginPath(); g.moveTo(x - 90, Y - 10); g.quadraticCurveTo(x, Y + 70, x + 90, Y - 10); g.stroke(); };
    const arc = (x: number) => { g.beginPath(); g.moveTo(x - 85, Y + 30); g.quadraticCurveTo(x, Y - 90, x + 85, Y + 30); g.stroke(); };
    const eye = (x: number, px: number, py: number, rx = 92, ry = 108) => {
      g.fillStyle = "#fff"; g.beginPath(); g.ellipse(x, Y, rx, ry, 0, 0, 7); g.fill(); g.lineWidth = 22; g.stroke();
      g.fillStyle = INK; g.beginPath(); g.arc(x + px, Y + py, rx * 0.46, 0, 7); g.fill();
      g.fillStyle = "#fff"; g.beginPath(); g.arc(x + px - 14, Y + py - 18, rx * 0.15, 0, 7); g.fill();
      g.lineWidth = 30;
    };
    const mouth = (kind: "flat" | "smile" | "o" | "frown" | "grin" | "sleep") => {
      g.lineWidth = 28;
      g.beginPath();
      if (kind === "flat") { g.moveTo(440, 700); g.lineTo(584, 700); g.stroke(); }
      if (kind === "smile") { g.moveTo(390, 660); g.quadraticCurveTo(512, 790, 634, 660); g.stroke(); }
      if (kind === "frown") { g.moveTo(420, 730); g.quadraticCurveTo(512, 650, 604, 730); g.stroke(); }
      if (kind === "o") { g.ellipse(512, 712, 52, 66, 0, 0, 7); g.fillStyle = INK; g.fill(); }
      if (kind === "sleep") { g.ellipse(512, 706, 30, 34, 0, 0, 7); g.fillStyle = INK; g.fill(); }
      if (kind === "grin") { g.moveTo(370, 650); g.quadraticCurveTo(512, 870, 654, 650); g.closePath(); g.fillStyle = INK; g.fill(); g.fillStyle = "#fff"; g.fillRect(420, 655, 184, 34); }
    };
    const blush = () => { g.fillStyle = "rgba(240,120,100,0.38)"; for (const x of [230, 794]) { g.beginPath(); g.ellipse(x, 610, 72, 44, 0, 0, 7); g.fill(); } };
    if (m === "sleep") { closed(L); closed(R); mouth("sleep"); }
    if (m === "one") { eye(L, 0, 30); closed(R); mouth("flat"); }
    if (m === "stare" || m === "front") { eye(L, 0, 0); eye(R, 0, 0); mouth("flat"); }
    if (m === "down") { eye(L, 0, 52); eye(R, 0, 52); mouth("flat"); }
    if (m === "surprised") { eye(L, 0, 36, 104, 124); eye(R, 0, 36, 104, 124); mouth("o"); }
    if (m === "happy") { arc(L); arc(R); blush(); mouth("grin"); }
    if (m === "sad") { eye(L, 0, 44, 82, 84); eye(R, 0, 44, 82, 84); g.beginPath(); g.moveTo(250, 320); g.lineTo(420, 270); g.moveTo(774, 320); g.lineTo(604, 270); g.stroke(); mouth("frown");
      g.fillStyle = "#8fd8ff"; g.beginPath(); g.arc(300, 610, 34, 0, 7); g.fill(); g.beginPath(); g.moveTo(268, 600); g.lineTo(300, 530); g.lineTo(332, 600); g.fill(); }
    if (m === "wink") { eye(L, 0, 40); arc(R); blush(); mouth("smile"); }
  });
  moonTex.set(m, t);
  return t;
}

function build(root: THREE.Group) {
  const town = group(root);
  const { houses, lamps } = street(town, { seed: 9 });

  // her house, with a balcony and a flat roof
  const home = group(town, 0, 0, -9);
  box(home, 8, 9.2, 6, "#8a6cb4", 0, 4.6, 0, 0.2);
  box(home, 8.8, 0.5, 6.8, "#4c3c74", 0, 9.35, 0, 0.14);
  box(home, 4.4, 4.3, 0.2, "#efe7d8", 0, 6.75, 3.02, 0.06, false);
  const winMat = basic("#ffd48a").clone();
  const myWindow = plane(home, 4.0, 3.9, winMat, 0, 6.75, 3.14);
  box(home, 0.14, 3.9, 0.06, "#efe7d8", 0, 6.75, 3.17, 0.02, false);
  box(home, 2.0, 3.0, 0.2, "#c96a4a", 0, 1.5, 3.03, 0.08, false);
  box(home, 5.6, 0.36, 2.4, "#efe7d8", 0, 4.55, 4.15, 0.1);
  for (let x = -2.6; x <= 2.61; x += 0.65) cyl(home, 0.07, 0.07, 1.25, "#efe7d8", x, 5.3, 5.2, 8, false);
  box(home, 5.6, 0.18, 0.2, "#efe7d8", 0, 5.98, 5.2, 0.06);

  const hero = new Char({ shirt: "#7b5cd6", sleeve: "#7b5cd6", pants: "#5b46a8", shoes: "#8fd0f4", hair: "#4a2a1c", hairStyle: "short", star: true, size: 0.86, skin: skinTone(1) }, town);
  const sleeper = new Char({ shirt: "#4f8fe0", pants: "#35507a", hair: "#2b1d18", hat: "beanie", hatColor: "#3f57a8", skin: skinTone(2), size: 0.8 }, town);

  const flashlight = group(town);
  cyl(flashlight, 0.17, 0.17, 0.75, "#2d3148", 0, 0, 0, 14);
  cyl(flashlight, 0.25, 0.19, 0.22, "#f2c14e", 0, 0.46, 0, 14);
  const flGlow = glow(flashlight, 2.6, "#ffe7a8", 0.75);
  flGlow.position.y = 0.9;

  const blanket = group(hero.torso);
  box(blanket, 2.5, 1.7, 0.3, "#e0704f", 0, 0.9, -0.62, 0.14);
  for (const x of [-1.12, 1.12]) box(blanket, 0.5, 1.9, 1.2, "#e0704f", x, 0.95, -0.1, 0.2);
  const mug = group(hero.handR, 0, -0.05, 0.35);
  cyl(mug, 0.26, 0.23, 0.45, "#f7f3ea", 0, 0, 0, 16);

  const drops = group(town);
  const dr = rng(4);
  const dropSeeds = Array.from({ length: 46 }, () => [dr() - 0.5, dr(), dr() - 0.5]);
  const dropMeshes = dropSeeds.map(() => ball(drops, 0.045, basic("#bfeaff"), 0, 0, 0, 8, false));

  // the moon
  const moon = group(town);
  const faceM = new THREE.MeshBasicMaterial({ map: moonFace("sleep"), transparent: true, fog: false });
  const face = new THREE.Mesh(new THREE.CircleGeometry(1, 96), faceM);
  moon.add(face);
  const halo = glow(moon, 3.7, "#ffe9a8", 0.55);
  halo.position.z = -0.1;
  const hand = group(town);
  const moonSkin = mat("#f6e7ac", { emissive: "#c9b46a", ei: 0.55 });
  box(hand, 2.3, 2.4, 0.9, moonSkin, 0, 0, 0, 0.55, false);
  for (let i = 0; i < 4; i++) box(hand, 0.48, 1.55 - Math.abs(i - 1.5) * 0.2, 0.7, moonSkin, -0.87 + i * 0.58, 1.75, 0, 0.23, false);
  const thumb = box(hand, 0.55, 1.35, 0.75, moonSkin, -1.45, 0.25, 0, 0.26, false);
  thumb.rotation.z = 0.85;

  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 1, 1, 28, 1, true), new THREE.MeshBasicMaterial({ color: "#fff1b0", transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  town.add(beam);
  const spot = glow(town, 5, "#fff1b0", 0.7);
  const orbs = Array.from({ length: 30 }, () => glow(town, 1, "#ffd27a", 0.95));
  const motes = new Sparkles(30, "#ffe9a8");
  town.add(motes.root);

  const stickers = new Stickers();
  return {
    sets: { town }, cast: [hero, sleeper], stickers,
    houses, lamps, home, winMat, myWindow, hero, sleeper, flashlight, flGlow, blanket, mug, drops, dropSeeds, dropMeshes, moon, face, faceM, halo, hand, beam, spot, orbs, motes,
    clear() {
      flashlight.visible = blanket.visible = mug.visible = drops.visible = hand.visible = beam.visible = spot.visible = motes.root.visible = moon.visible = false;
      orbs.forEach((o) => (o.visible = false));
      lamps.forEach((l) => lampColor(l, "#ffd37a"));
      houses.forEach((h) => h.windows.forEach((w) => (w.material = h.lit)));
      winMat.color.set("#ffd48a");
    },
    after(_c: Ctx, camera: THREE.PerspectiveCamera) {
      face.lookAt(camera.position);
    },
  };
}

const FLOOR = 4.75, ROOF = 9.62;

function setMoon(s: S, p: V3, r: number, mood: Mood) {
  s.moon.visible = true;
  s.moon.position.set(...p);
  s.moon.scale.setScalar(r);
  if (s.faceM.map !== moonFace(mood)) { s.faceM.map = moonFace(mood); s.faceM.needsUpdate = true; }
}
/** Fraction of the town's windows that have gone dark. */
function lightsOut(s: S, frac: number) {
  const all = s.houses.flatMap((h) => h.windows.map((w) => ({ w, h })));
  all.forEach(({ w, h }, i) => { if (((i * 7) % all.length) / all.length < frac) w.material = h.dark; });
}
function beamTo(s: S, from: V3, to: V3, width: number) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), d = b.clone().sub(a);
  s.beam.visible = s.spot.visible = true;
  s.beam.position.copy(a).addScaledVector(d, 0.5);
  s.beam.scale.set(width, d.length(), width);
  s.beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize());
  s.spot.position.set(...to);
  s.spot.scale.setScalar(width * 3.2);
}
function orb(s: S, i: number, p: V3, size: number) {
  const o = s.orbs[i];
  o.visible = true;
  o.position.set(...p);
  o.scale.set(size, size, 1);
}
/** The hero on her balcony. */
function atHome(s: S, t: number, face: "neutral" | "determined" | "shocked" | "nervous" | "smile" | "shout" | "awe" | "soft" | "worried" = "neutral") {
  s.hero.show(0, -4.85, 0, FLOOR);
  idle(s.hero, t);
  s.hero.face(face);
}
function onRoof(s: S, t: number, o: { ry?: number; sitting?: boolean; face?: "smile" | "soft" | "awe" | "worried" | "determined" | "laugh" | "wink" } = {}) {
  s.hero.show(0, -6.6, o.ry ?? 0, ROOF);
  idle(s.hero, t);
  if (o.sitting) sit(s.hero, 1);
  s.hero.face(o.face ?? "soft");
}
function torch(s: S, p: V3, tilt = 0) {
  s.flashlight.visible = true;
  s.flashlight.position.set(...p);
  s.flashlight.rotation.set(tilt, 0, 0);
}

function shots(w: Times): Shot<S>[] {
  const beats = [0, 2, 3].map((k) => w.beats(2)[k]);
  const list: Shot<S>[] = [];
  const add = (at: number, sh: Omit<Shot<S>, "at" | "set" | "env"> & { env?: Shot<S>["env"] }) => list.push({ at, set: "town", env: "moon", ...sh });
  const clock = (s: S, text: string, pos: V3, age: number, h = 1.2) => s.stickers.show("clk" + text, text, pos, h, age, "#ffffff", "#11142a", "#232a4d");

  // 0: the town goes to sleep
  add(0, {
    cam: { p: [0.9, 7.4, 20], t: [0, 10.2, -10], fov: 46 }, to: { p: [0.5, 7.0, 14.5], t: [0, 9.8, -10], fov: 46 }, ease: "linear",
    run: (c, s) => {
      setMoon(s, [4.2, 29, -55], 8.0, "sleep");
      lightsOut(s, clamp((c.t - 0.2) / (w.s(0, -1) - 0.1)));
      s.winMat.color.set("#ffd48a");
      s.hero.show(0, -4.85, 0, FLOOR); idle(s.hero, c.t); s.hero.face("neutral");
      const nine = c.t >= w.s(0, -1);
      clock(s, nine ? "9:00 PM" : "8:59 PM", [-1.6, 12.6, -5], nine ? c.t - w.s(0, -1) : c.t, 1.0);
    },
    sfx: [["click", 0.45, 0.9], ["click", 0.8, 0.8], ["click", 1.15, 0.8], ["click", 1.45, 0.7], ["bell_chime", w.s(0, -1), 0.8]],
  });
  add(w.s(0, 4), {
    cam: { p: [-9.3, 6.4, 1.0], t: [-9.6, 5.5, -10], fov: 40 }, to: { p: [-9.6, 6.2, -0.4], t: [-9.8, 5.4, -10], fov: 38 },
    run: (c, s) => {
      s.sleeper.show(-9.6, -9.2, 0, 2.2);
      const asleep = c.lt > 0.3;
      s.sleeper.face(asleep ? "sleep" : "neutral"); s.sleeper.head.rotation.z = smooth(c.lt / 0.8) * 0.35;
      for (let i = 0; i < 3; i++) s.stickers.show("z" + i, "z", [-8.3 + i * 0.65, 7.2 + i * 0.8, -8.6], 0.75 + i * 0.25, c.lt - 0.3 - i * 0.22, "#bcd2ff");
    },
    sfx: [["powerdown", 0.55, 0.5]],
  });
  // 1: except me
  add(w.s(1), {
    cam: { p: [0.2, 7.2, 4.6], t: [0, 7.7, -4.85], fov: 34 }, to: { p: [0.1, 7.6, 2.2], t: [0, 8.1, -4.85], fov: 32 }, ease: "out",
    run: (c, s) => {
      lightsOut(s, 1);
      atHome(s, c.t, "shocked");
      s.hero.armR.rotation.x = -1.25; s.hero.armR.rotation.z = -0.55;
      torch(s, [0.42, 6.55, -3.75], -0.12);
    },
    sfx: [["click", 0, 1.0], ["sub", 0.02, 0.7]], fx: { flash: 0.3, vignette: 0.55 },
  });
  // 2: stay up x3
  const chantCams: [V3, V3, number][] = [
    [[0, 8.3, 0.9], [0, 8.25, -4.85], 36],
    [[-3.6, 7.9, -0.4], [0, 8.0, -4.85], 36],
    [[0.3, 6.4, 0.9], [0, 8.6, -4.85], 44],
  ];
  beats.forEach((b, i) => {
    add(b, {
      cam: { p: chantCams[i][0], t: chantCams[i][1], fov: chantCams[i][2] },
      run: (c, s) => {
        lightsOut(s, 1);
        const d = w.since(2, c.t);
        atHome(s, c.t, d < 0.13 ? "shout" : "determined");
        const hit = Math.sin(clamp(d / 0.2) * Math.PI);
        if (i === 0) { // slap the cheeks
          for (const [arm, d] of [[s.hero.armL, -1], [s.hero.armR, 1]] as const) { arm.rotation.x = -2.0; arm.rotation.z = d * (0.05 - 0.5 * hit); }
        } else if (i === 1) { // cold water
          s.hero.face("shocked"); s.hero.armR.rotation.x = -1.7; s.hero.armR.rotation.z = -0.3;
          s.drops.visible = true;
          s.dropMeshes.forEach((m, k) => {
            const [a, v, d] = s.dropSeeds[k];
            const q = c.lt + 0.03;
            m.position.set(a * 8 * q, 8.7 + (v * 7 - 1) * q - 9 * q * q, -3.9 + d * 4 * q);
          });
        } else { // eyes wide
          s.hero.armL.rotation.z = -2.5; s.hero.armR.rotation.z = 2.5;
          s.motes.root.visible = true; s.motes.update(c.t, [0, 5.5, -6.8], 2.2, 6, 0.24);
        }
      },
      sfx: [["shout_hit", 0, 0.7], [i === 1 ? "splash" : i === 0 ? "thud" : "shing", 0.04, 0.8]],
      fx: { flash: 0.14, shake: 0.03, lines: true },
    });
  });
  // 3: nine oh one, the lamps turn blue
  const blueLamps = (s: S, t: number, start: number, gap: number) => s.lamps.forEach((l, i) => { if (t >= start + i * gap) lampColor(l, "#4aa8ff"); });
  add(w.s(3), {
    cam: { p: [12, 7.6, 14], t: [-1, 5.2, -6], fov: 46 }, to: { p: [10, 7.2, 12], t: [-1.5, 5.2, -6], fov: 46 }, ease: "linear",
    run: (c, s) => {
      lightsOut(s, 1);
      atHome(s, c.t, "worried"); s.hero.head.rotation.y = 0.5;
      blueLamps(s, c.t, w.s(3, -3), 0.2);
      clock(s, "9:01 PM", [0.5, 12.2, -5], c.lt - 0.1);
    },
    sfx: [["tock", 0.05, 1.0], ["powerdown", w.s(3, -3) - w.s(3), 0.6], ["tick", w.s(3, -3) - w.s(3) + 0.2, 1.0], ["tick", w.s(3, -3) - w.s(3) + 0.4, 1.0], ["tick", w.s(3, -3) - w.s(3) + 0.6, 1.0]],
  });
  add(w.s(3, -1), {
    cam: { p: [3.6, 6.2, 4.4], t: [5.6, 6.6, -4.6], fov: 36 },
    run: (c, s) => { lightsOut(s, 1); blueLamps(s, c.t, 0, 0); },
    fx: { flash: 0.2 },
  });
  // 4: nine oh two, the eye
  add(w.s(4), {
    cam: { p: [0, 9, 26], t: [0, 17, -30], fov: 44 }, to: { p: [0, 10, 20], t: [0, 21, -40], fov: 38 },
    run: (c, s) => {
      lightsOut(s, 1); blueLamps(s, c.t, 0, 0);
      setMoon(s, [0, 23, -48], 10, "sleep");
      clock(s, "9:02 PM", [0, 25.6, -14], c.lt - 0.1, 1.45);
    },
    sfx: [["tock", 0.05, 1.0], ["riser", w.s(4, -3) - w.s(4) - 0.9, 0.5]],
  });
  add(w.s(4, -3), {
    cam: { p: [0, 20, -4], t: [0, 22.6, -48], fov: 40 }, to: { p: [0, 21, -10], t: [0, 22.8, -48], fov: 36 },
    run: (c, s) => { setMoon(s, [0, 23, -48], 10, c.t < w.s(4, -1) ? "sleep" : "one"); },
    sfx: [["sting", w.s(4, -1) - w.s(4, -3), 0.9]], fx: { shake: 0.01 },
  });
  add(w.e(4) + 0.35, {
    cam: { p: [0, 21, -14], t: [0, 22.6, -48], fov: 36 }, to: { p: [0, 21.5, -18], t: [0, 22.6, -48], fov: 33 },
    run: (c, s) => { setMoon(s, [0, 23, -48], 10, "down"); },
    sfx: [["boom", 0, 0.8]], fx: { flash: 0.35, shake: 0.04 },
  });
  // 5: it checks every window
  add(w.s(5), {
    cam: { p: [0, 8, 34], t: [0, 11, -12], fov: 46 }, to: { p: [0, 8, 31], t: [0, 11, -12], fov: 46 },
    run: (c, s) => {
      lightsOut(s, 1); blueLamps(s, c.t, 0, 0);
      setMoon(s, [0, 25, -45], 8, "down");
      beamTo(s, [0, 22, -42], [lerp(-13, 13, smooth(c.u)), 3.5, -9], 2.6);
      atHome(s, c.t, "nervous");
    },
    sfx: [["beam", 0, 1.0]],
  });
  // 6: if your light is on
  add(w.s(6), {
    cam: { p: [9.5, 6.0, 5], t: [10.2, 5.4, -11], fov: 40 }, to: { p: [9.8, 5.8, 3.2], t: [10.4, 5.3, -11], fov: 38 },
    run: (c, s) => {
      lightsOut(s, 1); blueLamps(s, c.t, 0, 0);
      const h = s.houses[3];
      h.windows.forEach((win) => (win.material = h.lit));
      if (c.t >= w.s(6, 4)) beamTo(s, [3, 22, -16], [11, 5, -10], 2.0);
    },
    sfx: [["beam", w.s(6, 4) - w.s(6), 0.8]],
  });
  add(w.s(6, -3), {
    cam: { p: [6.0, 5.0, 9], t: [8.6, 8.8, -11], fov: 48 }, to: { p: [5.6, 5.2, 9], t: [7.4, 10.4, -12], fov: 48 },
    run: (c, s) => {
      lightsOut(s, 1); blueLamps(s, c.t, 0, 0);
      setMoon(s, [2, 24, -44], 7, "down");
      const q = smooth(c.lt / Math.max(0.5, c.len));
      for (let i = 0; i < 6; i++) {
        const k = clamp(q * 1.5 - i * 0.09);
        orb(s, i, [lerp(11 + (i % 3) - 1, 2, k * k), lerp(4 + (i % 2) * 2.4, 24, k * k), lerp(-9, -40, k * k)], 1.9 - k * 1.1);
      }
    },
    sfx: [["powerdown", 0.02, 0.9], ["sparkle", 0.15, 0.6]],
  });
  // 7: last night, it found mine
  add(w.s(7), {
    cam: { p: [6.2, 4.0, 7.5], t: [-0.3, 7.6, -5], fov: 42 }, to: { p: [5.2, 4.4, 6.0], t: [-0.2, 7.8, -5], fov: 40 },
    run: (c, s) => {
      lightsOut(s, 1); blueLamps(s, c.t, 0, 0);
      atHome(s, c.t, "worried");
      s.hero.head.rotation.x = -0.35;
      if (c.t >= w.s(7, 2)) { beamTo(s, [-10, 28, -30], [0, 6.4, -5], 2.8); s.hero.face("shocked"); }
    },
    sfx: [["heartbeat", 0, 0.9], ["beam", w.s(7, 2) - w.s(7), 1.0], ["heartbeat", 0.9, 1.0]], fx: { vignette: 0.55 },
  });
  add(w.s(7, -1), {
    cam: { p: [0.2, 8.6, -0.2], t: [0, 8.55, -4.85], fov: 32 }, to: { p: [0.1, 8.6, -1.1], t: [0, 8.55, -4.85], fov: 30 },
    run: (c, s) => {
      lightsOut(s, 1);
      atHome(s, c.t, "shocked");
      beamTo(s, [-10, 28, -30], [0, 7.5, -5.4], 2.2); s.beam.visible = false;
      s.hero.armR.rotation.x = -2.3 * smooth(c.lt / 0.25); s.hero.armR.rotation.z = -0.35;
    },
    sfx: [["boom", 0, 0.7]], fx: { flash: 0.55, shake: 0.03, bright: 1.12 },
  });
  // 8: the one thing nobody tried
  add(w.s(8), {
    cam: { p: [6.5, 6, 8], t: [-0.5, 7.4, -6], fov: 44 }, to: { p: [5.5, 9.5, 8], t: [-0.5, 11.0, -7], fov: 44 },
    run: (c, s) => {
      lightsOut(s, 1); blueLamps(s, c.t, 0, 0);
      setMoon(s, [-9, 30, -55], 10, "down");
      const q = smooth(clamp((c.lt - 0.35) / 0.9));
      s.hero.show(0, lerp(-4.85, -6.6, q), 0, lerp(FLOOR, ROOF, q) + Math.sin(q * Math.PI) * 1.6);
      s.hero.face("determined");
      s.hero.armL.rotation.z = -2.6 * (1 - q) - 0.05; s.hero.armR.rotation.z = 2.6 * (1 - q) + 0.05;
    },
    sfx: [["whoosh", 0.35, 0.7], ["thud", 1.25, 0.7]],
  });
  add(w.s(8, -4), {
    cam: { p: [0, 11.6, 3.4], t: [0, 13.0, -6.6], fov: 40 }, to: { p: [0, 11.9, 2.2], t: [0, 13.0, -6.6], fov: 38 },
    run: (c, s) => {
      setMoon(s, [0, 25, -46], 11, "down");
      onRoof(s, c.t, { face: "determined" });
    },
    sfx: [["wind", 0, 0.8]],
  });
  // 9: I waved
  add(w.s(9), {
    cam: { p: [1.0, 11.2, 9.5], t: [0, 14.6, -12], fov: 44 }, to: { p: [0.8, 11.2, 8.4], t: [0, 14.8, -12], fov: 44 },
    run: (c, s) => {
      setMoon(s, [0, 25.5, -46], 10.5, "down");
      onRoof(s, c.t, { face: "smile" });
      if (c.t >= w.s(9, -1)) wave(s.hero, c.t);
    },
    sfx: [["heartbeat", 0.45, 0.8]],
  });
  add(w.e(9) + 0.25, {
    cam: { p: [0, 22, -10], t: [0, 24.5, -46], fov: 36 }, to: { p: [0, 22, -13], t: [0, 24.6, -46], fov: 34 },
    run: (c, s) => { setMoon(s, [0, 25.5, -46], 10.5, c.lt < 0.25 ? "down" : "surprised"); },
    sfx: [["pop", 0.25, 0.8]],
  });
  // 10: and the moon waved back
  const moonWaves = (s: S, t: number, rise: number, x = 6.0) => {
    s.hand.visible = true;
    const k = backOut(clamp(rise));
    s.hand.position.set(x, lerp(10, 20.0, k), -36);
    s.hand.scale.setScalar(1.75);
    s.hand.rotation.set(0, 0, Math.sin(t * 9) * 0.38 - 0.1);
  };
  add(w.s(10), {
    cam: { p: [-1.5, 9.8, 17], t: [1.0, 17.5, -30], fov: 50 }, to: { p: [-1.0, 10.2, 15], t: [1.0, 18, -30], fov: 48 },
    run: (c, s) => {
      const waving = c.t >= w.s(10, 3);
      setMoon(s, [-1.5, 27, -46], 9.5, waving ? "happy" : "surprised");
      onRoof(s, c.t, { face: waving ? "laugh" : "awe" }); wave(s.hero, c.t);
      if (waving) { moonWaves(s, c.t, (c.t - w.s(10, 3)) / 0.45); s.motes.root.visible = true; s.motes.update(c.t, [0, 9, -6], 5, 9, 0.6); }
    },
    sfx: [["swell", w.s(10, 3) - w.s(10), 0.9], ["whoosh", w.s(10, 3) - w.s(10), 0.7], ["sparkle", w.s(10, -1) - w.s(10) + 0.3, 0.8]],
    fx: { sat: 1.15 },
  });
  add(w.e(10) + 0.25, {
    cam: { p: [0, 21, -6], t: [0.5, 24, -46], fov: 42 }, to: { p: [0, 21.5, -9], t: [0.5, 24.4, -46], fov: 40 },
    run: (c, s) => { setMoon(s, [-2.6, 27, -46], 9.0, "happy"); moonWaves(s, c.t, 1, 4.0); s.hand.position.y = 18.8; },
    fx: { sat: 1.2 },
  });
  // 11: never stealing
  add(w.s(11), {
    cam: { p: [0, 18, 2], t: [0, 24, -46], fov: 40 }, to: { p: [2.5, 19, -1], t: [0, 24, -46], fov: 38 },
    run: (c, s) => {
      setMoon(s, [0, 25, -46], 8.5, "happy");
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * Math.PI * 2 + c.t * 0.45, r = 9.8 + (i % 3) * 1.4;
        orb(s, i, [Math.cos(a) * r * 0.72, 25 + Math.sin(a) * r, -42 + Math.sin(i) * 2], (2.1 + (i % 4) * 0.35) * backOut(clamp((c.lt - i * 0.02) / 0.3)));
      }
    },
    sfx: [["shimmer", 0.05, 0.8]], fx: { sat: 1.2 },
  });
  // 12: looking for someone to stay up with
  add(w.s(12), {
    cam: { p: [6, 24, -2], t: [1, 24.5, -46], fov: 46 }, to: { p: [2, 24, -4], t: [0, 24.5, -46], fov: 42 },
    run: (c, s) => { setMoon(s, [0, 25, -46], 5.2, "sad"); },
    sfx: [["wind", 0, 0.6]], fx: { sat: 0.6, vignette: 0.6 },
  });
  add(w.s(12, 3), {
    cam: { p: [6.6, 12.4, 4.8], t: [-0.8, 12.6, -8], fov: 44 }, to: { p: [5.4, 12.0, 4.0], t: [-0.8, 12.6, -8], fov: 42 },
    run: (c, s) => {
      setMoon(s, [-10, 19, -34], 7.5, "happy");
      onRoof(s, c.t, { sitting: true, face: "laugh", ry: -0.35 });
    },
    sfx: [["sparkle", 0.05, 0.6]], fx: { sat: 1.15 },
  });
  // 13: so now every night, I do
  add(w.s(13), {
    cam: { p: [0.4, 12.2, 3.6], t: [0, 12.2, -6.6], fov: 36 }, to: { p: [0.2, 12.4, 2.2], t: [0, 12.2, -6.6], fov: 34 },
    run: (c, s) => {
      setMoon(s, [4.6, 19, -36], 7, c.t < w.s(13, -2) ? "happy" : "wink");
      onRoof(s, c.t, { sitting: true, face: c.t < w.s(13, -2) ? "soft" : "wink" });
      s.blanket.visible = s.mug.visible = true;
      s.hero.armR.rotation.x = -1.25; s.hero.armR.rotation.z = -0.35;
    },
    sfx: [["ding", w.s(13, -2) - w.s(13), 0.5]], fx: { sat: 1.15 },
  });
  add(w.s(13, -2), {
    cam: { p: [-8, 12, 14], t: [1.5, 13.5, -14], fov: 46 }, to: { p: [-11, 14, 20], t: [1.5, 14, -14], fov: 46 },
    run: (c, s) => {
      setMoon(s, [6, 23, -42], 8.5, "wink");
      lightsOut(s, 1);
      onRoof(s, c.t, { sitting: true, face: "smile", ry: 0.3 });
      s.blanket.visible = s.mug.visible = true;
      s.motes.root.visible = true; s.motes.update(c.t, [0, 8, -6], 4, 8, 0.5);
    },
  });
  // 14: is your light still on?
  add(w.s(14), {
    cam: { p: [0, 12.5, 1.0], t: [0, 12.5, -6.6], fov: 34 }, to: { p: [0, 12.55, -0.6], t: [0, 12.55, -6.6], fov: 30 },
    run: (c, s) => {
      setMoon(s, [0, 16, -40], 8, "front");
      onRoof(s, c.t, { face: "soft" });
      s.hero.face("neutral", { talk: 0 });
    },
    sfx: [["tock", 0.1, 0.9]], fx: { vignette: 0.6 },
  });
  add(w.s(14, -2), {
    cam: { p: [0, 22, -16], t: [0, 24.6, -46], fov: 34 }, to: { p: [0, 22.5, -22], t: [0, 24.8, -46], fov: 28 }, ease: "linear",
    run: (c, s) => { setMoon(s, [0, 25, -46], 10, "front"); },
    sfx: [["sub", w.s(14, -1) - w.s(14, -2), 0.8]], fx: { vignette: 0.7 },
  });
  return list;
}

const video: VideoDef<S> = { id: "moon", data, build, shots };
export default video;
