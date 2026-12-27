// Original blocky character: rounded blocks, drawn face, poseable limbs. Pure per-frame posing.
import * as THREE from "three";
import { box, cone, cyl, ball, group, mat, basic, canvasTex, plane, clamp } from "./kit";
import { Expr, faceTexture } from "./face";

export type Look = {
  skin?: string; shirt: string; sleeve?: string; pants: string; shoes?: string;
  hair?: string; hairStyle?: "spiky" | "short" | "long" | "pigtails" | "bun" | "swoop" | "bald";
  hat?: "party" | "fire" | "chief" | "headband" | "beanie" | "mayor" | "none"; hatColor?: string; letter?: string;
  stripes?: boolean; hoodie?: boolean; glasses?: boolean; shades?: boolean; star?: boolean; mustache?: boolean; size?: number;
};

const SKINS = ["#f4caa6", "#e8b48c", "#c98e62", "#9c6644", "#f7d7bd"];
export const skinTone = (i: number) => SKINS[i % SKINS.length];

export class Char {
  root = new THREE.Group();
  body: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group; armR: THREE.Group; legL: THREE.Group; legR: THREE.Group;
  handL: THREE.Group; handR: THREE.Group;
  faceMesh: THREE.Mesh;
  faceMat: THREE.MeshBasicMaterial;
  hatGroup: THREE.Group;
  shades?: THREE.Group;
  size: number;

