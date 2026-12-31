// Menschen und Hunde: viele Figuren auf einmal zeichnen. Die Bewegungen liegen als Knochenlagen je Bild in einer Textur, die Grafikkarte verformt die Figuren selbst
// Figuren und Bewegungen: Microsoft Rocketbox (MIT), vereinfacht
import * as T from 'three';
import { json } from './assets.js';
import { tex } from './gfx.js';
const NB = 22, EXTRA = 8, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), AX = V(1, 0, 0);
const roh = (s, A) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return new A(u.buffer); };
// Hunde laufen nach eigener Rechnung: Winkel in Laufrichtung je Knochen, Zeit t 0 bis 1
const HUND = {
  stehen: [32, 2.4, (k, t) => k === 'Tail' ? 0 : k === 'Head' ? Math.sin(t * 6.283) * .06 : 0, 0],
  gehen: [16, .62, (k, t) => bein(k, t, .42, .5, false), .012],
  laufen: [12, .40, (k, t) => bein(k, t, .85, .9, true), .06] };
function bein(k, t, a, b, galopp) { const m = /^([LR])_(UpperArm|Forearm|Hand|Thigh|Calf|Foot)$/.exec(k); if (!m) return galopp && /^Spine/.test(k) ? Math.sin(t * 6.283) * .07 : 0; const vorn = /Arm|Hand|arm/.test(m[2]), l = m[1] === 'L', ph = (galopp ? (vorn ? .5 : 0) + (l ? .08 : -.05) : (l === vorn ? 0 : .5)) + t, w = ph * 6.283, s = Math.sin(w), h = Math.max(0, Math.cos(w)); return /UpperArm|Thigh/.test(m[2]) ? s * a : /Forearm/.test(m[2]) ? -h * b * 1.2 : /Calf/.test(m[2]) ? h * b : h * b * .5; }
const HK = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Neck1', 'Neck2', 'Head', 'L_UpperArm', 'L_Forearm', 'L_Hand', 'R_UpperArm', 'R_Forearm', 'R_Hand', 'L_Thigh', 'L_Calf', 'L_Foot', 'R_Thigh', 'R_Calf', 'R_Foot', 'Tail', 'Tail2'];
const VS = /* glsl */`attribute vec4 iP,iA,sI,sG; uniform highp sampler2D uK;
 mat4 knochen(){ mat4 m=mat4(0.); int a=int(iA.x), b=int(iA.y); for(int i=0;i<3;i++){ float w=sG[i]; if(w<.01) continue; int k=int(sI[i])*3; for(int r=0;r<3;r++) m[r]+=w*mix(texelFetch(uK,ivec2(k+r,a),0),texelFetch(uK,ivec2(k+r,b),0),iA.z); } return m; }
 vec3 drehy(vec3 p){ float s=sin(iP.w), c=cos(iP.w); return vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s); }`;
