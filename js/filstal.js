// Wahrzeichen im mittleren Filstal und auf der Alb darüber, frei nachgebaut an ihrer wirklichen Stelle: Fernmeldeturm Schnittlingen, Messelstein mit Kreuz und Mast, Skilift und Startrampe am Messelberg, Messmasten.
// Lage, Höhe und Umriss stammen aus Oberflächenmodell und OpenStreetMap; Burgen, Kirchen und Häuser kommen ohnehin aus den Geodaten
import * as T from 'three';
import { C, terrain, inFils } from './assets.js';
import { Batch } from './props.js';
import { bohlen } from './spots.js';
const V = (x, y, z) => new T.Vector3(x, y, z), Yq = a => new T.Quaternion().setFromAxisAngle(V(0, 1, 0), a), M4 = (x, y, z, ry = 0) => new T.Matrix4().compose(V(x, y, z), Yq(ry), V(1, 1, 1));
const BETON = [.60, .60, .57], GRAU = [.46, .47, .47], STAHL = [.45, .47, .49], ROT = [.62, .06, .04], WEISS = [.82, .82, .80], HOLZ = [.30, .19, .10], SAND = [.62, .57, .47];
export const TURM = { x: 35035.6, z: 15305, y: 493.7 }, MAST = { x: 32494.2, z: 12458.6, y: 508.3 }, KREUZ8 = { x: 32493, z: 12444, y: 509.1, a: .5 }, MESS = [[33052, 15241, 422.2], [32797, 15257, 424.8], [32750, 15391, 424.5], [33019, 15381, 424.7]],
  LIFT = [[32128, 12049, 273.1], [32164, 12093, 280.4], [32229, 12178, 302.8], [32298, 12270, 330.2], [32321, 12299, 341.2]], RAMPE = { x: 33090, z: 13648 };
// Skateplatz Donzdorf und Bikeplatz Gingen: Lage aus OpenStreetMap, die Elemente darauf sind erfunden
const ERDE = [.30, .20, .12];
export const PLAETZE8 = [
  { k: 'quarter', x: 29750.6, z: 13455, yaw: -1.96, l: 2.8, w: 8, h: 1.5, name: 'Quarter' }, { k: 'quarter', x: 29760.8, z: 13478.4, yaw: 1.18, l: 2.8, w: 7, h: 1.4, name: 'Quarter' }, { k: 'pyr', x: 29757.6, z: 13466, yaw: 1.18, l: 6.6, w: 4.6, h: .75, flat: .3 }, { k: 'box', x: 29751.6, z: 13467.4, yaw: 1.18, l: 5, w: .8, h: .42, name: 'Ledge' }, { k: 'rail', x0: 29746.6, z0: 13464.8, x1: 29749.2, z1: 13471, h: .42, name: 'Flatbar' }];
