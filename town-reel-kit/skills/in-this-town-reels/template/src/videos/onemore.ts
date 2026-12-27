// SAD: "In this town, every kid gets picked up at six. Except me."
import * as THREE from "three";
import data from "../data/onemore.json";
import { Shot, StageBase, Stickers, VideoDef, Times, Ctx } from "../engine/director";
import { Char, skinTone } from "../engine/rig";
import { box, cyl, ball, group, mat, basic, glow, V3, clamp, smooth, lerp, step } from "../engine/kit";
import { court, fireTruck, basketball } from "../engine/sets";
import { shotPath, bounceY, Streaks } from "../engine/fx";
import { idle, walk, holdBall, shoot, kneel, sit, cheer, armsUp, wave, shoulderRide, dribble } from "../engine/poses";

type S = StageBase & ReturnType<typeof build>;

const HOME: V3 = [0, 0, 0];
const RIM: V3 = [0, 7.25, -7.2];

function build(root: THREE.Group) {
  const courtSet = group(root);
  const { bench } = court(courtSet);
  const coat = "#3d4358";
  const kid = new Char({ shirt: "#3f6fd1", hoodie: true, pants: "#333a58", shoes: "#f4f1ea", hair: "#2b1d18", hairStyle: "spiky", size: 0.86 }, courtSet);
  const dad = new Char({ shirt: coat, pants: "#2f3244", stripes: true, hat: "fire", mustache: true, hair: "#2b1d18", size: 1.07 }, courtSet);
  const cap = new Char({ skin: skinTone(3), shirt: coat, pants: "#2f3244", stripes: true, hat: "chief", hair: "#8b8e9c", size: 1.09 }, courtSet);
  const crew = [
    new Char({ skin: skinTone(1), shirt: coat, pants: "#2f3244", stripes: true, hat: "fire", hair: "#7a3b1e", hairStyle: "bun" }, courtSet),
    new Char({ skin: skinTone(2), shirt: coat, pants: "#2f3244", stripes: true, hat: "fire", hair: "#14100e" }, courtSet),
    new Char({ skin: skinTone(4), shirt: coat, pants: "#2f3244", stripes: true, hat: "fire", hair: "#d9a441" }, courtSet),
  ];
  const parents = [
    new Char({ shirt: "#d96b6b", pants: "#3a3f5a", hair: "#5a3826", hairStyle: "long", skin: skinTone(1), size: 1.04 }, courtSet),
    new Char({ shirt: "#5aa879", pants: "#4a4038", hair: "#1f1612", hairStyle: "short", skin: skinTone(2), size: 1.08 }, courtSet),
    new Char({ shirt: "#8f6fc4", pants: "#35384f", hair: "#c98b3a", hairStyle: "bun", size: 1.02 }, courtSet),
  ];
  const kids = [
    new Char({ shirt: "#f2b441", pants: "#54618c", hair: "#1f1612", hairStyle: "pigtails", skin: skinTone(1), size: 0.72 }, courtSet),
    new Char({ shirt: "#4cc3c9", pants: "#3a3f5a", hair: "#7a3b1e", hairStyle: "swoop", skin: skinTone(2), size: 0.7 }, courtSet),
    new Char({ shirt: "#f06a9b", pants: "#35384f", hair: "#3b2418", hairStyle: "short", size: 0.68 }, courtSet),
  ];
  // dad's radio
  const radio = group(dad.torso, 0.55, 1.5, 0.6);
  box(radio, 0.36, 0.55, 0.2, "#15161f", 0, 0, 0, 0.05);
  cyl(radio, 0.035, 0.035, 0.45, "#15161f", 0.1, 0.45, 0, 8);
  const led = box(radio, 0.16, 0.1, 0.05, basic("#ff3b30"), -0.04, 0.13, 0.11, 0.02, false);
  const ledGlow = glow(radio, 2.2, "#ff3b30", 0.9);
  ledGlow.position.set(0, 0.1, 0.3);
  const ballMesh = basketball(courtSet);
  const truck = fireTruck(courtSet);
  // dad's old helmet, resting on the bench
  const helmet = group(bench, 0.7, 1.17, 0.05);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat("#e5533d"));
  dome.castShadow = true;
  helmet.add(dome);
  cyl(helmet, 0.78, 0.78, 0.08, "#e5533d", 0, 0.03, -0.05, 28);
  box(helmet, 0.34, 0.34, 0.08, "#f2c14e", 0, 0.3, 0.58, 0.08);
  const dadHelmet = helmet.clone();
  dadHelmet.position.set(0, 1.34, -0.02);
  dadHelmet.scale.setScalar(1.22);
  kid.head.add(dadHelmet);
  const rain = new Streaks(420);
  courtSet.add(rain.root);
  const stickers = new Stickers();
  const stage = {
    sets: { court: courtSet }, cast: [kid, dad, cap, ...crew, ...parents, ...kids], stickers,
    kid, dad, cap, crew, parents, kids, radio, led, ledGlow, ball: ballMesh, truck, rain, dadHelmet, benchHelmet: helmet,
    clear() {
      ballMesh.visible = false; truck.g.visible = false; rain.root.visible = false; radio.visible = false;
      dadHelmet.visible = false; helmet.visible = true;
    },
  };
  return stage;
}

