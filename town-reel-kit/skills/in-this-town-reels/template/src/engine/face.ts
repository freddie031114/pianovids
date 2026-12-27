// Faces are drawn on a small canvas and cached per expression, so no per-frame redraws.
import * as THREE from "three";
import { canvasTex } from "./kit";

export type Expr =
  | "neutral" | "smile" | "grin" | "laugh" | "sad" | "cry" | "determined" | "shout" | "o"
  | "shocked" | "smug" | "nervous" | "sleep" | "soft" | "wink" | "blank" | "sigma" | "awe" | "worried" | "pray";

const cache = new Map<string, THREE.CanvasTexture>();

export function faceTexture(expr: Expr, o: { blink?: boolean; talk?: number; lookX?: number; lookY?: number; tear?: number } = {}) {
  const talk = o.talk ?? 0, lx = Math.round((o.lookX ?? 0) * 2) / 2, ly = Math.round((o.lookY ?? 0) * 2) / 2;
  const tear = o.tear === undefined ? 0 : Math.round(o.tear * 6) / 6;
  const key = [expr, o.blink ? 1 : 0, talk, lx, ly, tear].join(",");
  let t = cache.get(key);
  if (!t) {
    t = canvasTex(256, 256, (g) => draw(g, expr, !!o.blink, talk, lx, ly, tear));
    cache.set(key, t);
  }
  return t;
}

