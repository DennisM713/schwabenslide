// Fernsicht entlang der Strecke: Blöcke von 1 km mit Höhen (8 m), Luftbild (2 m) und einfachen Häusern, je nach Lage des Spielers geladen und wieder freigegeben
import { FERNJAHR } from './jahr.js';
import * as T from 'three';
import { C, WEG, Y0, bytes, pngAus } from './assets.js';
import { ERSATZ } from './cellwork.js';
import { paket } from './paket.js';
import { U, BLK, ORTHO, bindOrtho, initFern, putFern } from './gfx.js';
import { liste } from './buildings.js';
const MAX = 40;
// Je Datei 4 × 4 Blöcke mit je drei Teilen: Höhen, Häuser, Luftbild; die zuletzt benutzten Dateien bleiben im Speicher
const PAK = new Map(); async function block(x, z) { const k = (x >> 2) + '_' + (z >> 2); let p = PAK.get(k); if (p) PAK.delete(k); else { p = bytes(`data/f3/${k}.png`).then(b => paket(b.buffer)); p.catch(() => PAK.delete(k)); } PAK.set(k, p); if (PAK.size > 6) PAK.delete(PAK.keys().next().value); const i = ((z & 3) << 2 | x & 3) * 3, d = (await p).slice(i, i + 3).map(q => new Uint8Array(q)); if (!d[2].length) throw new Error('Fernsicht fehlt ' + k); return d; }
export class Fern {
  constructor(renderer, scene, houses, Q) {
    this.r = renderer; this.h = houses; this.R = Q.fern; this.res = Q.fernT; this.on = new Map(); this.frei = Array.from({ length: MAX }, (_, i) => MAX - 1 - i); this.n = 0; this.cells = []; initFern(renderer, this.res, MAX);
    const m = this.mat = new T.MeshStandardMaterial({ roughness: 1 }); m.onBeforeCompile = s => { bindOrtho(s); s.uniforms.uM = U.fernH;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; attribute vec3 aOff; uniform highp sampler2DArray uM; varying vec2 vXZ; varying vec3 vNw; float mh(ivec2 p){ return texelFetch(uM,ivec3(clamp(p,ivec2(0),ivec2(128)),int(aOff.z)),0).r; }')
        .replace('#include <begin_vertex>', `vec3 transformed=vec3(position.x+aOff.x,0.,position.z+aOff.y); ivec2 q=ivec2(position.xz/8.+.5)+ivec2(floor(aOff.xy-floor(aOff.xy/${BLK}.)*${BLK}.)/8.+.5); transformed.y=mh(q)+position.y; vXZ=transformed.xz; vNw=normalize(vec3(mh(q-ivec2(1,0))-mh(q+ivec2(1,0)),16.,mh(q-ivec2(0,1))-mh(q+ivec2(0,1))));`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; varying vec2 vXZ; varying vec3 vNw;' + ORTHO + FERNJAHR).replace('#include <map_fragment>', 'vec3 o=orthoFar(vXZ); float green=smoothstep(.0,.07,(2.*o.g-o.r-o.b)); diffuseColor.rgb=o*mix(vec3(1.),vec3(1.05,1.06,.68),green)*1.06; diffuseColor.rgb=fernJahr(diffuseColor.rgb,o,green,vXZ,uJahr); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.45,.39)*(.75+.5*dot(o,vec3(.6,1.18,.22))),step(26000.,vXZ.x)*smoothstep(.72,.55,normalize(vNw).y)*.7);')
        .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize((viewMatrix*vec4(normalize(vNw),0.)).xyz); vec3 nonPerturbedNormal=normal;').replace('#include <normal_fragment_maps>', ''); };
    this.lod = [8, 16, 32].map(st => { const n = C / st, p = [], ix = [], K = n + 3; for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const a = Math.min(n, Math.max(0, i - 1)), b = Math.min(n, Math.max(0, j - 1)), sk = i === 0 || j === 0 || i === K - 1 || j === K - 1; p.push(a * st, sk ? -16 : 0, b * st); } for (let j = 0; j < K - 1; j++) for (let i = 0; i < K - 1; i++) { const a = j * K + i; ix.push(a, a + K, a + 1, a + 1, a + K, a + K + 1); }
      const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(p.length).fill(1), 3)); g.setIndex(ix); const off = new T.InstancedBufferAttribute(new Float32Array(MAX * 16 * 3), 3); off.setUsage(T.DynamicDrawUsage); g.setAttribute('aOff', off); g.instanceCount = 0; const me = new T.Mesh(g, m); me.frustumCulled = false; me.visible = false; me.matrixAutoUpdate = false; scene.add(me); return { g, off, me }; });
  }
  dist(b, x, z) { return Math.hypot(Math.max(b.x - x, 0, x - b.x - BLK), Math.max(b.z - z, 0, z - b.z - BLK)); }
  // Blöcke in Reichweite holen, den nächsten zuerst
  update(x, z, vx = 0, vz = 0) {
    const now = performance.now(); if (this.t && now - this.t < 250) return; this.t = now; const ax = x + vx * 8, az = z + vz * 8;
    for (const b of [...this.on.values()]) if (Math.min(this.dist(b, x, z), this.dist(b, ax, az)) > this.R + 450) this.weg(b);
    if (this.n > 1 || !this.frei.length) return; let best = null, bd = this.R; const cx = Math.floor(x / BLK), cz = Math.floor(z / BLK), n = Math.ceil(this.R / BLK) + 1;
    for (let j = cz - n; j <= cz + n; j++) for (let i = cx - n; i <= cx + n; i++) { const k = i + ',' + j, m = WEG.blk.get(k); if (m === undefined || this.on.has(k)) continue; const b = { k, m, bx: i, bz: j, x: i * BLK, z: j * BLK }, d = Math.min(this.dist(b, x, z), this.dist(b, ax, az) + 60); if (d < bd && !(this.err?.[k] > now)) { bd = d; best = b; } }
    if (best) this.hole(best);
  }
  async hole(b) {
    this.n++; this.on.set(b.k, b); b.l = this.frei.pop(); try {
      const d = await block(b.bx, b.bz), q = await pngAus(d[0]), bl = new Blob([d[2]], { type: 'image/webp' }), h = Float32Array.from(q.d, v => v / 100 + 200 - Y0), im = await createImageBitmap(bl, { colorSpaceConversion: 'none', resizeWidth: this.res, resizeHeight: this.res, resizeQuality: 'high' }), ims = [im];
      for (let s = this.res >> 1; s >= 1; s >>= 1) ims.push(await createImageBitmap(ims[ims.length - 1], { colorSpaceConversion: 'none', resizeWidth: s, resizeHeight: s, resizeQuality: 'medium' })); if (b.tot) return; putFern(this.r, b.l, ims, h); ims.forEach(m => m.close());
      b.cells = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (b.m >> (j * 4 + i) & 1) { let lo = 1e9, hi = -1e9; for (let v = 0; v <= 32; v += 2) for (let c = 0; c <= 32; c += 2) { const y = h[(j * 32 + v) * 129 + i * 32 + c]; if (y < lo) lo = y; if (y > hi) hi = y; } const x = b.x + i * C, z = b.z + j * C; b.cells.push({ x, z, l: b.l, cx: x / C, cz: z / C, b: new T.Box3(new T.Vector3(x, lo - 6, z), new T.Vector3(x + C, hi + 6, z + C)) }); }
      b.h = h; b.me = this.h.koerper([...liste(d[1], b.x, b.z)].filter(q => !ERSATZ.some(e => Math.hypot(q[0] - e[0], q[2] - e[1]) < 5))); this.platz(b, b.l + 1); b.da = true; WEG.bild.set(b.k, bl); this.liste();
    } catch (e) { console.warn(e); (this.err ||= {})[b.k] = performance.now() + 4000; if (!b.tot) this.weg(b); } finally { this.n--; if (b.tot) this.frei.push(b.l); }
  }
  platz(b, v) { const t = U.blk.value; t.image.data.set([b.bx, b.bz, v, 0], ((b.bz & 7) * 8 + (b.bx & 7)) * 4); t.needsUpdate = true; }
  weg(b) { this.on.delete(b.k); if (b.da) { WEG.bild.delete(b.k); this.platz(b, 0); this.frei.push(b.l); if (b.me) this.h.weg(b.me); this.liste(); } else b.tot = true; }
  liste() { this.cells = [...this.on.values()].flatMap(b => b.cells || []); }
  // Höhe aus einem geladenen Block, sonst undefined
  hoehe(x, z) { const i = Math.floor(x / BLK), j = Math.floor(z / BLK), b = this.on.get(i + ',' + j); if (!b?.h || !b.da) return; const u = (x - b.x) / 8, v = (z - b.z) / 8, m = u | 0, n = v | 0; if (!(b.m >> ((n >> 5) * 4 + (m >> 5)) & 1)) return; const a = u - m, c = v - n, h = b.h, k = n * 129 + m; return (h[k] * (1 - a) + h[k + 1] * a) * (1 - c) + (h[k + 129] * (1 - a) + h[k + 130] * a) * c; }
  near(x, z, r) { const n = Math.ceil(r / BLK) + 1, cx = Math.floor(x / BLK), cz = Math.floor(z / BLK); for (let j = cz - n; j <= cz + n; j++) for (let i = cx - n; i <= cx + n; i++) if (WEG.blk.has(i + ',' + j) && this.dist({ x: i * BLK, z: j * BLK }, x, z) < r && !this.on.get(i + ',' + j)?.da) return false; return true; }
  draw(fr, p, ok) {
    const c = [0, 0, 0]; for (const k of this.cells) { if (ok(k.cx, k.cz) || !fr.intersectsBox(k.b)) continue; const d = k.b.distanceToPoint(p), l = d < 900 ? 0 : d < 2200 ? 1 : 2, a = this.lod[l].off.array, i = c[l]++ * 3; a[i] = k.x; a[i + 1] = k.z; a[i + 2] = k.l; }
    this.lod.forEach((l, i) => { l.g.instanceCount = c[i]; l.me.visible = c[i] > 0; l.off.clearUpdateRanges(); l.off.addUpdateRange(0, c[i] * 3); l.off.needsUpdate = true; });
  }
}