const putBall = (s: S, p: THREE.Vector3 | V3, spin = 0) => {
  s.ball.visible = true;
  if (Array.isArray(p)) s.ball.position.set(...p); else s.ball.position.copy(p);
  s.ball.rotation.set(spin, spin * 0.3, 0);
};
const truckAt = (s: S, x: number, z: number, t: number, flashing = true, ry = 0) => {
  s.truck.g.visible = true;
  s.truck.g.position.set(x, 0, z);
  s.truck.g.rotation.y = ry;
  s.truck.flash(flashing ? t : 0);
};
/** The kid alone, holding the ball to their chest. */
function holding(s: S, t: number, x = 0, z = 0, face: "sad" | "cry" | "neutral" | "awe" = "sad", ry = 0) {
  s.kid.show(x, z, ry);
  idle(s.kid, t);
  holdBall(s.kid);
  s.kid.face(face, { tear: (t * 0.5) % 1 });
  const front = new THREE.Vector3(0, 0, 1.15).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
  putBall(s, [x + front.x, 2.45, z + front.z]);
}
function crewStanding(s: S, t: number, z: number, spread = 0.75) {
  s.crew.forEach((c, i) => {
    const x = [-3.6, 3.4, 5.9][i] * spread;
    c.show(x, z - (i === 2 ? 1.2 : 0), -Math.sign(x) * 0.18);
    idle(c, t, i * 2);
    c.face(i === 1 ? "pray" : "soft");
  });
}