function draw(g: CanvasRenderingContext2D, e: Expr, blink: boolean, talk: number, lx: number, ly: number, tear: number) {
  const INK = "#241a18";
  g.lineCap = "round";
  g.lineJoin = "round";
  const eyeY = 108, L = 82, R = 174;
  const stroke = (pts: [number, number][], w = 10, c = INK) => {
    g.strokeStyle = c; g.lineWidth = w; g.beginPath();
    g.moveTo(...pts[0]);
    if (pts.length === 3) g.quadraticCurveTo(...pts[1], ...pts[2]);
    else pts.slice(1).forEach((p) => g.lineTo(...p));
    g.stroke();
  };
  const oval = (x: number, y: number, rx: number, ry: number, c: string) => {
    g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill();
  };
  const dot = (x: number, rx = 13, ry = 17) => {
    if (blink) return stroke([[x - 14, eyeY], [x + 14, eyeY]], 8);
    oval(x + lx * 7, eyeY + ly * 6, rx, ry, INK);
    oval(x + lx * 7 - 4, eyeY + ly * 6 - 7, 4.5, 5.5, "#fff");
  };
  const arcEye = (x: number) => stroke([[x - 17, eyeY + 6], [x, eyeY - 18], [x + 17, eyeY + 6]], 10);
  const closedEye = (x: number) => stroke([[x - 17, eyeY - 2], [x, eyeY + 12], [x + 17, eyeY - 2]], 9);
  const brows = (lIn: number, lOut: number, y = 70, w = 11) => {
    stroke([[L - 24, y + lOut], [L + 20, y + lIn]], w);
    stroke([[R + 24, y + lOut], [R - 20, y + lIn]], w);
  };
  const openMouth = (x: number, y: number, rx: number, ry: number) => {
    oval(x, y, rx, ry, "#4a1618");
    g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.clip();
    oval(x, y + ry * 0.75, rx * 0.75, ry * 0.55, "#e2646a");
    g.restore();
  };
  const grinMouth = (w: number, d: number) => {
    g.fillStyle = "#4a1618"; g.beginPath(); g.moveTo(128 - w, 160);
    g.quadraticCurveTo(128, 160 + d * 2, 128 + w, 160); g.closePath(); g.fill();
    g.fillStyle = "#fff"; g.fillRect(128 - w * 0.7, 161, w * 1.4, 9);
  };
  const talkMouth = (y = 170) => { if (talk > 0) { openMouth(128, y, 15 + talk * 4, 6 + talk * 9); return true; } return false; };
  const blush = () => { oval(56, 148, 19, 11, "rgba(235,110,110,0.32)"); oval(200, 148, 19, 11, "rgba(235,110,110,0.32)"); };

  switch (e) {
    case "neutral": dot(L); dot(R); if (!talkMouth()) stroke([[112, 170], [144, 170]], 9); break;
    case "blank": oval(L, eyeY, 9, 9, INK); oval(R, eyeY, 9, 9, INK); if (!talkMouth()) stroke([[106, 172], [150, 172]], 8); break;
    case "smile": dot(L); dot(R); blush(); if (!talkMouth()) stroke([[98, 160], [128, 190], [158, 160]], 10); break;
    case "soft": closedEye(L); closedEye(R); blush(); if (!talkMouth()) stroke([[108, 166], [128, 182], [148, 166]], 9); break;
    case "grin": dot(L); dot(R); brows(-4, 0, 70, 9); grinMouth(42, 26); break;
    case "laugh": arcEye(L); arcEye(R); blush(); grinMouth(46, 34 + talk * 4); break;
    case "sad":
      brows(-12, 8, 72, 9); dot(L, 14, 17); dot(R, 14, 17);
      if (!talkMouth(178)) stroke([[104, 184], [128, 166], [152, 184]], 9);
      break;
    case "cry":
    case "pray": {
      brows(-16, 10, 70, 10);
      if (e === "cry") { closedEye(L); closedEye(R); } else { dot(L, 16, 19); dot(R, 16, 19); oval(L + 5, eyeY + 6, 3, 3, "#fff"); oval(R + 5, eyeY + 6, 3, 3, "#fff"); }
      if (!talkMouth(180)) stroke([[104, 186], [128, 164], [152, 186]], 9);
      const drop = (x: number, y: number, r: number) => {
        g.fillStyle = "#7fd4ff"; g.beginPath(); g.moveTo(x, y - r * 1.8);
        g.quadraticCurveTo(x + r * 1.2, y, x, y + r); g.quadraticCurveTo(x - r * 1.2, y, x, y - r * 1.8); g.fill();
      };
      stroke([[L, eyeY + 20], [L - 4, eyeY + 44 + tear * 60]], 7, "rgba(127,212,255,0.75)");
      stroke([[R, eyeY + 20], [R + 4, eyeY + 30 + tear * 40]], 6, "rgba(127,212,255,0.55)");
      drop(L - 4, eyeY + 48 + tear * 60, 11);
      break;
    }
    case "determined": brows(12, -8, 74, 13); dot(L); dot(R); if (!talkMouth()) stroke([[108, 172], [148, 170]], 10); break;
    case "o": brows(12, -8, 72, 13); dot(L); dot(R); openMouth(128, 174, 19, 23); break;
    case "shout": brows(13, -9, 70, 14); dot(L, 12, 14); dot(R, 12, 14); openMouth(128, 178, 36, 30); break;
    case "shocked":
      brows(-10, -6, 58, 9);
      oval(L, eyeY, 22, 25, "#fff"); oval(R, eyeY, 22, 25, "#fff");
      g.lineWidth = 6; g.strokeStyle = INK;
      for (const x of [L, R]) { g.beginPath(); g.ellipse(x, eyeY, 22, 25, 0, 0, Math.PI * 2); g.stroke(); oval(x + lx * 7, eyeY + ly * 6, 8, 9, INK); }
      openMouth(128, 182, 17, 24);
      break;
    case "smug":
      stroke([[L - 22, 76], [L + 20, 74]], 10); stroke([[R - 20, 60], [R + 4, 46], [R + 24, 58]], 10);
      oval(L + 6, eyeY + 4, 13, 12, INK); oval(R + 6, eyeY + 4, 13, 12, INK);
      stroke([[L - 18, eyeY - 8], [L + 22, eyeY - 8]], 9); stroke([[R - 18, eyeY - 8], [R + 22, eyeY - 8]], 9);
      if (!talkMouth()) stroke([[104, 172], [140, 180], [164, 156]], 10);
      break;
    case "sigma":
      brows(8, -4, 74, 14); stroke([[L - 18, eyeY], [L + 18, eyeY - 2]], 14); stroke([[R - 18, eyeY - 2], [R + 18, eyeY]], 14);
      oval(128, 172, 17, 12, "#a8545a"); stroke([[110, 172], [146, 172]], 5);
      break;
    case "nervous":
      brows(-8, 4, 68, 9); dot(L, 11, 13); dot(R, 11, 13);
      stroke([[98, 172], [113, 162], [128, 174]], 8); stroke([[128, 174], [143, 162], [158, 172]], 8);
      oval(214, 80, 10, 15, "#8fd8ff"); oval(214, 70, 5, 8, "#8fd8ff");
      break;
    case "worried": brows(-10, 6, 70, 9); dot(L); dot(R); if (!talkMouth()) stroke([[108, 180], [128, 170], [148, 180]], 9); break;
    case "sleep": closedEye(L); closedEye(R); if (!talkMouth()) oval(128, 172, 9, 11, "#4a1618"); break;
    case "wink": dot(L); arcEye(R); blush(); if (!talkMouth()) stroke([[100, 162], [128, 188], [158, 156]], 10); break;
    case "awe":
      brows(-8, -4, 62, 9);
      for (const x of [L, R]) { oval(x, eyeY, 19, 22, INK); oval(x - 6, eyeY - 8, 8, 9, "#fff"); oval(x + 7, eyeY + 8, 4, 4, "#fff"); }
      blush(); openMouth(128, 174, 14, 16);
      break;
  }
}