  constructor(public look: Look, parent?: THREE.Object3D) {
    const skin = look.skin ?? SKINS[0], sleeve = look.sleeve ?? look.shirt, shoes = look.shoes ?? "#2b2e3a";
    this.size = look.size ?? 1;
    this.root.scale.setScalar(this.size);
    this.body = group(this.root);
    // legs pivot at the hips (y = 2)
    const leg = (x: number) => {
      const g = group(this.body, x, 2.0, 0);
      box(g, 0.9, 1.75, 0.94, look.pants, 0, -0.86, 0, 0.14);
      box(g, 0.94, 0.34, 1.06, shoes, 0, -1.84, 0.05, 0.12);
      return g;
    };
    this.legL = leg(-0.49); this.legR = leg(0.49);
    this.torso = group(this.body, 0, 2.0, 0);
    box(this.torso, 1.95, 1.95, 1.04, look.shirt, 0, 0.99, 0, 0.2);
    if (look.stripes) for (const y of [0.45, 0.72]) box(this.torso, 1.99, 0.11, 1.08, mat("#f2e96b", { emissive: "#6b661f" }), 0, y, 0, 0.04);
    if (look.hoodie) {
      box(this.torso, 1.1, 0.5, 0.12, shade(look.shirt, -0.1), 0, 0.5, 0.52, 0.06);
      box(this.torso, 1.4, 0.34, 0.5, shade(look.shirt, -0.06), 0, 1.9, -0.45, 0.14);
      for (const x of [-0.18, 0.18]) box(this.torso, 0.07, 0.55, 0.05, "#f4f1ea", x, 1.55, 0.54, 0.02);
    }
    if (look.star) {
      const t = canvasTex(128, 128, (g) => {
        g.fillStyle = "#ffe36b"; g.beginPath();
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 24 : 58; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
        g.fill();
      });
      plane(this.torso, 0.7, 0.7, new THREE.MeshBasicMaterial({ map: t, transparent: true }), 0, 1.15, 0.53);
    }
    const arm = (side: number) => {
      const g = group(this.torso, side * 1.45, 1.72, 0);
      box(g, 0.92, 0.82, 1.0, sleeve, 0, -0.14, 0, 0.17);
      box(g, 0.84, 1.12, 0.9, skin, 0, -1.08, 0, 0.17);
      const hand = group(g, 0, -1.68, 0.1);
      return [g, hand] as const;
    };
    [this.armL, this.handL] = arm(-1);
    [this.armR, this.handR] = arm(1);
    this.head = group(this.torso, 0, 1.98, 0);
    cyl(this.head, 0.22, 0.22, 0.2, skin, 0, 0.05, 0);
    box(this.head, 1.3, 1.22, 1.24, skin, 0, 0.72, 0, 0.38);
    this.faceMat = new THREE.MeshBasicMaterial({ map: faceTexture("neutral"), transparent: true, depthWrite: false, fog: true });
    this.faceMat.color.set("#f1ece8");
    this.faceMesh = plane(this.head, 1.14, 1.14, this.faceMat, 0, 0.7, 0.632);
    this.hatGroup = group(this.head);
    this.buildHair();
    this.buildHat();
    if (look.glasses) {
      for (const x of [-0.29, 0.29]) {
        const r = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 24), mat("#40404a"));
        r.position.set(x, 0.78, 0.66); this.head.add(r);
      }
      box(this.head, 0.2, 0.04, 0.04, "#40404a", 0, 0.8, 0.66, 0.01);
    }
    if (look.mustache) box(this.head, 0.44, 0.1, 0.1, look.hair ?? "#4a2f22", 0, 0.62, 0.65, 0.045);
    if (look.shades) {
      this.shades = group(this.head, 0, 0.8, 0.68);
      for (const x of [-0.3, 0.3]) box(this.shades, 0.48, 0.27, 0.08, "#0b0b10", x, 0, 0, 0.07);
      box(this.shades, 0.18, 0.07, 0.06, "#0b0b10", 0, 0.07, 0, 0.02);
      for (const x of [-0.45, 0.22]) box(this.shades, 0.14, 0.05, 0.02, basic("#ffffff"), x, 0.05, 0.05, 0.01, false);
    }
    parent?.add(this.root);
  }

  private buildHair() {
    const { hairStyle = "short", hair = "#5a3826", hat } = this.look;
    const h = this.head, covered = hat === "fire" || hat === "chief" || hat === "beanie";
    if (hairStyle === "bald") return;
    if (!covered) box(h, 1.38, 0.34, 1.34, hair, 0, 1.32, -0.02, 0.16);
    box(h, 1.38, 0.9, 0.34, hair, 0, 0.92, -0.54, 0.15);
    for (const x of [-0.64, 0.64]) box(h, 0.14, 0.62, 0.8, hair, x, 1.02, -0.18, 0.06);
    if (covered) return;
    if (hairStyle === "spiky") {
      const spikes: [number, number, number, number, number][] = [
        [-0.42, 1.6, 0.34, 0.5, 0.35], [0.0, 1.72, 0.36, 0.55, 0.0], [0.42, 1.62, 0.3, 0.5, -0.4],
        [-0.3, 1.68, -0.14, -0.1, 0.4], [0.28, 1.72, -0.12, -0.1, -0.3], [0.02, 1.62, -0.45, -0.6, 0.05], [-0.5, 1.5, -0.3, -0.3, 0.8], [0.52, 1.5, -0.28, -0.3, -0.8],
      ];
      for (const [x, y, z, rx, rz] of spikes) { const c = cone(h, 0.3, 0.62, hair, x, y, z, 7); c.rotation.set(rx, 0, rz); }
    } else if (hairStyle === "swoop") {
      const b = box(h, 1.3, 0.44, 0.6, hair, 0.08, 1.48, 0.36, 0.22); b.rotation.z = -0.16;
      box(h, 0.4, 0.34, 0.4, hair, -0.52, 1.34, 0.46, 0.16);
    } else if (hairStyle === "long") {
      box(h, 1.46, 1.55, 0.36, hair, 0, 0.55, -0.56, 0.17);
      for (const x of [-0.69, 0.69]) box(h, 0.2, 1.3, 0.8, hair, x, 0.68, -0.14, 0.09);
      box(h, 1.3, 0.24, 0.24, hair, 0, 1.3, 0.55, 0.1);
    } else if (hairStyle === "pigtails") {
      box(h, 1.3, 0.24, 0.24, hair, 0, 1.3, 0.55, 0.1);
      for (const x of [-1, 1]) {
        ball(h, 0.34, hair, x * 0.9, 1.12, -0.12);
        const c = cone(h, 0.27, 0.8, hair, x * 1.02, 0.62, -0.12, 10); c.rotation.z = Math.PI + x * 0.22;
        ball(h, 0.12, "#ff7aa8", x * 0.72, 1.18, 0.02);
      }
    } else if (hairStyle === "bun") {
      ball(h, 0.42, hair, 0, 1.68, -0.28);
      box(h, 1.3, 0.2, 0.22, hair, 0, 1.3, 0.55, 0.09);
    } else {
      box(h, 1.24, 0.2, 0.26, hair, 0, 1.34, 0.52, 0.09);
    }
  }

  private buildHat() {
    const { hat = "none", hatColor, letter } = this.look;
    const g = this.hatGroup;
    if (hat === "party") {
      const c = cone(g, 0.42, 0.95, hatColor ?? "#46c28f", 0, 1.9, 0, 18); c.rotation.z = -0.08;
      ball(g, 0.14, "#f7f3ea", 0.04, 2.38, 0);
      cyl(g, 0.45, 0.45, 0.09, "#f2c94c", 0, 1.47, 0);
    } else if (hat === "fire" || hat === "chief") {
      const col = hatColor ?? (hat === "chief" ? "#f4f1ea" : "#e5533d");
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.78, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat(col));
      dome.position.set(0, 1.3, -0.02); dome.scale.set(1, 0.9, 1); dome.castShadow = true; g.add(dome);
      cyl(g, 0.95, 0.95, 0.1, col, 0, 1.31, -0.08, 28);
      box(g, 0.14, 0.2, 1.3, col, 0, 2.0, -0.05, 0.06);
      box(g, 0.44, 0.44, 0.1, "#f2c14e", 0, 1.66, 0.7, 0.1);
    } else if (hat === "headband") {
      box(g, 1.4, 0.24, 1.34, hatColor ?? "#e0453f", 0, 1.18, 0, 0.09);
      if (letter) {
        const t = canvasTex(64, 64, (c) => { c.fillStyle = "#fff"; c.font = "900 52px Nunito"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(letter, 32, 35); });
        plane(g, 0.26, 0.26, new THREE.MeshBasicMaterial({ map: t, transparent: true }), 0, 1.18, 0.68);
      }
    } else if (hat === "beanie") {
      box(g, 1.42, 0.62, 1.36, hatColor ?? "#6c5ce7", 0, 1.4, -0.01, 0.3);
      box(g, 1.46, 0.2, 1.4, shade(hatColor ?? "#6c5ce7", -0.12), 0, 1.18, -0.01, 0.08);
    } else if (hat === "mayor") {
      cyl(g, 0.56, 0.6, 1.05, hatColor ?? "#1d1f2b", 0, 1.98, 0);
      cyl(g, 0.95, 0.95, 0.1, hatColor ?? "#1d1f2b", 0, 1.46, 0, 28);
      cyl(g, 0.61, 0.62, 0.2, "#e9b949", 0, 1.62, 0);
    }
  }

  /** Back to a neutral standing pose. Called every frame before the shot poses the character. */
  reset() {
    this.root.visible = false;
    this.root.position.set(0, 0, 0);
    this.root.rotation.set(0, 0, 0);
    this.root.scale.setScalar(this.size);
    for (const g of [this.body, this.torso, this.head, this.armL, this.armR, this.legL, this.legR]) g.rotation.set(0, 0, 0);
    this.body.position.set(0, 0, 0);
    this.legL.position.x = -0.49; this.legR.position.x = 0.49;
    this.armL.rotation.z = -0.04; this.armR.rotation.z = 0.04;
    this.hatGroup.visible = true;
    if (this.shades) { this.shades.visible = false; this.shades.position.set(0, 0.8, 0.68); }
    this.face("neutral");
  }

  show(x: number, z: number, ry = 0, y = 0) {
    this.root.visible = true;
    this.root.position.set(x, y, z);
    this.root.rotation.y = ry;
    return this;
  }

  face(e: Expr, o: Parameters<typeof faceTexture>[1] = {}) {
    this.faceMat.map = faceTexture(e, o);
    return this;
  }

  /** World position of the top of the head (for stickers). */
  top(y = 2.2) {
    this.root.updateWorldMatrix(true, true);
    return this.head.localToWorld(new THREE.Vector3(0, y, 0));
  }
  hand(which: "L" | "R" = "R") {
    this.root.updateWorldMatrix(true, true);
    return (which === "L" ? this.handL : this.handR).getWorldPosition(new THREE.Vector3());
  }
}

export function shade(hex: string, amt: number) {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, clamp(hsl.l + amt));
  return "#" + c.getHexString();
}
