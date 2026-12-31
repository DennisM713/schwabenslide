// Geodaten: Weltmaße, Ringspeicher für das geladene Fenster, Höhen- und Belagsabfrage
export const C = 256, N = 8, WIN = C * N, M = WIN - 1, SC = 384; // Kachel, Fensterbreite in Kacheln, Meter, Maske, Belagsraster
export const BX = -2816, BZ = -3584, BW = 8448, BH = 11264, Y0 = 240, EDGE = 24; // Umriss der Heimatkarte (Remstal und Schurwald)
export const NX = 226, NZ = 150, CX0 = -72, CZ0 = -48; // Kachelnetz der ganzen Welt: von Stuttgart im Westen bis Geislingen im Osten
// Gebiete: Lage und Größe in Kacheln, id = Endung der Dateien. zeilen = fein ausgebaute Kacheln [z von, z bis, x von, x bis]; der Rest ist nur Fernsicht
export const REG = [{ id: '', x: -2816, z: -3584, nx: 23, nz: 25 }, { id: '2', x: 512, z: 2304, nx: 20, nz: 21, zeilen: [[11, 16, 3, 11], [16, 22, 4, 21], [22, 24, 6, 19], [24, 30, 8, 20]] }];
const TAB = new Uint8Array(NX * NZ); // je Kachel: 0 nicht vorhanden, sonst Nummer des Gebiets + 1
REG.forEach((r, n) => { r.w = r.nx * C; r.h = r.nz * C; r.cx = r.x / C; r.cz = r.z / C; for (const [a, b, c, d] of r.zeilen || [[r.cz, r.cz + r.nz, r.cx, r.cx + r.nx]]) for (let z = a; z < b; z++) for (let x = c; x < d; x++) TAB[(z - CZ0) * NX + x - CX0] ||= n + 1; });
// Strecke nach Geislingen: nur ein schmaler Streifen links und rechts der Straße, die Kacheln stehen in data/strecke.json
export const WEG = { id: '3', weg: true, cx: 12, cz: 6, x: 12 * C, z: 6 * C, blk: new Map(), bild: new Map() };
// Der Schwabenpark im Welzheimer Wald: eine Insel aus 4 × 4 Kacheln, erreichbar durch den Mini-Tunnel
export const PARK = { id: '4', weg: true, cx: 74, cz: -45, nx: 4, nz: 4, x: 74 * C, z: -45 * C };
// Stuttgart: der Talkessel vom Hauptbahnhof bis Degerloch, an seiner wirklichen Stelle 15 km westlich, erreichbar mit der S-Bahn
export const STGT = { id: '5', weg: true, cx: -66, cz: 6, nx: 11, nz: 18, x: -66 * C, z: 6 * C };
// Geislingen mit allen Ortsteilen, Bad Überkingen und der Albtrauf ringsum: liegt um die Strecke herum und ersetzt dort ihren schmalen Streifen. zeilen wie oben
export const GEIS = { id: '6', weg: true, einzeln: true, cx: 103, cz: 63, nx: 48, nz: 33, x: 103 * C, z: 63 * C, w: 48 * C, h: 33 * C, zeilen: [[63, 67, 131, 138], [67, 69, 131, 142], [69, 71, 118, 128], [69, 70, 131, 142], [70, 71, 131, 151], [71, 75, 118, 151], [74, 75, 103, 112], [75, 79, 103, 138], [79, 81, 109, 138], [81, 83, 106, 138], [83, 89, 104, 138], [89, 91, 104, 137], [91, 93, 105, 137], [93, 94, 132, 137], [93, 96, 105, 123]] };
for (const [a, b, c, d] of GEIS.zeilen) for (let z = a; z < b; z++) for (let x = c; x < d; x++) TAB[(z - CZ0) * NX + x - CX0] = 6;
// Remstal bis Schorndorf und der Schurwald darüber bis Adelberg: schließt östlich an die Heimatkarte an
export const SCHO = { id: '7', weg: true, einzeln: true, cx: 11, cz: -7, nx: 53, nz: 29, x: 11 * C, z: -7 * C, w: 53 * C, h: 29 * C, zeilen: [[-7, -6, 34, 46], [-6, 9, 12, 46], [9, 11, 12, 58], [11, 16, 11, 62], [16, 17, 21, 64], [17, 18, 30, 36], [17, 22, 49, 64]] };
for (const [a, b, c, d] of SCHO.zeilen) for (let z = a; z < b; z++) for (let x = c; x < d; x++) TAB[(z - CZ0) * NX + x - CX0] = 7;
// Filstal von Salach bis Kuchen, Donzdorf mit dem Messelberg und die Albhochfläche von der Kuchalb bis Stötten: schließt nördlich an Geislingen an
export const FILS = { id: '8', weg: true, einzeln: true, cx: 97, cz: 45, nx: 41, nz: 30, x: 97 * C, z: 45 * C, w: 41 * C, h: 30 * C, zeilen: [[45, 47, 98, 110], [47, 49, 97, 131], [49, 51, 97, 132], [51, 54, 100, 134], [54, 57, 104, 134], [57, 60, 104, 138], [60, 63, 109, 138], [63, 69, 110, 131], [69, 71, 110, 118], [69, 71, 128, 131], [71, 75, 112, 118]] };
for (const [a, b, c, d] of FILS.zeilen) for (let z = a; z < b; z++) for (let x = c; x < d; x++) TAB[(z - CZ0) * NX + x - CX0] = 8;
// Die drei Kaiserberge: Hohenstaufen, Rechberg und Stuifen mit Ottenbach, Wißgoldingen und Winzingen; schließt nördlich ans Filstal an
export const KAIS = { id: '9', weg: true, einzeln: true, cx: 90, cz: 16, nx: 37, nz: 31, x: 90 * C, z: 16 * C, w: 37 * C, h: 31 * C, zeilen: [[16, 18, 99, 115], [18, 20, 93, 119], [20, 22, 93, 120], [22, 24, 91, 127], [24, 29, 90, 127], [29, 31, 91, 125], [31, 33, 98, 125], [33, 36, 98, 112], [33, 36, 118, 125], [36, 45, 98, 107], [36, 47, 120, 127], [44, 47, 118, 120]] };
for (const [a, b, c, d] of KAIS.zeilen) for (let z = a; z < b; z++) for (let x = c; x < d; x++) { const k = (z - CZ0) * NX + x - CX0; if (!TAB[k] || TAB[k] === 3) TAB[k] = 9; }
// Waiblingen, Fellbach und Bad Cannstatt mit dem Kappelberg: schließt die Lücke zwischen der Heimatkarte und Stuttgart
export const WAIB = { id: 'a', weg: true, einzeln: true, cx: -58, cz: -14, nx: 47, nz: 22, x: -58 * C, z: -14 * C, w: 47 * C, h: 22 * C, zeilen: [[-14, -11, -27, -18], [-11, -9, -29, -18], [-9, -8, -33, -18], [-8, -7, -36, -11], [-7, -6, -38, -11], [-6, -5, -41, -11], [-5, -4, -44, -11], [-4, -3, -47, -11], [-3, -1, -48, -11], [-1, 2, -58, -26], [-1, 1, -22, -11], [2, 4, -58, -42], [2, 6, -37, -26], [4, 6, -58, -42], [6, 8, -55, -43]] };
for (const [a, b, c, d] of WAIB.zeilen) for (let z = a; z < b; z++) for (let x = c; x < d; x++) { const k = (z - CZ0) * NX + x - CX0; if (!TAB[k] || TAB[k] === 3) TAB[k] = 10; }
for (const [n, P] of [[4, PARK], [5, STGT]]) for (let z = 0; z < P.nz; z++) for (let x = 0; x < P.nx; x++) TAB[(P.cz + z - CZ0) * NX + P.cx + x - CX0] = n;
export const regOf = n => n === 3 ? WEG : n === 4 ? PARK : n === 5 ? STGT : n === 6 ? GEIS : n === 7 ? SCHO : n === 8 ? FILS : n === 9 ? KAIS : n === 10 ? WAIB : REG[n - 1];
export const inStgt = (x, z) => regAt(Math.floor(x / C), Math.floor(z / C)) === 5;
export const inGeis = (x, z) => regAt(Math.floor(x / C), Math.floor(z / C)) === 6;
export const inScho = (x, z) => regAt(Math.floor(x / C), Math.floor(z / C)) === 7;
export const inFils = (x, z) => regAt(Math.floor(x / C), Math.floor(z / C)) === 8;
export const inKais = (x, z) => regAt(Math.floor(x / C), Math.floor(z / C)) === 9;
export const inWaib = (x, z) => regAt(Math.floor(x / C), Math.floor(z / C)) === 10;
export const regAt = (cx, cz) => { const a = cx - CX0, b = cz - CZ0; return a < 0 || b < 0 || a >= NX || b >= NZ ? 0 : TAB[b * NX + a]; };
export const progress = { done: 0, total: 1, cb: null };
// Stuttgart passt nicht mehr in die Dateien der Seite: seine Kacheln liegen im Zusatzspeicher der App, data/lager.json nennt ihre Nummern. Ohne diesen Speicher (GitHub, eigener Rechner) gelten die Dateien in data/
let LAGER = {}, aus = false;
export const adresse = url => !aus && LAGER[url.slice(5)] ? '/_blob/' + LAGER[url.slice(5)] : url;
export async function holen(url) { const a = adresse(url); if (a === url) return fetch(url); let r = null, e; try { r = await fetch(a); if (r.ok) return r; } catch (x) { e = x; } const o = await fetch(url).catch(() => null); if (o?.ok) { if (r) aus = true; return o; } if (r || o) return r || o; throw e; }
export async function bytes(url) {
  const r = await holen(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  if (!r.body) { const b = new Uint8Array(await r.arrayBuffer()); progress.done += b.length; progress.cb?.(); return b; }
  const rd = r.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; progress.done += value.length; progress.cb?.(); }
  const o = new Uint8Array(n); n = 0; for (const p of parts) { o.set(p, n); n += p.length; } return o;
}
export const json = async u => JSON.parse(new TextDecoder().decode(await bytes(u)));
export const png = async url => pngAus(await bytes(url));
export async function pngAus(b) {
  const dv = new DataView(b.buffer); let p = 8, w, h, bits, type; const id = [];
  while (p < b.length) {
    const n = dv.getUint32(p), t = String.fromCharCode(b[p + 4], b[p + 5], b[p + 6], b[p + 7]);
    if (t === 'IHDR') { w = dv.getUint32(p + 8); h = dv.getUint32(p + 12); bits = b[p + 16]; type = b[p + 17]; }
    if (t === 'IDAT') id.push(b.subarray(p + 8, p + 8 + n)); p += 12 + n;
  }
  const raw = new Uint8Array(await new Response(new Blob(id).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  const ch = { 0: 1, 2: 3, 4: 2, 6: 4 }[type], bpp = ch * bits / 8, st = w * bpp, out = new Uint8Array(st * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (st + 1)], s = y * (st + 1) + 1, o = y * st, u = o - st;
    if (f === 0) out.set(raw.subarray(s, s + st), o);
    else for (let i = 0; i < st; i++) {
      const a = i >= bpp ? out[o + i - bpp] : 0, c = y ? out[u + i] : 0, d = y && i >= bpp ? out[u + i - bpp] : 0; let v;
      if (f === 1) v = a; else if (f === 2) v = c; else if (f === 3) v = (a + c) >> 1;
      else { const q = a + c - d, pa = Math.abs(q - a), pb = Math.abs(q - c), pc = Math.abs(q - d); v = pa <= pb && pa <= pc ? a : pb <= pc ? c : d; }
      out[o + i] = raw[s + i] + v;
    }
  }
  if (bits === 16) { const q = new Uint16Array(w * h * ch); for (let i = 0; i < q.length; i++) q[i] = out[2 * i] << 8 | out[2 * i + 1]; return { w, h, ch, d: q }; }
  return { w, h, ch, d: out };
}
// h = Höhen des Fensters als Ringspeicher, slot = geladene Kacheln (Platz = Kachelnummer modulo 8)
export const G = { h: new Float32Array(WIN * WIN), slot: new Array(N * N).fill(null) };
export const cellAt = (x, z) => { const a = Math.floor(x / C), b = Math.floor(z / C), c = G.slot[(b & 7) << 3 | a & 7]; return c && c.cx === a && c.cz === b && c.ready ? c : null; };
// Unter Tage gilt der Boden des Kellers oder der Röhre; die Röhre meldet mit da(), wo sie liegt, damit nebenher das Zielgebiet entsteht
const unten = (x, z) => !G.tief.da || G.tief.da(x, z);
export function terrain(x, z) { // bilinear, Zellmitten
  if (G.tief && unten(x, z)) return G.tief.h(x, z); if (G.roh && G.roh.da(x, z)) return G.roh.h(x, z);
  const u = x - .5, v = z - .5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, i0 = i & M, i1 = i + 1 & M, j0 = (j & M) * WIN, j1 = (j + 1 & M) * WIN, h = G.h;
  return (h[j0 + i0] * (1 - a) + h[j0 + i1] * a) * (1 - b) + (h[j1 + i0] * (1 - a) + h[j1 + i1] * a) * b;
}
const FAR = [8, 8, 8], TIEF = [-2, -2, 8];
export function surface(x, z) { // Abstände in m: Fahrbahn, befestigt, Gebäude
  if (G.tief && unten(x, z) || G.roh && G.roh.da(x, z)) return TIEF; const c = cellAt(x, z); if (!c) return FAR; const k = (Math.min(SC - 1, (z - c.z) * 1.5 | 0) * SC + Math.min(SC - 1, (x - c.x) * 1.5 | 0)) * 4, s = c.surf;
  return [(s[k] - 128) / 16, (s[k + 1] - 128) / 16, s[k + 2] / 32];
}
export const veg = (x, z) => { if (G.tief && unten(x, z) || G.roh && G.roh.da(x, z)) return 1; const c = cellAt(x, z); return c ? c.veg[(z - c.z | 0) * C + (x - c.x | 0)] : 1; };
export const water = (x, z) => G.tief && unten(x, z) ? G.tief.wein(x, z) : veg(x, z) === 5 && veg(x + 1.6, z) === 5 && veg(x - 1.6, z) === 5 && veg(x, z + 1.6) === 5 && veg(x, z - 1.6) === 5;
// Wege aus den geladenen Kacheln rund um einen Punkt
export function* waysNear(x, z, r = 0) { if (G.tief && unten(x, z)) return; const a = Math.floor((x - r) / C), b = Math.floor((x + r) / C), c = Math.floor((z - r) / C), d = Math.floor((z + r) / C); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const s = G.slot[(j & 7) << 3 | i & 7]; if (s && s.cx === i && s.cz === j && s.f) yield* s.f.w; } }
// Karriere: Gebiet einer Kachel (1 Remstal, 2 Schorndorf mit Schurwald, 3 Filstal, 4 Stuttgart, 5 Kaiserberge, 6 Geislingen, 0 außerhalb); der Streifen der langen Strecke gehört zum Gebiet, durch das er führt
export const gebiet = (cx, cz) => { const n = regAt(cx, cz); return n === 0 ? 0 : n === 1 || n === 4 ? 1 : n === 2 || n === 7 ? 2 : n === 8 ? 3 : n === 5 ? 4 : n === 9 ? 5 : n === 10 ? 7 : n === 6 ? ((cz < 67 && cx >= 131 && cx <= 142) || (cz < 75 && cx >= 118 && cx < 121) ? 3 : 6) : cz >= 36 || cx >= 47 ? (cx >= 123 && cz >= 75 ? 6 : 3) : cx < 12 && cz < 11 ? 1 : 2; };
// Gesperrte Gebiete zählen wie der Kartenrand. f(cx, cz): gesperrt? hit: Gebiet, an dessen Grenze zuletzt jemand hängen blieb
export const SPERRE = { f: null, hit: 0 };
export const inWorld = (x, z, m = EDGE) => { if (G.tief || G.roh && G.roh.da(x, z)) return true; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = Math.floor((x + i * m) / C), b = Math.floor((z + j * m) / C); if (!regAt(a, b) || SPERRE.f?.(a, b)) return false; } return true; };
const grenzt = (x, z) => { for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = Math.floor((x + i * EDGE) / C), b = Math.floor((z + j * EDGE) / C); if (SPERRE.f(a, b)) return gebiet(a, b); } return 0; };
// Rand der Karte: an der Grenze entlanggleiten, ox/oz = letzte gültige Lage
export function fence(p, ox, oz) { if (inWorld(p.x, p.z)) return; if (SPERRE.f) SPERRE.hit = grenzt(p.x, p.z) || SPERRE.hit; if (inWorld(ox, p.z)) p.x = ox; else if (inWorld(p.x, oz)) p.z = oz; else { p.x = ox; p.z = oz; } }
// Nächster befahrbarer Punkt zu einer Stelle auf der Karte
export function nearest(x, z) {
  if (inWorld(x, z)) return [x, z]; let b = [0, 0], bd = 1e18; const m = EDGE + 1, cl = (v, a) => Math.max(a + m, Math.min(a + C - m, v));
  for (let j = CZ0; j < CZ0 + NZ; j++) for (let i = CX0; i < CX0 + NX; i++) if (regAt(i, j) && regAt(i, j) !== 4 && !SPERRE.f?.(i, j)) { const u = cl(x, i * C), v = cl(z, j * C), d = (u - x) ** 2 + (v - z) ** 2; if (d < bd) { bd = d; b = [u, v]; } } return b;
}
export async function loadWorld() {
  try { LAGER = await (await fetch('data/lager.json')).json(); } catch { }
  const alle = (n, f, e = 'json') => Promise.all(REG.map(r => f(`data/${n}${r.id}.${e}`))), [W, m, h, S, f, st, w3] = await Promise.all([alle('welt', json), alle('mid', png, 'png'), alle('haus', json), alle('spots', json), png('data/far_height.png'), json('data/strecke.json'), json('data/welt3.json')]); W.push(w3);
  for (const [z, a, b] of st.zeilen) for (let x = a; x < b; x++) TAB[(z - CZ0) * NX + x - CX0] ||= 3; for (const [x, z, m] of st.bloecke) WEG.blk.set(x + ',' + z, m);
  // Listen der Gebiete aneinanderhängen, Rennstrecken nach Namen
  const eins = L => { const o = L[0]; for (const q of L.slice(1)) for (const k in q) o[k] = Array.isArray(q[k]) ? [...(o[k] || []), ...q[k]] : { ...o[k], ...q[k] }; return o; }, w = G.w = eins(W); G.sp = eins(S);
  G.mid = m.map(q => Float32Array.from(q.d, v => v / 100 + 200 - Y0)); G.far = Float32Array.from(f.d, q => q / 50 + 100 - Y0); G.farW = f.w; G.farH = f.h; G.lod = h.map(q => Uint8Array.from(atob(q[0]), v => v.charCodeAt(0)));
  // Tunnel in Stücke von rund 90 m teilen, damit sie kachelweise auf- und abgebaut werden; a und z: hier sitzt ein Portal
  w.lids = w.lids.flatMap(d => { if (!d.tun) return [d]; d.H = d.top.some((q, i) => Math.min(...q) - d.lo[i] < 5.15) ? 4 : 5; const n = d.P.length - 1, m = Math.max(1, Math.round(n / 30)), o = []; for (let k = 0; k < m; k++) { const i = Math.round(n * k / m), j = Math.round(n * (k + 1) / m) + 1; o.push({ ...d, P: d.P.slice(i, j).map(p => [...p]), lo: d.lo.slice(i, j), top: d.top.slice(i, j), a: k === 0, z: k === m - 1 }); } return o; });
  for (const d of [...w.decks, ...w.lids]) { for (const p of d.P) p[1] -= Y0; if (d.lo) d.lo = d.lo.map(v => v - Y0); if (d.top) d.top = d.top.map(q => q.map(v => v - Y0)); const q = d.P[d.P.length >> 1]; d.cx = Math.floor(q[0] / C); d.cz = Math.floor(q[2] / C); }
}
export function rng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