function shots(w: Times): Shot<S>[] {
  const beats = [0, 2, 3].map((k) => w.beats(2)[k]);
  const list: Shot<S>[] = [];
  const add = (at: number, sh: Omit<Shot<S>, "at" | "set">) => list.push({ at, set: "court", ...sh });

  // 0: everyone else gets picked up
  const leaving = ({ lt }: Ctx, s: S) => {
    s.parents.forEach((p, i) => {
      const k = s.kids[i];
      const x = 2.6 - i * 2.7 - lt * 1.35, z = -3.0 - i * 1.5;
      p.show(x - 1.05, z, -Math.PI / 2 + 0.25); walk(p, lt, 0.85, i);
      k.show(x + 0.65, z + 0.25, -Math.PI / 2 + 0.25); walk(k, lt, 1.15, i + 1);
      p.face("smile"); k.face(i === 1 ? "laugh" : "grin");
      p.armR.rotation.z = 0.5; k.armL.rotation.z = -1.0;
    });
  };
  add(0, {
    env: "night", cam: { p: [1.0, 5.0, 16], t: [0, 3.4, -1], fov: 42 }, to: { p: [0.8, 4.4, 13.4], t: [0.1, 3.3, 0], fov: 40 }, ease: "linear",
    run: (c, s) => {
      leaving(c, s);
      holding(s, c.t, 1.0, 1.8, "sad", -0.3);
      s.stickers.show("six", "6:00 PM", [-0.2, 7.3, 0], 0.95, c.t - w.s(0, -2), "#ffffff", "#11142a", "#232a4d");
    },
    sfx: [["whoosh", 0, 0.6]],
  });
  add(w.s(0, 4), {
    env: "night", cam: { p: [-4.4, 4.2, 12], t: [-5.6, 4.0, -3], fov: 40 }, to: { p: [-5.0, 4.1, 10.4], t: [-5.7, 4.0, -3], fov: 38 },
    run: (c, s) => {
      const p = s.parents[0], k = s.kids[0];
      p.show(-5.9, -3, 0.25); k.show(-4.7, -2.6, -0.35);
      const up = smooth(c.lt / 0.55);
      p.face("laugh"); k.face("laugh");
      p.armL.rotation.x = -1.5 - up * 0.9; p.armR.rotation.x = -1.5 - up * 0.9;
      k.root.position.set(-5.9, 0.4 + up * 2.6, -1.7); armsUp(k, up); k.legL.rotation.x = -0.5; k.legR.rotation.x = 0.3;
      s.stickers.show("six", "6:00 PM", [-5.8, 7.5, -3], 0.8, c.t - w.s(0, -2), "#ffffff", "#11142a", "#232a4d");
    },
  });
  // 1: except me
  add(w.s(1), {
    env: "night", cam: { p: [0, 2.4, 12.5], t: [0, 3.55, 0], fov: 36 }, to: { p: [0, 2.6, 10], t: [0, 3.5, 0], fov: 34 }, ease: "out",
    run: (c, s) => { holding(s, c.t, 0, 0, "sad"); },
    sfx: [["sub", 0, 0.9]], fx: { sat: 0.9, vignette: 0.5 },
  });
  // 2: the chant: he dribbles in time, the ball on the floor at each shout
  const chantCams: [V3, V3, number][] = [
    [[2.8, 2.0, -9.2], [0, 3.35, 0], 44],
    [[-2.6, 9.4, -7.6], [0, 3.0, -0.6], 48],
    [[-3.2, 2.6, -8.2], [-0.2, 3.5, 0], 40],
  ];
  const hits = w.beats(2);
  const bouncePhase = (t: number) => {
    let i = 0;
    while (i + 1 < hits.length && t >= hits[i + 1]) i++;
    return 0.5 + i + (t - hits[i]) / (i + 1 < hits.length ? hits[i + 1] - hits[i] : 0.22);
  };
  beats.forEach((b, i) => {
    add(b, {
      env: "night", cam: { p: chantCams[i][0], t: chantCams[i][1], fov: chantCams[i][2] },
      run: (c, s) => {
        s.kid.show(0, 0, Math.PI);
        const y = dribble(s.kid, bouncePhase(c.t), 1);
        s.kid.armL.rotation.z = -0.3;
        putBall(s, [-1.15, y, -1.05], c.t * 7);
        s.kid.face(w.since(2, c.t) < 0.13 ? "shout" : "determined");
      },
      sfx: [["shout_hit", 0, 0.7]],
      fx: { flash: 0.16, shake: 0.03 },
    });
  });
  // 3: golden memory, dad kneeling beside the kid
  const memory = (c: Ctx, s: S, kidFace: "grin" | "sad" | "laugh" | "neutral", dadFace: "smile" | "laugh" | "soft" | "worried", talk = false) => {
    s.dad.show(-1.0, -0.6, 0.45); kneel(s.dad);
    s.dad.face(dadFace, { talk: talk ? (Math.floor(c.t * 9) % 2) + 0.4 : 0 });
    s.dad.armL.rotation.x = -0.3; s.dad.armR.rotation.x = -0.95; s.dad.armR.rotation.z = 0.55;
    s.kid.show(0.9, 0.4, -0.35); idle(s.kid, c.t); holdBall(s.kid);
    s.kid.face(kidFace, { lookX: -0.6 });
    putBall(s, [0.5, 2.45, 1.4]);
  };
  add(w.s(3), {
    env: "golden", cam: { p: [2.2, 3.9, 13.4], t: [-0.1, 3.1, 0], fov: 38 }, to: { p: [1.0, 3.6, 11.6], t: [-0.1, 3.0, 0], fov: 37 },
    run: (c, s) => memory(c, s, "grin", "smile", c.t < w.s(3, 5)),
    sfx: [["shimmer", 0, 0.7]], fx: { flash: 0.8, sat: 1.15 },
  });
  add(w.s(3, -4), {
    env: "golden", cam: { p: [-3.4, 3.2, 9], t: [0, 3.6, -1], fov: 40 },
    run: (c, s) => {
      s.kid.show(1.0, 0.3, Math.PI - 0.3); armsUp(s.kid, 0.25); s.kid.face("sad");
      s.kid.root.rotation.y = -0.5; s.kid.face("sad");
      s.dad.show(-1.3, -0.4, 0.45); kneel(s.dad); s.dad.face("laugh");
      putBall(s, [lerp(1.6, 3.4, c.u), bounceY(c.lt + 0.2, 4.2), -1.5], c.t * 6);
    },
    sfx: [["bounce", 0.06, 0.8], ["bounce", 0.61, 0.5]],
  });
  // 4: he was a firefighter
  add(w.s(4), {
    env: "golden", cam: { p: [-1.6, 1.3, 9.2], t: [0, 4.2, -1], fov: 42 }, to: { p: [-0.6, 1.5, 8.2], t: [0, 4.3, -1], fov: 40 },
    run: (c, s) => {
      s.dad.show(0, 0, 0.12); idle(s.dad, c.t); s.dad.face("grin");
      s.dad.armR.rotation.x = -0.2; s.dad.armR.rotation.z = 0.35; s.dad.armL.rotation.z = -0.35;
      truckAt(s, 1.6, -9.6, c.t, false);
      s.radio.visible = true; s.led.visible = s.ledGlow.visible = false;
    },
    sfx: [["ding", 0.15, 0.5]],
  });
  // 5: nine misses in a row
  add(w.s(5), {
    env: "night", cam: { p: [3.6, 3.4, -7.4], t: [-0.3, 4.3, 0.4], fov: 46 }, to: { p: [2.9, 3.2, -6.4], t: [-0.3, 4.2, 0.4], fov: 44 }, ease: "linear",
    run: (c, s) => {
      s.kid.show(0.5, -0.2, Math.PI + 0.15);
      const each = c.len / 9, n = Math.min(8, Math.floor(c.lt / each)), k = (c.lt % each) / each;
      shoot(s.kid, k); s.kid.face("determined");
      putBall(s, shotPath([0.4, 4.6, -0.8], RIM, k * 1.35, false, [n % 2 ? 3 : -3, 0, 3]), c.t * 9);
      s.dad.show(-2.0, 2.4, Math.PI - 0.15); idle(s.dad, c.t); s.dad.face("smile");
      s.radio.visible = true; s.led.visible = s.ledGlow.visible = false;
      s.stickers.show("miss" + n, `✗ ${n + 1}`, [-0.4, 7.0, 0], 1.2, c.lt - n * each + 0.1, "#ff6b61");
    },
    sfx: [["tick", 0, 0.5], ["tick", 0.25, 0.5], ["tick", 0.5, 0.5], ["tick", 0.75, 0.55], ["tick", 1.0, 0.55], ["tick", 1.25, 0.6], ["tick", 1.5, 0.6], ["tick", 1.75, 0.65]],
  });
  // 6: the radio
  add(w.s(6), {
    env: "night", cam: { p: [2.0, 4.5, 8.4], t: [0.3, 4.35, 0], fov: 37 }, to: { p: [1.6, 4.6, 7.4], t: [0.35, 4.45, 0], fov: 35 },
    run: (c, s) => {
      s.dad.show(0, 0, 0); s.dad.face(c.lt > 0.3 ? "shocked" : "neutral", { lookX: 0.8, lookY: 0.8 });
      s.radio.visible = true;
      s.led.visible = s.ledGlow.visible = Math.floor(c.t * 9) % 2 === 0;
      s.stickers.show("beep", "BEEP BEEP", [0.55, 6.25, 0.8], 0.44, c.lt - 0.1, "#ff5a4d");
      truckAt(s, 3, -11, c.t);
    },
    sfx: [["radio", 0.08, 0.9]], fx: { shake: 0.012, sat: 0.95 },
  });
  // 7: hold that thought, champ
  add(w.s(7), {
    env: "night", cam: { p: [1.5, 3.7, 12], t: [-0.1, 3.1, 0], fov: 37 }, to: { p: [0.8, 3.5, 10.4], t: [-0.1, 3.0, 0], fov: 36 },
    run: (c, s) => {
      memory(c, s, "neutral", "soft", c.t < w.e(7));
      s.radio.visible = true; s.led.visible = s.ledGlow.visible = Math.floor(c.t * 9) % 2 === 0;
      truckAt(s, 4, -11.5, c.t);
    },
    fx: { vignette: 0.45 },
  });
  add(w.e(7) + 0.05, {
    env: "night", cam: { p: [-1.2, 5.2, 10.5], t: [0.6, 2.8, -4], fov: 44 },
    run: (c, s) => {
      s.kid.show(-0.9, 1.0, Math.PI - 1.25); idle(s.kid, c.t); holdBall(s.kid); putBall(s, [0.2, 2.45, 0.6]); s.kid.face("sad");
      truckAt(s, 3 + c.lt * c.lt * 34, -11.5, c.t);
    },
    sfx: [["siren_away", 0, 0.7]],
  });
  // 8: still holding it
  add(w.s(8), {
    env: "night", cam: { p: [0.9, 3.3, 7.4], t: [0, 3.25, 0], fov: 34 }, to: { p: [0.3, 3.35, 6.0], t: [0, 3.3, 0], fov: 32 },
    run: (c, s) => { holding(s, c.t, 0, 0, "cry"); s.rain.root.visible = true; s.rain.update(c.t, [0, 0, -1], 0.8); },
    fx: { sat: 0.75, vignette: 0.55 },
  });
  // 9: three years
  add(w.s(9), {
    env: "night", cam: { p: [3.4, 3.8, 10.2], t: [1.9, 2.7, -1.6], fov: 42 }, to: { p: [3.9, 4.6, 12], t: [1.7, 2.8, -1.6], fov: 42 },
    run: (c, s) => {
      holding(s, c.t, 0.1, -0.4, "sad", 0.3);
      s.rain.root.visible = true; s.rain.update(c.t, [0, 0, -2], 1);
      s.stickers.show("years", "3 YEARS", [1.6, 5.9, -0.6], 1.05, c.lt - 0.1, "#cfe0ff", "#0c1024");
    },
    sfx: [["sub", 0.05, 0.6]], fx: { sat: 0.7, vignette: 0.55 },
  });
  // 10: the truck drives past, every night
  add(w.s(10), {
    env: "night", cam: { p: [0.4, 4.0, 11.5], t: [0, 4.0, -6], fov: 44 }, to: { p: [0.2, 3.9, 10.2], t: [0, 4.0, -6], fov: 43 }, ease: "linear",
    run: (c, s) => {
      truckAt(s, lerp(-13, 13, c.u), -14.6, c.t);
      holding(s, c.t, -0.7, 0.4, "neutral", 0.15);
      s.kid.head.rotation.y = 0.55 * smooth((c.u - 0.55) / 0.3);
      s.stickers.show("six2", "6:00 PM", [1.3, 7.9, -5], 1.0, c.t - w.s(10, 2), "#ffffff", "#11142a", "#232a4d");
    },
    sfx: [["engine_pass", 0.1, 0.7]],
  });
  // 11: the shot goes in (slow motion)
  add(w.s(11), {
    env: "night", cam: { p: [2.6, 2.4, -8.8], t: [0, 4.1, -0.6], fov: 50 }, to: { p: [2.1, 2.2, -7.8], t: [0, 3.6, -0.8], fov: 48 },
    run: (c, s) => {
      s.kid.show(0, 0, Math.PI); shoot(s.kid, clamp(0.3 + c.lt * 0.7)); s.kid.face("determined");
      putBall(s, shotPath([0.2, 5.0, -0.6], RIM, clamp(c.u * 0.55), true), c.t * 4);
    },
    sfx: [["heartbeat", 0, 0.9], ["heartbeat", 0.75, 0.9]], fx: { sat: 0.85, vignette: 0.55 },
  });
  add(w.s(11, 3), {
    env: "night", cam: { p: [3.6, 8.6, -3.4], t: [0, 7.2, -7.2], fov: 40 }, to: { p: [2.9, 8.3, -3.9], t: [0, 6.9, -7.2], fov: 38 },
    run: (c, s) => {
      s.kid.show(0, 0, Math.PI); armsUp(s.kid, 0.0);
      const p = 0.72 + (c.lt / Math.max(0.3, c.len)) * 0.75;
      putBall(s, shotPath([0.2, 5.0, -0.6], RIM, p, true), c.t * 5);
    },
    sfx: [["swish", 0.3, 1.0]],
  });
  add(w.e(11) + 0.08, {
    env: "night", cam: { p: [0.4, 3.7, 4.8], t: [0, 3.65, 0], fov: 34 },
    run: (c, s) => { s.kid.show(0, 0, 0); s.kid.face("shocked"); idle(s.kid, c.t); },
    sfx: [["sparkle", 0, 0.6]],
  });
  // 12: the truck stops
  add(w.s(12), {
    env: "night", cam: { p: [-1.5, 4.6, 7.5], t: [2.5, 3.0, -12], fov: 46 }, to: { p: [-0.4, 4.2, 4.4], t: [2.5, 3.0, -12], fov: 42 }, ease: "out",
    run: (c, s) => {
      const k = 1 - Math.pow(1 - clamp(c.lt / 0.75), 3);
      truckAt(s, lerp(-13, 2.5, k), -14.6, c.t);
      s.kid.show(-2.2, -1.5, Math.PI - 0.6); idle(s.kid, c.t);
    },
    sfx: [["brakes", 0.1, 0.8], ["airhiss", 0.75, 0.6]], fx: { shake: 0.008 },
  });
  // 13: the crew climbs out
  add(w.s(13), {
    env: "night", cam: { p: [1.2, 2.0, 6.2], t: [0.6, 3.8, -8], fov: 46 }, to: { p: [0.6, 2.2, 7.4], t: [0.4, 3.8, -7], fov: 46 }, ease: "linear",
    run: (c, s) => {
      truckAt(s, 2.5, -13.8, c.t);
      const team = [s.cap, ...s.crew];
      team.forEach((m, i) => {
        const x = [0.2, -3.3, 3.4, 6.0][i];
        const go = smooth(clamp((c.lt - i * 0.12) / 1.5));
        m.show(x, lerp(-11.2, -4.2 - (i === 3 ? 1.6 : 0), go), 0);
        walk(m, c.t, 0.75, i * 1.7); m.face(i === 0 ? "soft" : "smile");
      });
    },
    sfx: [["steps", 0.1, 0.7], ["steps", 0.55, 0.7], ["steps", 1.0, 0.7]],
  });
  // 14: they'd been watching
  add(w.s(14), {
    env: "night", cam: { p: [-1.4, 4.7, 11], t: [-0.4, 4.1, -3], fov: 42 }, to: { p: [0.6, 4.6, 10], t: [0.1, 4.1, -3], fov: 41 },
    run: (c, s) => {
      truckAt(s, 2.5, -13.8, c.t);
      s.cap.show(0, -3, 0); idle(s.cap, c.t); s.cap.face("soft");
      crewStanding(s, c.t, -3.4, 0.68);
    },
    sfx: [["shimmer", 0.1, 0.5]],
  });
  add(w.s(14, -3), {
    env: "night", cam: { p: [0.7, 5.0, 3.6], t: [0, 4.9, -3], fov: 36 },
    run: (c, s) => {
      truckAt(s, 2.5, -13.8, c.t);
      s.cap.show(0, -3, 0); s.cap.face("pray", { tear: clamp(c.lt) });
      s.cap.armR.rotation.x = -2.2 * smooth(c.lt / 0.4); s.cap.armR.rotation.z = -0.55 * smooth(c.lt / 0.4);
      crewStanding(s, c.t, -4);
    },
  });
  // 15: the captain kneels
  const offer = (c: Ctx, s: S, capFace: "soft" | "smile", talk: boolean, kidFace: "awe" | "cry" | "laugh") => {
    truckAt(s, 4, -13.8, c.t);
    s.cap.show(-1.05, -0.4, 0.75); kneel(s.cap, smooth(c.t - w.s(15, 2) + 0.2));
    s.cap.face(capFace, { talk: talk ? (Math.floor(c.t * 7) % 2) + 0.4 : 0 });
    s.cap.armR.rotation.x = -1.35; s.cap.armL.rotation.x = -1.35; s.cap.armR.rotation.z = -0.2; s.cap.armL.rotation.z = 0.2;
    putBall(s, [0.05, 2.45, 0.75]);
    s.kid.show(1.1, 0.6, -0.95); idle(s.kid, c.t); s.kid.face(kidFace, { lookX: -0.7, tear: (c.t * 0.6) % 1 });
    crewStanding(s, c.t, -5.5, 0.85);
  };
  add(w.s(15), {
    env: "night", cam: { p: [2.0, 3.8, 14.5], t: [0, 3.1, 0], fov: 38 }, to: { p: [1.2, 3.6, 12.4], t: [0, 3.0, 0], fov: 38 },
    run: (c, s) => offer(c, s, "soft", false, "awe"),
  });
  add(w.s(16), {
    env: "night", cam: { p: [2.6, 3.5, 4.4], t: [-1.0, 3.55, -0.2], fov: 36 }, to: { p: [2.3, 3.5, 3.9], t: [-1.0, 3.55, -0.2], fov: 34 },
    run: (c, s) => { offer(c, s, "smile", c.t < w.e(16), "awe"); s.kid.root.position.x = 2.6; },
    fx: { vignette: 0.45 },
  });
  add(w.e(16) + 0.12, {
    env: "night", cam: { p: [-1.6, 3.5, 5.0], t: [1.25, 3.3, 0.6], fov: 34 },
    run: (c, s) => { offer(c, s, "smile", false, "cry"); s.cap.root.position.x = -3; },
  });
  // 16: somebody picks me up
  add(w.s(17), {
    env: "golden", cam: { p: [6.5, 2.2, 11], t: [0, 5.0, 0], fov: 44 }, to: { p: [-4.5, 3.0, 11.5], t: [0, 5.2, 0], fov: 44 }, ease: "linear",
    run: (c, s) => {
      const up = smooth(c.lt / 0.8);
      s.cap.show(0, 0, 0.1); s.cap.face("laugh");
      s.cap.body.position.y = Math.abs(Math.sin(c.t * 4)) * 0.12;
      s.cap.armL.rotation.x = -2.6 * up; s.cap.armR.rotation.x = -2.6 * up; s.cap.armL.rotation.z = -0.35; s.cap.armR.rotation.z = 0.35;
      s.kid.show(0, -0.35, 0.1, lerp(1.2, 4.9, up)); shoulderRide(s.kid, up); s.kid.face(c.lt > 0.9 ? "laugh" : "cry", { tear: (c.t * 0.6) % 1 });
      s.kid.armL.rotation.z = -2.5 * up; s.kid.armR.rotation.z = 2.5 * up;
      s.crew.forEach((m, i) => { m.show([-3.2, 3.2, 5.4][i], -2.5 - i * 0.6, 0); cheer(m, c.t, i * 2.1); m.face("laugh"); });
      truckAt(s, 0, -13.8, c.t);
      s.dadHelmet.visible = true; s.benchHelmet.visible = false;
    },
    sfx: [["whoosh", 0, 0.8], ["crowd", 0.35, 0.55]], fx: { flash: 0.55, sat: 1.15 },
  });
  // 17: call someone you miss
  add(w.s(18), {
    env: "night", cam: { p: [1.6, 3.4, 13], t: [0, 4.6, -1], fov: 42 }, to: { p: [2.2, 3.2, 15.5], t: [0, 8.6, -5], fov: 46 }, ease: "smooth",
    run: (c, s) => {
      s.cap.show(0, 0, 0.05); idle(s.cap, c.t); s.cap.face("soft");
      s.cap.armL.rotation.x = -2.6; s.cap.armR.rotation.x = -2.6; s.cap.armL.rotation.z = -0.35; s.cap.armR.rotation.z = 0.35;
      s.kid.show(0, -0.35, 0.05, 4.9); shoulderRide(s.kid); s.kid.face("soft");
      s.kid.armL.rotation.z = -0.5; wave(s.kid, c.t, "R", 0.9);
      crewStanding(s, c.t, -2.6, 0.82);
      truckAt(s, 1, -13.8, c.t);
      s.dadHelmet.visible = true; s.benchHelmet.visible = false;
    },
  });
  return list;
}

const video: VideoDef<S> = { id: "onemore", data, build, shots };
export default video;
