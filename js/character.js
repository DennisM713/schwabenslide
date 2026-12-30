// Figur (Microsoft Rocketbox, MIT) mit Inverskinematik auf dem Brett + Skateboard-Modell
import * as T from 'three';
import { json } from './assets.js';
import { tex } from './gfx.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), UP = V(0, 1, 0), AX = V(1, 0, 0), AZ = V(0, 0, 1);
export const DECK = .097;
const m1 = new T.Matrix4(), m2 = new T.Matrix4(), bx = V(), by = V(), bz = V();
function basis(m, d, f) { by.copy(d).negate().normalize(); bz.copy(f).addScaledVector(by, -f.dot(by)); if (bz.lengthSq() < 1e-6) bz.set(0, 0, 1); bz.normalize(); bx.crossVectors(by, bz); return m.makeBasis(bx, by, bz); }
function aim(q, d0, f0, d1, f1) { basis(m1, d0, f0).transpose(); basis(m2, d1, f1).multiply(m1); return q.setFromRotationMatrix(m2); }
export async function loadCharacter() {
  const [d, bc, bn, hc, hn, op] = await Promise.all([json('data/char/character.json'), tex('data/char/body_color.jpg'), tex('data/char/body_normal.jpg', false), tex('data/char/head_color.jpg'), tex('data/char/head_normal.jpg', false), tex('data/char/opacity.png')]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(d.pos.map(v => v / 10000), 3)); g.setAttribute('normal', new T.Float32BufferAttribute(d.nor.map(v => v / 127), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(d.uv.map((v, i) => i & 1 ? 1 - v / 8192 : v / 8192), 2)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(d.si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(d.sw.map(v => v / 255), 4));
  const ix = []; d.idx.forEach((a, i) => { g.addGroup(ix.length, a.length, i); for (const v of a) ix.push(v); }); g.setIndex(ix);
  const ohne = { OHNE_W: '' }, mats = [new T.MeshStandardMaterial({ map: bc, normalMap: bn, roughness: .82 }), new T.MeshStandardMaterial({ map: hc, normalMap: hn, roughness: .62 }), new T.MeshStandardMaterial({ map: op, alphaTest: .35, side: T.DoubleSide, roughness: .8 })]; for (const m of mats) m.defines = { ...m.defines, ...ohne }; for (const m of mats) if (m.normalMap) m.normalScale.set(.9, -.9);
  return new Rider(g, mats, d.bones);
}
export class Rider {
  constructor(g, mats, B, brett = true) {
    this.B = B; this.root = new T.Group(); this.I = {}; B.forEach((b, i) => this.I[b.n] = i); this.rest = B.map(b => V(...b.o)); this.bones = B.map(b => { const o = new T.Bone(); o.name = b.n; return o; });
    const inv = this.rest.map(r => new T.Matrix4().makeTranslation(-r.x, -r.y, -r.z)), sk = new T.Skeleton(this.bones, inv); this.mesh = new T.SkinnedMesh(g, mats); for (const b of this.bones) this.root.add(b); this.root.add(this.mesh); this.mesh.bind(sk, new T.Matrix4()); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    this.P = B.map(() => V()); this.Q = B.map(() => Q()); this.par = B.map(b => b.p); if (brett) { this.board = makeBoard(); this.root.add(this.board.g); } this.c = null; this.g = V(0, 1, 0);
    const R = this.rest, I = this.I, L = (a, b) => R[I[a]].distanceTo(R[I[b]]); this.len = { th: L('L_Thigh', 'L_Calf'), sh: L('L_Calf', 'L_Foot'), ua: L('L_UpperArm', 'L_Forearm'), fa: L('L_Forearm', 'L_Hand') };
  }
  // Zweite Figur mit eigenen Knochen und eigenem Material (Geisterfahrer)
  doppel(mats) { return new Rider(this.mesh.geometry, mats, this.B); }
  vergolden(an) { this.board.gold(an); }
  child(n, q) { const i = this.I[n], p = this.par[i]; this.P[i].copy(this.rest[i]).sub(this.rest[p]).applyQuaternion(this.Q[p]).add(this.P[p]); this.Q[i].copy(q); }
  limb(a, b, c, target, pole, l1, l2, f0, qEnd) { const { I, P, Q: QQ, rest: R } = this, ia = I[a], ib = I[b], ic = I[c], h = P[ia], d = target.clone().sub(h); let L = d.length(); const M = (l1 + l2) * .995; if (L > M) { d.multiplyScalar(M / L); L = M; } if (L < .12) { d.set(0, -.12, 0); L = .12; } const u = d.clone().divideScalar(L), a1 = (l1 * l1 - l2 * l2 + L * L) / (2 * L), hh = Math.sqrt(Math.max(0, l1 * l1 - a1 * a1)), pp = pole.clone().addScaledVector(u, -pole.dot(u)).normalize(); P[ib].copy(h).addScaledVector(u, a1).addScaledVector(pp, hh); P[ic].copy(h).add(d);
    aim(QQ[ia], R[ib].clone().sub(R[ia]), f0, P[ib].clone().sub(h), pole); aim(QQ[ib], R[ic].clone().sub(R[ib]), f0, P[ic].clone().sub(P[ib]), pole); if (qEnd) QQ[ic].copy(qEnd); else QQ[ic].copy(QQ[ib]); }
  // t: Zielpose; Felder werden weich nachgeführt
  pose(t, dt, rate, up) {
    if (!this.c) this.c = { ...t }; const c = this.c, k = 1 - Math.exp(-dt * rate); for (const n in t) c[n] += (t[n] - c[n]) * (n[0] === '_' ? 1 : k); this.g.lerp(up, 1 - Math.exp(-dt * 7)).normalize();
    const { I, P, Q: QQ } = this, tilt = Q().setFromUnitVectors(UP, this.g), lean = Q().setFromAxisAngle(AZ, c.lean), base = tilt.clone().multiply(lean), E = (y, p, r = 0) => Q().setFromEuler(new T.Euler(p, y, r, 'YXZ')), ip = I.Pelvis;
    P[ip].set(c.hx, c.hy - DECK, 0).applyQuaternion(base); P[ip].y += DECK; P[ip].z += c.hz; QQ[ip].copy(base).multiply(E(c.hyaw, c.pitch * .55, c.roll)); const s = f => base.clone().multiply(E(c.hyaw + (c.cyaw - c.hyaw) * f, c.pitch * (.55 + .45 * f) + c.bend * f, c.roll * (1 - f * .6)));
    this.child('Spine', s(.25)); this.child('Spine1', s(.55)); this.child('Spine2', s(1)); this.child('Neck', base.clone().multiply(E(c.cyaw + (c.head - c.cyaw) * .4, (c.pitch + c.bend) * .55))); this.child('Head', base.clone().multiply(E(c.head, (c.pitch + c.bend) * .12 + c.nod)));
    const Z0 = V(0, 0, 1), leg = (S, x, y, z, yaw, pi) => { const f = Q().setFromEuler(new T.Euler(pi, yaw, 0, 'YXZ')), i = I[S + '_Foot'], r = this.rest[i]; this.child(S + '_Thigh', QQ[ip]); const tg = V(0, r.y, -.055).applyQuaternion(f).add(V(x, y, z)), pole = V(0, .12, 1).applyQuaternion(QQ[ip]).multiplyScalar(.75).add(V(0, .1, 1).applyQuaternion(f)).normalize(); this.limb(S + '_Thigh', S + '_Calf', S + '_Foot', tg, pole, this.len.th, this.len.sh, Z0, f); this.child(S + '_Toe0', f.clone().multiply(Q().setFromAxisAngle(AX, -Math.max(0, pi) * .8))); };
    leg('L', c.lx, c.ly, c.lz, c.lyaw, c.lp); leg('R', c.rx, c.ry, c.rz, c.ryaw, c.rp);
    const q3 = QQ[I.Spine2], arm = (S, sg, x, y, z) => { this.child(S + '_Clavicle', q3.clone().multiply(Q().setFromAxisAngle(AZ, sg * Math.max(0, y) * .5))); this.child(S + '_UpperArm', q3); const tg = V(x * sg, y, z).applyQuaternion(q3).add(P[I[S + '_UpperArm']]), pole = V(sg * .45, -.55, -.8).applyQuaternion(q3).normalize(); this.limb(S + '_UpperArm', S + '_Forearm', S + '_Hand', tg, pole, this.len.ua, this.len.fa, V(sg * .3, -.4, -.85)); };
    arm('L', 1, c.ax, c.ay, c.az); arm('R', -1, c.bx, c.by, c.bz);
    this.bones.forEach((b, i) => { b.position.copy(P[i]); b.quaternion.copy(QQ[i]); });
  }
  // Handziel in Brettkoordinaten -> brustlokal (für Grabs)
  toChest(side, x, y, z) { const q = this.Q[this.I.Spine2], s = this.P[this.I[side + '_UpperArm']]; const v = V(x, y, z).sub(s).applyQuaternion(q.clone().invert()); return side === 'L' ? [v.x, v.y, v.z] : [-v.x, v.y, v.z]; }
}
function makeBoard() {
  const g = new T.Group(), body = new T.Group(); g.add(body); const L = .405, W = .104, N = 40, M = 10, top = [], bot = [], uv = [], ix = [], wd = z => { const e = Math.max(0, Math.abs(z) - (L - W)) / W; return W * Math.sqrt(Math.max(0, 1 - e * e)); }, hy = (z, x) => { const k = Math.max(0, Math.abs(z) - .262); return k * k * 2.6 + Math.min(k, .05) * .12 + (x * x) * .55; };
  for (let i = 0; i <= N; i++) { const z = -L + 2 * L * (.5 - .5 * Math.cos(Math.PI * i / N)), w = Math.max(.002, wd(z)); for (let j = 0; j <= M; j++) { const x = -w + 2 * w * j / M; top.push(x, hy(z, x), z); bot.push(x, hy(z, x) - .0125, z); uv.push(j / M, i / N); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j; ix.push(a, a + M + 1, a + 1, a + 1, a + M + 1, a + M + 2); }
  const mk = (p, ind, mat) => { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(uv.slice(0, p.length / 3 * 2), 2)); q.setIndex(ind); q.computeVertexNormals(); const m = new T.Mesh(q, mat); m.castShadow = m.receiveShadow = true; body.add(m); return m; };
  const c = document.createElement('canvas'); c.width = 256; c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#7a1420'; x.fillRect(0, 0, 256, 1024); x.fillStyle = '#e9dcc0'; x.beginPath(); for (const [a, b] of [[0, 660], [70, 600], [128, 640], [200, 560], [256, 600], [256, 1024], [0, 1024]]) x.lineTo(a, b); x.fill(); x.fillStyle = '#5d7a36'; for (let k = 0; k < 11; k++) { x.save(); x.translate(k * 26, 760 + Math.sin(k) * 14); x.fillRect(-4, 0, 8, 300); x.restore(); } x.fillStyle = '#e9dcc0'; for (const [a, b, r] of [[110, 300, 24], [150, 300, 24], [90, 340, 24], [130, 340, 24], [170, 340, 24], [110, 380, 24], [150, 380, 24], [130, 420, 24]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } x.save(); x.translate(128, 520); x.font = '900 60px "Barlow Condensed",Arial'; x.textAlign = 'center'; x.fillText('71384', 0, 40); x.restore(); const bt = new T.CanvasTexture(c); bt.colorSpace = T.SRGBColorSpace;
  mk(top, ix, new T.MeshStandardMaterial({ color: 0x121213, roughness: .97 })); mk(bot, ix.map((_, i) => ix[i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i]), new T.MeshStandardMaterial({ map: bt, roughness: .42 }));
  const boden = body.children[1].material; const e = [], ei = []; const ring = []; for (let i = 0; i <= N; i++) ring.push(i * (M + 1)); for (let i = N; i >= 0; i--) ring.push(i * (M + 1) + M); ring.forEach(a => e.push(top[a * 3], top[a * 3 + 1], top[a * 3 + 2], bot[a * 3], bot[a * 3 + 1], bot[a * 3 + 2])); for (let i = 0; i < ring.length; i++) { const a = i * 2, b = (i + 1) % ring.length * 2; ei.push(a, a + 1, b, b, a + 1, b + 1); } mk(e, ei, new T.MeshStandardMaterial({ color: 0xb98a55, roughness: .6, side: T.DoubleSide })); body.position.y = DECK;
  const st = new T.MeshStandardMaterial({ color: 0xb9bcc0, metalness: .95, roughness: .28 }), wm = new T.MeshStandardMaterial({ color: 0xe8e2d2, roughness: .45 }), bm = new T.MeshStandardMaterial({ color: 0x333333, metalness: .8, roughness: .3 }), wheels = [];
  for (const z of [-.205, .205]) { const t = new T.Group(); t.position.set(0, -DECK, z); body.add(t); const add = (ge, m, X, Y, Z, rz = 0) => { const q = new T.Mesh(ge, m); q.position.set(X, Y, Z); q.rotation.z = rz; q.castShadow = true; t.add(q); return q; }; add(new T.BoxGeometry(.055, .010, .085), st, 0, DECK - .018, 0); add(new T.CylinderGeometry(.016, .024, .040, 10), st, 0, .055, 0); add(new T.CylinderGeometry(.013, .013, .125, 10), st, 0, .036, 0, 1.5708); add(new T.CylinderGeometry(.004, .004, .205, 8), st, 0, .027, 0, 1.5708); for (const X of [-.084, .084]) { wheels.push(add(new T.CylinderGeometry(.027, .027, .033, 20), wm, X, .027, 0, 1.5708)); wheels.push(add(new T.CylinderGeometry(.012, .012, .035, 8), bm, X, .027, 0, 1.5708)); } }
  // Goldenes Brett: Farben merken und umschalten
  const MS = new Set(); g.traverse(o => { if (o.isMesh) MS.add(o.material); }); const gold = an => { for (const m of MS) { const q = m.userData.o ||= { c: m.color.clone(), m: m.metalness, r: m.roughness, e: m.emissive.clone() }; if (q.c.getHex() === 0x121213) continue; m.color.copy(q.c); m.emissive.copy(q.e); m.metalness = q.m; m.roughness = q.r; if (an) { m.color.set(0xffb81c); m.metalness = .95; m.roughness = .22; m.emissive.set(0x4a2600); } } };
  // Motiv der Unterseite (null = Beutelsbach) und Farbe der Rollen; leuchtende Rollen strahlen bei Nacht
  const motiv = (t, neon) => { boden.map = t || bt; boden.emissiveMap = neon ? t : null; boden.emissive.set(neon ? 0xffffff : 0); boden.emissiveIntensity = neon ? .7 : 1; boden.needsUpdate = true; }, rolle = (c, e) => { wm.color.set(c); wm.emissive.set(e ? c : 0); wm.emissiveIntensity = e || 1; }; for (const m of MS) m.defines = { ...m.defines, OHNE_W: '' };
  return { g, body, wheels, gold, motiv, rolle };
}
