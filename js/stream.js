// Nachladen: hält ein Fenster von 8 × 8 Kacheln rund um den Spieler, baut Häuser, Reben und Straßenmöbel in der Nähe auf und gibt Fernes wieder frei
import { G, C, N, WIN, SC, CX0, CZ0, NX, NZ, regOf, regAt, progress, holen } from './assets.js';
import { U, putRing, putTile, mipTiles } from './gfx.js';
const cl = (v, a, b) => v < a ? a : v > b ? b : v;
class Crew { // Hintergrundprozesse; ohne Worker rechnet der Hauptprozess selbst
  constructor(n) {
    this.w = []; this.wait = new Map(); this.id = 0; this.n = 0; const local = () => { if (!this.mod) { this.w.forEach(w => w.terminate()); this.w = []; this.mod = import('./cellwork.js'); for (const [id, q] of this.wait) this.here(id, q); } };
    try { for (let i = 0; i < n; i++) { const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.onmessage = e => { const d = e.data; if (d.pong) { this.alive = true; return; } const q = this.wait.get(d.id); if (!q) return; this.wait.delete(d.id); d.err ? q.no(new Error(d.err)) : q.ok(d.o); }; w.onerror = e => { e.preventDefault?.(); local(); }; w.postMessage({ ping: 1 }); this.w.push(w); } setTimeout(() => { if (!this.alive) local(); }, 6000); } catch { local(); }
  }
  here(id, q) { this.wait.delete(id); this.mod.then(m => m.run(q.m)).then(r => q.ok(r[0]), q.no); }
  run(m) { return new Promise((ok, no) => { const id = m.id = ++this.id, q = { m, ok, no }; this.wait.set(id, q); if (this.mod) this.here(id, q); else this.w[this.n++ % this.w.length].postMessage(m); }); }
}
// Kacheln liegen gebündelt: k = 2 × 2 Geodaten als Paket (paket.js, entpackt im Hintergrund), b = 3 × 3 scharfe Luftbilder als WebP. Zuletzt Benutztes bleibt im Speicher
const BLK = new Map();
function block(key, max, get) { let p = BLK.get(key); if (p) BLK.delete(key); else { p = get(); p.catch(() => BLK.delete(key)); } BLK.set(key, p); const L = [...BLK.keys()].filter(k => k[0] === key[0]); if (L.length > max) { const o = BLK.get(L[0]); BLK.delete(L[0]); o.then(v => v.close?.(), () => { }); } return p; }
async function file(url) { const r = await holen(url); if (!r.ok) throw new Error('Kachel ' + r.status); const b = await r.arrayBuffer(); progress.done += b.byteLength; progress.cb?.(); return b; }
// Entlang der Strecke nach Geislingen (Gebiet 3) sind die Pakete größer: 4 × 4 Geodaten, 3 × 3 Luftbilder je Datei
const paket = (crew, a, max, u) => block(a + u, max, async () => (await crew.run({ pack: await file(`data/${u}.png`) })).parts);
const geo = (crew, R, x, z) => { if (R.weg) return paket(crew, 'K', 7, `k${R.id}/${x >> 2}_${z >> 2}`).then(p => p[(z & 3) << 2 | x & 3]); const u = `k${R.id}/${x >> 1}_${z >> 1}`; return block(u, 14, async () => (await crew.run({ pack: await file(`data/${u}.png`) })).parts).then(p => p[(z & 1) << 1 | x & 1]); };
// Straßen eines Gebiets (s/Nummer.png): Teil 0 nennt die Kacheln, danach je Kachel ihre Streifen, siehe wege.js
const SW = new Map(), strassen = (crew, c) => { const r = regAt(c.cx, c.cz); let p = SW.get(r); if (!p) { SW.set(r, p = file(`data/s/${r}.png`).then(pack => crew.run({ pack })).then(({ parts: [v, ...L] }) => { const a = new Int16Array(v), M = new Map(); L.forEach((b, i) => M.set(a[i * 2] + ',' + a[i * 2 + 1], b)); return M; })); p.catch(e => { console.warn(e); setTimeout(() => SW.delete(r), 4000); }); } return p.then(M => M.get(c.cx + ',' + c.cz), () => null); };
async function foto(crew, R, x, z, res) { const bx = x / 3 | 0, bz = z / 3 | 0, u = `b${R.id}/${bx}_${bz}`, n = R.weg ? 768 : 1024, b = await block(u, 4, async () => createImageBitmap(new Blob([R.weg && !R.einzeln ? (await paket(crew, 'B', 4, `b${R.id}/${bx / 3 | 0}_${bz / 3 | 0}`))[bz % 3 * 3 + bx % 3] : await file(`data/${u}.webp`)], { type: 'image/webp' }), { colorSpaceConversion: 'none' })); return createImageBitmap(b, (x - bx * 3) * n, (z - bz * 3) * n, n, n, { colorSpaceConversion: 'none', resizeWidth: res, resizeHeight: res }); }
export class Stream {
  // Q: Reichweiten in m (rb Häuser, rp Möbel und Kollision, rv Reben), tile = Bildgröße; hooks: base, bld, prop, vine, drop
  constructor(renderer, Q, hooks) { this.r = renderer; this.Q = Q; this.h = hooks; this.ox = this.oz = 1e6; this.busy = 0; this.crew = new Crew(Q.crew || 1); this.tasks = []; this.mip = 0; this.waiters = []; this.p = [0, 0]; this.v = [0, 0]; this.cells = []; }
  dist(c, x, z) { return Math.hypot(Math.max(c.x - x, 0, x - c.x - C), Math.max(c.z - z, 0, z - c.z - C)); }
  origin(x, z) {
    const fx = x / C - N / 2, fz = z / C - N / 2; if (Math.abs(fx - this.ox) <= .72 && Math.abs(fz - this.oz) <= .72) return; const ox = cl(Math.round(fx), CX0, CX0 + NX - N), oz = cl(Math.round(fz), CZ0, CZ0 + NZ - N); if (ox === this.ox && oz === this.oz) return; this.ox = ox; this.oz = oz; U.win.value.set(ox, oz);
    for (let j = oz; j < oz + N; j++) for (let i = ox; i < ox + N; i++) { const k = (j & 7) << 3 | i & 7, o = G.slot[k]; if (o && o.cx === i && o.cz === j) continue; if (o) this.free(o); U.loaded.value[k] = 0; const r = regAt(i, j); G.slot[k] = { cx: i, cz: j, k, x: i * C, z: j * C, st: r ? 0 : 9, R: r ? regOf(r) : undefined }; }
    this.cells = G.slot.filter(c => c.R); // Kacheln außerhalb der Karte bleiben leer
  }
  free(c) { c.dead = true; c.ready = false; for (const k of ['prop', 'vine', 'bld', 'base']) this.off(c, k); this.tasks = this.tasks.filter(t => t.c !== c); }
  off(c, k) { if (c[k + 'S'] === 2) this.h[k].off(c); else this.tasks = this.tasks.filter(t => t.c !== c || t.k !== k || (t.g?.return?.(), this.h[k].off(c), false)); c[k + 'S'] = 0; }
  async load(c) {
    c.st = 1; this.busy++; try {
      const x = c.cx - c.R.cx, z = c.cz - c.R.cz, [b, weg] = await Promise.all([geo(this.crew, c.R, x, z), strassen(this.crew, c)]), n = 8 + new DataView(b).getUint32(4, true); if (c.dead) return; c.buf = b.slice(0, n);
      const o = await this.crew.run({ base: 1, buf: c.buf, weg, cx: c.cx, cz: c.cz }); if (c.dead) return; const res = this.Q.tile;
      let im = null; const pic = async bl => createImageBitmap(bl, { colorSpaceConversion: 'none', resizeWidth: res, resizeHeight: res, resizeQuality: 'high' }); if (res > 512) try { im = await foto(this.crew, c.R, x, z, res); } catch { } im ||= await pic(new Blob([new Uint8Array(b, n)], { type: 'image/webp' })); while (G.tief && !G.tief.da && !c.dead) await new Promise(r => setTimeout(r, 150)); /* im Keller ruht die Landschaft */ if (c.dead) { im.close(); return; } this.apply(c, o, im);
    } catch (e) { if (!c.dead) { c.st = 0; c.wait = performance.now() + 1500 * (c.err = (c.err || 0) + 1); console.warn(e); } } finally { this.busy--; }
  }
  apply(c, o, im) {
    this.h.vor?.(c, o.h);
    const x = (c.cx & 7) * C, z = (c.cz & 7) * C; for (let j = 0; j < C; j++) G.h.set(o.h.subarray(j * C, j * C + C), (z + j) * WIN + x); putRing(this.r, U.hmap.value, x, z, C, [o.h], true); putRing(this.r, U.nmap.value, x, z, C, o.n); putRing(this.r, U.surf.value, (c.cx & 7) * SC, (c.cz & 7) * SC, SC, o.s); putTile(this.r, c.k, this.Q.tile, im); im.close(); this.r.state.unbindTexture?.();
    c.surf = o.s[0]; c.h = o.h; c.veg = o.veg; c.f = o.f; c.bb = o.bb; c.trees = o.trees; c.ready = true; c.st = 2; this.mip = this.mip || performance.now(); (this.newTiles ||= []).push(c); c.baseS = 2; this.h.base.on(c);
  }
  // Aufgaben in kleinen Scheiben, damit die Bildrate stabil bleibt
  work(ms) { const e = performance.now() + ms; while (this.tasks.length && performance.now() < e) { const t = this.tasks[0]; t.g ||= t.f(); let d; try { d = t.g.next(); } catch (x) { console.error(x); d = { done: true }; } if (d.done) { this.tasks.shift(); t.c[t.k + 'S'] = 2; } } }
  push(c, k, f) { c[k + 'S'] = 1; this.tasks.push({ c, k, f }); }
  update(x, z, vx = 0, vz = 0, ms = 3) {
    if (G.tief && !G.tief.da) return;
    this.p = [x, z]; this.origin(x, z); const now = performance.now(), Q = this.Q, ax = x + vx * 3, az = z + vz * 3, fe = this.fern || 0; // fe: aus der Höhe und bei hohem Tempo lohnen Möbel und Reben nicht
    if (this.mip && (now - this.mip > 350 || !this.busy || this.force)) { mipTiles(this.r); for (const c of this.newTiles) if (!c.dead) U.loaded.value[c.k] = 1; this.newTiles = []; this.mip = 0; }
    if (this.busy < 4) { let b = null, bd = 1e9; for (const c of this.cells) if (!c.dead && c.st === 0 && !(c.wait > now)) { const d = Math.min(this.dist(c, x, z), this.dist(c, ax, az) + 30); if (d < bd) { bd = d; b = c; } } if (b) this.load(b); }
    for (const c of this.cells) { if (c.dead || !c.ready) continue; const d = Math.min(this.dist(c, x, z), this.dist(c, ax, az) + 60);
      if (!c.bldS && d < Q.rb && !c.ask) { c.ask = 1; this.crew.run({ bld: 1, buf: c.buf, h: c.h, s: c.surf, cx: c.cx, cz: c.cz }).then(o => { c.ask = 0; if (!c.dead) this.push(c, 'bld', () => this.h.bld.on(c, o.bld)); }, e => { c.ask = 0; console.warn(e); }); } else if (c.bldS === 2 && d > Q.rb + 90) { if (c.propS) this.off(c, 'prop'); this.off(c, 'bld'); }
      if (!c.propS && d + fe < Q.rp && c.bldS === 2 && this.ringed(c)) this.push(c, 'prop', () => this.h.prop.on(c)); else if (c.propS === 2 && d + fe > Q.rp + 90) this.off(c, 'prop');
      if (!c.vineS && d + fe < Q.rv && !c.askV) { c.askV = 1; this.crew.run({ vine: 1, buf: c.buf, h: c.h, cx: c.cx, cz: c.cz }).then(o => { c.askV = 0; if (!c.dead) this.push(c, 'vine', () => this.h.vine.on(c, o.vine)); }, () => { c.askV = 0; }); } else if (c.vineS === 2 && d + fe > Q.rv + 90) this.off(c, 'vine'); }
    if (this.tasks.length > 1) { const o = { bld: 0, prop: 40, vine: 90 }; const s = t => t.g ? -1 : this.dist(t.c, x, z) + o[t.k]; this.tasks.sort((a, b) => s(a) - s(b)); } this.work(ms);
    if (this.waiters.length) this.waiters = this.waiters.filter(w => { const f = this.near(w.x, w.z, w.r); w.cb?.(f); if (f >= 1) { w.ok(); return false; } return true; });
  }
  ringed(c) { for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const x = c.cx + i, z = c.cz + j; if (x < this.ox || z < this.oz || x >= this.ox + N || z >= this.oz + N) continue; const s = G.slot[(z & 7) << 3 | x & 7]; if (s.R && !s.ready) return false; } return true; }
  // Anteil der fertigen Kacheln im Umkreis
  near(x, z, r) { let n = 0, d = 0; for (const c of this.cells) if (this.dist(c, x, z) <= r) { n += 4; d += (c.ready ? 2 : 0) + (c.bldS === 2 ? 1 : 0) + (c.propS === 2 ? 1 : 0); } return n ? d / n : 0; }
  ready(x, z, r, cb) { return new Promise(ok => { this.waiters.push({ x, z, r, ok, cb }); }); }
}