for (const [s, v, l, w, h] of [[-15, -5, 5.2, 4.2, .75], [-4, -5, 5.4, 4.2, .9], [8, -5, 5.6, 4.4, 1.05], [-14, 5.2, 5.4, 4.2, .85], [-2, 5.2, 5.6, 4.4, 1.05], [11, 5.2, 5.8, 4.4, 1.2]]) PLAETZE8.push({ k: 'dach', x: 29356.7 + s * .826 + v * .565, z: 16798.7 - s * .565 + v * .826, yaw: -.6, l, w, h, col: ERDE, name: 'Erdhügel' });
const lathe = (P, n = 40) => new T.LatheGeometry(P.map(([r, y]) => new T.Vector2(r, y)), n);
export class Filstal {
  constructor(scene, mats, sp) { this.scene = scene; this.mats = mats; this.fertig = new Set(); sp.streifen(KREUZ8.x - 5, KREUZ8.z, 1, 0, 10, 5); sp.streifen(RAMPE.x - 24, RAMPE.z, 1, 0, 34, 6); for (let i = 0; i < 4; i++) { const [a, b] = LIFT[i], [c, d] = LIFT[i + 1], l = Math.hypot(c - a, d - b); sp.streifen(a, b, (c - a) / l, (d - b) / l, l, 2.4); } this.fern = this.weit(); this.fern.visible = false; scene.add(this.fern); }
  // Gittermast mit rechteckigem Querschnitt, rot und weiß gestreift
  gitter(B, x, y, z, H, w0, w1, streifen, dick = .09) { const W = h => w0 + (w1 - w0) * Math.min(1, h / (H * .9)), K = [[1, 1], [1, -1], [-1, -1], [-1, 1]], P = (k, h) => V(x + K[k][0] * W(h), y + h, z + K[k][1] * W(h)); for (let h = 0; h < H - .1;) { const e = Math.min(H, h + Math.max(2.4, W(h) * 3.2)), c = Math.floor(h / streifen) % 2 ? WEISS : ROT; for (let j = 0; j < 4; j++) { const n = (j + 1) % 4; B.tube('steel', P(j, h), P(j, e), dick, c, 5); B.tube('steel', P(j, h), P(n, e), dick * .5, c, 4); B.tube('steel', P(j, e), P(n, e), dick * .5, c, 4); } h = e; } }
  // --- Von weitem sichtbar ---
  weit() {
    const g = new T.Group(), B = new Batch();
    // Fernmeldeturm Schnittlingen: Betonschaft, breite Plattform in 83 m, darüber die Kanzel, Antennenmast bis 124 m
    { const { x, y, z } = TURM; B.geo('conc', lathe([[4.1, -2], [3.6, 8], [3.1, 40], [2.8, 76], [2.8, 92]]), M4(x, y, z), BETON); B.geo('conc', lathe([[2.9, 77.4], [6.5, 80.6], [12.1, 82.2], [12.1, 83], [2.8, 83.1]], 56), M4(x, y, z), BETON); B.geo('conc', lathe([[2.9, 83], [8.1, 83.6], [8.7, 85], [8.7, 86.1]], 56), M4(x, y, z), WEISS); B.geo('steel', lathe([[8.62, 86.1], [8.62, 88.5]], 56), M4(x, y, z), [.10, .13, .16]); B.geo('conc', lathe([[8.7, 88.5], [8.7, 91.2], [8.3, 91.6], [0, 91.8]], 56), M4(x, y, z), WEISS);
      for (const [h, r] of [[83, 12], [91.6, 8.3]]) { for (const [q, t] of [[.55, .04], [1.1, .055]]) B.geo('steel', new T.TorusGeometry(r - .1, t, 6, 56).rotateX(Math.PI / 2), M4(x, y + h + q, z), STAHL); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832, X = x + Math.cos(a) * (r - .1), Z = z + Math.sin(a) * (r - .1); B.tube('steel', V(X, y + h, Z), V(X, y + h + 1.1, Z), .04, STAHL, 5); } }
      for (const [w, h, r] of [[.5, 85.2, 1.6], [1.5, 84.9, 1.2], [2.9, 85, 1.5], [4.2, 84.8, 1.1], [5.3, 85.1, 1.4]]) { const d = V(Math.cos(w), 0, Math.sin(w)), p = V(x, y + h, z).addScaledVector(d, 10.6); B.geo('conc', new T.CylinderGeometry(r, r, .6, 28).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d)), new T.Matrix4().setPosition(p), WEISS); B.tube('steel', V(p.x, y + 83, p.z), p, .09, STAHL, 6); }
      B.geo('conc', new T.CylinderGeometry(2.4, 2.7, 9, 28), M4(x, y + 96.2, z), BETON); for (let i = 0; i < 6; i++) B.geo('steel', new T.CylinderGeometry(1.05 - i * .13, 1.15 - i * .13, 3.9, 16), M4(x, y + 102.6 + i * 3.9, z), i & 1 ? WEISS : ROT); }
    // Messmasten auf der Hochfläche: schlanke Gitter, 100 m hoch
    for (const [x, z, y] of MESS) this.gitter(B, x, y, z, 100, .42, .42, 12, .055);
    // Mast am Messelstein und das Kreuz daneben
    { const { x, y, z } = MAST; this.gitter(B, x, y - .4, z, 23, 1.05, .45, 6, .08); for (const [a, h] of [[.4, 18.5], [2.6, 20], [4.5, 19]]) B.box('conc', V(x + Math.cos(a) * .9, y + h, z + Math.sin(a) * .9), V(.25, 1.9, .3), Yq(-a), WEISS); }
    { const { x, y, z, a } = KREUZ8, q = Yq(-a), P = (u, h) => V(x + Math.cos(a) * u, y + h, z + Math.sin(a) * u); B.box('wood', P(0, 3), V(.34, 6.4, .3), q, HOLZ); B.box('wood', P(0, 4.7), V(2.7, .32, .28), q, HOLZ); }
    B.build(g, this.mats); return g;
  }
  // --- Je Kachel: Kollision und alles, was man nur von nahem sieht ---
  bau(world, c) {
    if (!inFils(c.x + 1, c.z + 1)) return; const hier = (x, z) => Math.floor(x / C) === c.cx && Math.floor(z / C) === c.cz, k = c.cx + ',' + c.cz, neu = !this.fertig.has(k), B = new Batch(); let n = 0; world.begin(c);
    if (hier(TURM.x, TURM.z)) { world.pole(TURM.x, TURM.z, 4.1, TURM.y + 83, 'burg'); n++; }
    for (const [x, z, y] of MESS) if (hier(x, z)) { world.pole(x, z, .7, y + 90, 'mast'); B.box('conc', V(x, terrain(x, z) + .1, z), V(2.2, .9, 2.2), Yq(0), GRAU); n++; }
    if (hier(MAST.x, MAST.z)) { world.pole(MAST.x, MAST.z, 1.5, MAST.y + 20, 'mast'); n++; }
    if (hier(KREUZ8.x, KREUZ8.z)) { const { x, z, a } = KREUZ8, y = terrain(x, z); B.box('stone', V(x, y + .1, z), V(2.4, .9, 2), Yq(-a), SAND); world.boxSegs(x, z, a, 2.4, 2, y - 1, y + .5, 'burg'); world.pole(x, z, .3, y + 6, 'holz'); for (const s of [-1, 1]) { const P = u => V(x + Math.cos(a) * u - Math.sin(a) * s * .98, y + .57, z + Math.sin(a) * u + Math.cos(a) * s * .98); world.rail([P(-1.15), P(1.15)], 'Kreuzsockel'); } n++; }
    if (hier(LIFT[4][0], LIFT[4][1])) { this.lift(B, world); n++; }
    if (hier(RAMPE.x, RAMPE.z)) { this.rampe(B, world); n++; }
    world.end(); if (n && neu) { this.fertig.add(k); B.build(this.scene, this.mats); }
  }
  // Schlepplift am Messelberg: Stützen und Seil. Über den Holzsteg an der Bergstation kommt man aufs Seil und rutscht den ganzen Hang hinab
  lift(B, world) {
    const G = LIFT.map(([x, z, y]) => V(x, y, z)), D = i => { const a = LIFT[Math.max(0, i - 1)], b = LIFT[Math.min(4, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return V((b[0] - a[0]) / l, 0, (b[1] - a[1]) / l); }, H = [3.2, 6.6, 6.8, 6.6, 3.0], R = [[], []];
    for (let i = 0; i < 5; i++) { const p = G[i], d = D(i), s = V(-d.z, 0, d.x), e = i % 4 === 0, h = H[i]; if (e) { B.tube('steel', p.clone().setY(p.y - .6), p.clone().setY(p.y + h), .24, [.10, .26, .16], 12); B.geo('steel', new T.TorusGeometry(1.05, .07, 8, 36).rotateX(Math.PI / 2), M4(p.x, p.y + h, p.z), STAHL); world.pole(p.x, p.z, .3, p.y + h - .5, 'mast'); } else { B.tube('steel', p.clone().setY(p.y - .6), p.clone().setY(p.y + h), .17, [.10, .26, .16], 12); B.tube('steel', V(p.x, p.y + h, p.z).addScaledVector(s, -1.15), V(p.x, p.y + h, p.z).addScaledVector(s, 1.15), .08, [.10, .26, .16], 8); world.pole(p.x, p.z, .22, p.y + h - .4, 'mast'); } for (const k of [0, 1]) R[k].push(V(p.x, p.y + h + .1, p.z).addScaledVector(s, k ? 1.05 : -1.05)); }
    for (const k of [0, 1]) { const Q = []; for (let i = 0; i < 4; i++) { const a = R[k][i], b = R[k][i + 1], L = a.distanceTo(b); for (let j = 0; j < 8; j++) { const t = j / 8; Q.push(V(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - 4 * t * (1 - t) * L * .012, a.z + (b.z - a.z) * t)); } } Q.push(R[k][4]); for (let i = 1; i < Q.length; i++) B.tube('steel', Q[i - 1], Q[i], .035, [.08, .08, .08], 6); world.rail(Q.reverse(), 'Liftseil').auto = true;
      if (k) continue; const d = D(4), e = R[0][4], P = [e.clone().addScaledVector(d, 13), e.clone().addScaledVector(d, .9)]; P[0].y = terrain(P[0].x, P[0].z) + .04; P[1].y = e.y + .1; bohlen(B, world, P, 1.1); }
  }
  // Hölzerne Startrampe über dem Hang, für Gleitschirm und weite Sprünge
  rampe(B, world) { const { x, z } = RAMPE, y = terrain(x, z), P = [V(x + 1.5, terrain(x + 1.5, z) + .05, z), V(x - 6, y - .7, z), V(x - 13, y - 1.35, z)]; bohlen(B, world, P, 2.2, { rand: ROT }); }
  update(p) { this.fern.visible = p.x > 21500 && p.x < 40000 && p.z > 5000 && p.z < 26000; }
}
