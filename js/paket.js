// Datenpakete liegen als PNG vor: die Graustufen der Bildpunkte sind die Bytes. Vorn steht das Verzeichnis: Anzahl, dann je Teil Lage und Länge
export async function paket(buf) {
  const dv = new DataView(buf), id = []; let p = 8, w = 0, h = 0; if (dv.getUint32(0) !== 0x89504e47) throw new Error('kein Paket');
  while (p < buf.byteLength) { const n = dv.getUint32(p), t = dv.getUint32(p + 4); if (t === 0x49484452) { w = dv.getUint32(p + 8); h = dv.getUint32(p + 12); } else if (t === 0x49444154) id.push(new Uint8Array(buf, p + 8, n)); p += 12 + n; }
  const raw = new Uint8Array(await new Response(new Blob(id).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), o = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) o.set(raw.subarray(y * (w + 1) + 1, (y + 1) * (w + 1)), y * w);
  const v = new DataView(o.buffer), out = []; for (let i = 0, n = v.getUint32(0, true); i < n; i++) { const a = v.getUint32(4 + i * 8, true); out.push(o.buffer.slice(a, a + v.getUint32(8 + i * 8, true))); } return out;
}
