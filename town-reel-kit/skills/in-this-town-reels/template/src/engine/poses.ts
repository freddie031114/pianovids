// Poses and cycles. Every function is a pure function of time, so frames can render in any order.
import { Char } from "./rig";
import { clamp, smooth } from "./kit";

const S = Math.sin;

export function idle(c: Char, t: number, phase = 0) {
  const b = S(t * 2.6 + phase);
  c.torso.position.y = 2.0 + b * 0.025;
  c.head.rotation.z = S(t * 1.3 + phase) * 0.025;
  c.armL.rotation.z = -0.05 - b * 0.015;
  c.armR.rotation.z = 0.05 + b * 0.015;
}
export function walk(c: Char, t: number, speed = 1, phase = 0) {
  const a = t * 7.5 * speed + phase, s = S(a) * 0.6;
  c.legL.rotation.x = s; c.legR.rotation.x = -s;
  c.armL.rotation.x = -s * 0.8; c.armR.rotation.x = s * 0.8;
  c.body.position.y = Math.abs(S(a)) * 0.09;
}
/** Stiff robot walk for the NPC gag. */
export function npcWalk(c: Char, t: number) {
  const q = Math.floor(t * 6) / 6, a = q * 7;
  c.legL.rotation.x = S(a) * 0.45; c.legR.rotation.x = -S(a) * 0.45;
  c.armL.rotation.z = -1.55; c.armR.rotation.z = 1.55; // the T-pose
  c.head.rotation.y = Math.round(S(q * 3)) * 0.5;
}
export function armsUp(c: Char, k = 1, spread = 0.35) {
  c.armL.rotation.z = -(Math.PI - spread) * k;
  c.armR.rotation.z = (Math.PI - spread) * k;
}
export function cheer(c: Char, t: number, phase = 0) {
  const b = Math.abs(S(t * 7 + phase));
  c.body.position.y = b * 0.55;
  armsUp(c, 0.93, 0.45 + S(t * 14 + phase) * 0.18);
}
export function dance(c: Char, t: number, style: number, phase = 0) {
  const a = t * 7.8 + phase;
  c.body.position.y = Math.abs(S(a)) * 0.22;
  c.body.rotation.y = S(a * 0.5) * 0.35;
  c.head.rotation.z = S(a * 0.5) * 0.14;
  if (style % 3 === 0) { c.armL.rotation.z = -2.4 - S(a) * 0.45; c.armR.rotation.z = 0.5 + S(a) * 0.4; }
  else if (style % 3 === 1) { c.armL.rotation.x = -1.3 + S(a) * 0.9; c.armR.rotation.x = -1.3 - S(a) * 0.9; }
  else { armsUp(c, 0.82, 0.3 + S(a) * 0.45); }
}
/** The two-handed up/down "6 7" shrug. */
export function sixSeven(c: Char, t: number) {
  const s = S(t * 11);
  c.armL.rotation.x = -1.35 + s * 0.45;
  c.armR.rotation.x = -1.35 - s * 0.45;
  c.armL.rotation.z = -0.2; c.armR.rotation.z = 0.2;
  c.head.rotation.z = s * 0.1;
}
export function wave(c: Char, t: number, side: "L" | "R" = "R", k = 1) {
  const arm = side === "R" ? c.armR : c.armL, d = side === "R" ? 1 : -1;
  arm.rotation.z = d * (2.45 + S(t * 12) * 0.38) * k;
}
export function holdBall(c: Char) {
  c.armL.rotation.x = -1.15; c.armR.rotation.x = -1.15;
  c.armL.rotation.z = 0.28; c.armR.rotation.z = -0.28;
}
/** Jump shot. p: 0 crouch, 0.5 release, 1 follow-through. */
export function shoot(c: Char, p: number) {
  const up = smooth(p / 0.5);
  c.body.position.y = p < 0.15 ? -0.18 * S((p / 0.15) * Math.PI) : S(clamp((p - 0.15) / 0.75) * Math.PI) * 0.7;
  c.armL.rotation.x = -1.1 - up * 1.75; c.armR.rotation.x = -1.1 - up * 1.75;
  c.armL.rotation.z = 0.22 * (1 - up) + 0.06; c.armR.rotation.z = -0.22 * (1 - up) - 0.06;
  c.head.rotation.x = -0.12 * up;
}
/** Returns the ball height for a one-hand dribble with the right hand. */
export function dribble(c: Char, t: number, period = 0.484) {
  const k = ((t % period) + period) % period / period;
  const h = Math.abs(Math.cos(k * Math.PI));
  c.armR.rotation.x = -0.75 - h * 0.35;
  c.armR.rotation.z = 0.22;
  return 0.42 + h * 1.55;
}
export function kneel(c: Char, k = 1) {
  c.body.position.y = -0.95 * k;
  c.legL.rotation.x = -1.45 * k;
  c.legR.rotation.x = 0.0;
  c.legR.scale.y = 1 - 0.45 * k;
  c.legL.position.z = 0;
}
export function sit(c: Char, k = 1) {
  c.legL.rotation.x = -1.5 * k; c.legR.rotation.x = -1.5 * k;
  c.body.position.y = -1.45 * k;
}
/** Riding on someone's shoulders: legs straddle their head and hang in front, so their face stays clear. */
export function shoulderRide(c: Char, k = 1) {
  c.body.position.y = -1.45 * k;
  for (const [leg, side] of [[c.legL, -1], [c.legR, 1]] as const) {
    leg.rotation.x = -0.5 * k;
    leg.position.x = side * (0.49 + 0.72 * k);
  }
}
export function reach(c: Char, side: "L" | "R" | "both" = "R", k = 1) {
  if (side !== "L") c.armR.rotation.x = -1.45 * k;
  if (side !== "R") c.armL.rotation.x = -1.45 * k;
}
export function facepalm(c: Char) {
  c.armR.rotation.x = -2.35; c.armR.rotation.z = -0.55; c.head.rotation.x = 0.22;
}
export function fistPump(c: Char, t: number) {
  c.armR.rotation.x = -2.3 - S(clamp(t / 0.3) * Math.PI) * 0.6;
  c.armR.rotation.z = -0.15;
  c.armL.rotation.x = -0.5; c.armL.rotation.z = -0.35;
}
export function lookDownPhone(c: Char) {
  c.armR.rotation.x = -1.05; c.armR.rotation.z = -0.3;
  c.armL.rotation.x = -1.05; c.armL.rotation.z = 0.3;
  c.head.rotation.x = 0.36;
}
export function point(c: Char, side: "L" | "R" = "R", pitch = -1.55) {
  const a = side === "R" ? c.armR : c.armL;
  a.rotation.x = pitch;
}