const umbau = (uK, tief) => s => { s.uniforms.uK = uK; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VS).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal=drehy(objectNormal*mat3(knochen()));').replace('#include <begin_vertex>', 'vec3 transformed=drehy((vec4(position,1.)*knochen()).xyz*iA.w)+iP.xyz;'); if (tief) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', ''); };
export class Menge {
  constructor(scene, wenig) { this.scene = scene; this.wenig = wenig; this.F = []; this.fertig = false; this.org = V(); }
  async laden() {
    const [d, bild] = await Promise.all([json('data/leute/leute.json'), tex('data/leute/leute.webp')]); this.C = {}; let n = 0; for (const c of d.clip) { this.C[c.n] = { a: n, N: c.N, d: c }; n += c.N; } this.zeilen = n; this.CH = {}; let h = 0; for (const k in HUND) { this.CH[k] = { a: h, N: HUND[k][0], s: HUND[k][1] }; h += HUND[k][0]; }
    const max = this.wenig ? 8 : 14; for (const f of d.figur) { this.F.push(this.figur(f, bild, f.a === 'h' ? h : n + EXTRA, max)); await new Promise(r => setTimeout(r, 0)); }
    if (this.wenig) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); this.sch = new T.InstancedMesh(new T.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 60); this.sch.frustumCulled = false; this.sch.count = 0; this.scene.add(this.sch); this.sm = new T.Matrix4(); }
    this.fertig = true;
  }
  figur(f, bild, n, max) {
    const g = new T.InstancedBufferGeometry(), p = roh(f.p, Int16Array), o = this; g.setAttribute('position', new T.Float32BufferAttribute(Float32Array.from(p, v => v / 10000), 3)); g.setAttribute('normal', new T.BufferAttribute(roh(f.q, Int8Array), 4, true)); g.setAttribute('uv', new T.BufferAttribute(roh(f.u, Uint16Array), 2, true)); g.setAttribute('sI', new T.BufferAttribute(roh(f.s, Uint8Array), 4)); g.setAttribute('sG', new T.BufferAttribute(roh(f.g, Uint8Array), 4, true)); g.setIndex(new T.BufferAttribute(roh(f.i, Uint16Array), 1));
    const iP = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4), iA = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); for (const a of [iP, iA]) a.setUsage(T.DynamicDrawUsage); g.setAttribute('iP', iP); g.setAttribute('iA', iA); g.instanceCount = 0;
    const t = new T.DataTexture(f.a === 'h' ? this.hund(f, n) : this.mensch(f, n), NB * 3, n, T.RGBAFormat, T.FloatType); t.needsUpdate = true; const uK = { value: t }, m = new T.MeshStandardMaterial({ map: bild, roughness: .85, alphaTest: .4, side: T.DoubleSide }); m.defines = { ...m.defines, OHNE_W: '' }; m.onBeforeCompile = umbau(uK); m.customProgramCacheKey = () => 'menge';
    const q = new T.Mesh(g, m); q.frustumCulled = false; q.visible = false; q.receiveShadow = true; q.castShadow = !this.wenig; if (!this.wenig) { const dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); dm.onBeforeCompile = umbau(uK, true); dm.customProgramCacheKey = () => 'mengetief'; q.customDepthMaterial = dm; } this.scene.add(q); return { n: f.n, a: f.a, b: f.b, t, q, g, iP, iA, max, z: 0 };
  }
  // Knochenlagen eines Menschen: Weltdrehungen der Aufnahme auf den Körperbau der Figur übertragen, Füße auf den Boden gesetzt
  mensch(f, n) {
    const G = f.a, D = new Float32Array(NB * 3 * 4 * n), R = f.b.map(b => V(b[1], b[2], b[3])), RQ = f.b.map(b => new T.Quaternion(b[4], b[5], b[6], b[7]).invert()), q = new T.Quaternion(), M = new T.Matrix4(), W = R.map(() => V()), Q = R.map(() => new T.Quaternion()), s = R[0].y / .92, v = V();
    for (const k in this.C) { const c = this.C[k], A = roh(c.d[G], Int16Array), Y = roh(c.d[G + 'y'], Int16Array); let tief = 1e9; const teil = [];
      for (let i = 0; i < c.N; i++) { for (let b = 0; b < NB; b++) { const o = (i * NB + b) * 4; q.set(A[o], A[o + 1], A[o + 2], A[o + 3]).normalize(); Q[b].copy(q).multiply(RQ[b]); const e = f.b[b][0]; if (e < 0) W[b].set(k === 'gehen' || k === 'laufen' ? 0 : Y[i * 3] / 5000 * s, Y[i * 3 + 1] / 5000 * s, k === 'gehen' || k === 'laufen' ? 0 : Y[i * 3 + 2] / 5000 * s); else W[b].copy(R[b]).sub(R[e]).applyQuaternion(Q[e]).add(W[e]); } for (const b of [16, 17, 20, 21]) tief = Math.min(tief, W[b].y - R[b].y); teil.push([W.map(w => w.clone()), Q.map(w => w.clone())]); }
      teil.forEach(([W, Q], i) => { for (let b = 0; b < NB; b++) { M.makeRotationFromQuaternion(Q[b]); v.copy(R[b]).applyQuaternion(Q[b]); const e = M.elements, o = ((c.a + i) * NB * 3 + b * 3) * 4; D.set([e[0], e[4], e[8], W[b].x - v.x, e[1], e[5], e[9], W[b].y - v.y - tief, e[2], e[6], e[10], W[b].z - v.z], o); } }); } return D;
  }
  hund(f, n) {
    const D = new Float32Array(NB * 3 * 4 * n), R = f.b.map(b => V(b[1], b[2], b[3])), Q = R.map(() => new T.Quaternion()), W = R.map(() => V()), M = new T.Matrix4(), v = V(), w = [];
    for (const k in HUND) { const [N, , fn, hub] = HUND[k]; for (let i = 0; i < N; i++) { const t = i / N; for (let b = 0; b < NB; b++) { const e = f.b[b][0]; w[b] = (e < 0 ? 0 : w[e]) + fn(HK[b], t); Q[b].setFromAxisAngle(AX, w[b]); if (/^Tail/.test(HK[b])) Q[b].premultiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.sin(t * 6.283 * (k === 'stehen' ? 5 : 1)) * (k === 'stehen' ? .5 : .15))); if (e < 0) W[b].copy(R[b]).add(V(0, Math.abs(Math.sin(t * 6.283)) * hub, 0)); else W[b].copy(R[b]).sub(R[e]).applyQuaternion(Q[e]).add(W[e]); M.makeRotationFromQuaternion(Q[b]); v.copy(R[b]).applyQuaternion(Q[b]); const q = M.elements, o = ((this.CH[k].a + i) * NB * 3 + b * 3) * 4; D.set([q[0], q[4], q[8], W[b].x - v.x, q[1], q[5], q[9], W[b].y - v.y, q[2], q[6], q[10], W[b].z - v.z], o); } } } return D;
  }
  // Lage des Kopfes einer Figur in der Welt, für Larven und Mützen; Ursprung am Halsansatz
  kopf(e, M) {
    const F = this.F[e.f]; if (!F || F.a === 'h') return false; const b = F.kb ??= F.b.reduce((k, q, i) => q[2] > F.b[k][2] ? i : k, 0), c = this.C[e.k], D = F.t.image.data, u = ((e.t / c.d[F.a + 'd']) % 1 + 1) % 1 * c.N, i = Math.floor(u) % c.N, f = u - Math.floor(u), o = ((c.a + i) * NB * 3 + b * 3) * 4, q = ((c.a + (i + 1) % c.N) * NB * 3 + b * 3) * 4, v = k => D[o + k] * (1 - f) + D[q + k] * f, r = F.b[b], s = e.s || 1, C = Math.cos(e.yaw) * s, S = Math.sin(e.yaw) * s;
    const A = []; for (let k = 0; k < 3; k++) { const a = v(k * 4), d = v(k * 4 + 1), g = v(k * 4 + 2); A.push([a, d, g, v(k * 4 + 3) + a * r[1] + d * r[2] + g * r[3]]); } const X = A[0].map((a, k) => a * C + A[2][k] * S), Z = A[0].map((a, k) => -a * S + A[2][k] * C), Y = A[1].map(a => a * s); M.set(X[0], X[1], X[2], X[3] + e.x, Y[0], Y[1], Y[2], Y[3] + e.y, Z[0], Z[1], Z[2], Z[3] + e.z, 0, 0, 0, 1); return true;
  }
  // Eigene Haltungen (Skaten): je Pose Drehung und Lage aller Knochen, hinter die Bewegungen geschrieben
  haltung(f, posen) { const F = this.F[f], D = F.t.image.data, M = new T.Matrix4(), v = V(); posen.forEach(([Q, P], i) => { for (let b = 0; b < NB; b++) { M.makeRotationFromQuaternion(Q[b]); v.set(F.b[b][1], F.b[b][2], F.b[b][3]).applyQuaternion(Q[b]); const e = M.elements, o = ((this.zeilen + i) * NB * 3 + b * 3) * 4; D.set([e[0], e[4], e[8], P[b].x - v.x, e[1], e[5], e[9], P[b].y - v.y, e[2], e[6], e[10], P[b].z - v.z], o); } }); F.t.needsUpdate = true; }
  // Dauer einer Bewegung in Sekunden
  dauer(f, k) { const F = this.F[f]; return F.a === 'h' ? this.CH[k].s : this.C[k].d[F.a + 'd']; }
  start(p) { for (const f of this.F) f.z = 0; this.ns = 0; this.org.set(Math.round(p.x / 64) * 64, 0, Math.round(p.z / 64) * 64); }
  // e: { f: Figur, x, y, z, yaw, k: Bewegung, t: Zeit in s, s: Größe }
  dazu(e) {
    const F = this.F[e.f]; if (!F || F.z >= F.max) return; if (e.p) { const i = F.z++ * 4, P = F.iP.array, A = F.iA.array; P[i] = e.x - this.org.x; P[i + 1] = e.y; P[i + 2] = e.z - this.org.z; P[i + 3] = e.yaw; A[i] = this.zeilen + e.p[0]; A[i + 1] = this.zeilen + e.p[1]; A[i + 2] = e.p[2]; A[i + 3] = 1; if (this.sch && this.ns < 60) this.sch.setMatrixAt(this.ns++, this.sm.makeTranslation(e.x - this.org.x, (e.b ?? e.y) + .03, e.z - this.org.z)); return; } const h = F.a === 'h', c = h ? this.CH[e.k] : this.C[e.k], u = ((e.t / (h ? c.s : c.d[F.a + 'd'])) % 1 + 1) % 1 * c.N, a = Math.floor(u) % c.N, i = F.z++ * 4, P = F.iP.array, A = F.iA.array; P[i] = e.x - this.org.x; P[i + 1] = e.y; P[i + 2] = e.z - this.org.z; P[i + 3] = e.yaw; A[i] = c.a + a; A[i + 1] = c.a + (a + 1) % c.N; A[i + 2] = u - Math.floor(u); A[i + 3] = e.s || 1;
    if (this.sch && this.ns < 60) this.sch.setMatrixAt(this.ns++, this.sm.makeTranslation(e.x - this.org.x, (e.b ?? e.y) + .03, e.z - this.org.z));
  }
  ende() { for (const f of this.F) { f.g.instanceCount = f.z; f.q.visible = f.z > 0; if (!f.z) continue; f.q.position.copy(this.org); for (const a of [f.iP, f.iA]) { a.clearUpdateRanges(); a.addUpdateRange(0, f.z * 4); a.needsUpdate = true; } } if (this.sch) { this.sch.position.copy(this.org); this.sch.count = this.ns; this.sch.visible = this.ns > 0; this.sch.instanceMatrix.needsUpdate = true; } }
}
