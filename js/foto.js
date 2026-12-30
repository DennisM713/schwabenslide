// Fotomodus: Spiel steht still, Kamera frei drehen, Bild aufnehmen, speichern und verschicken
import * as T from 'three';
const $ = q => document.querySelector(q), cl = (v, a, b) => Math.max(a, Math.min(b, v));
// Look: Farbe, Kontrast, Wärme, Randabdunklung
const LOOK = { Normal: [1, 1, 0, 0], Abendgold: [1.12, 1.05, .10, .45], Kräftig: [1.38, 1.14, .01, .25], Kühl: [.88, 1.06, -.08, .3], Schwarzweiß: [0, 1.18, 0, .5], Postkarte: [.72, .94, .06, .7] };
export class Fotomodus {
  // d: { sk, cam, stage, k() (gedrückte Tasten), look (Uniform), bild(breit, hoch), zurueck(), groesse(), boden(x, z), tief(), ort(), zeit(), fertig() }
  constructor(d) {
    Object.assign(this, d); this.an = false; this.li = 0; this.text = true; this.z = new T.Vector3(); const el = $('#fflaeche'), P = new Map(); let ab = 0, mx = 0, my = 0;
    const lage = () => { const q = [...P.values()]; return [q.reduce((a, b) => a + b[0], 0) / q.length, q.reduce((a, b) => a + b[1], 0) / q.length, q.length > 1 ? Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]) : 0]; }, neu = () => { if (P.size) [mx, my, ab] = lage(); };
    el.addEventListener('pointerdown', e => { P.set(e.pointerId, [...this.stage.pt(e), e.button === 2 || e.shiftKey]); try { el.setPointerCapture(e.pointerId); } catch { } neu(); }); el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('pointermove', e => { const q = P.get(e.pointerId); if (!q) return; [q[0], q[1]] = this.stage.pt(e); const [x, y, a] = lage(), dx = x - mx, dy = y - my; mx = x; my = y; if (P.size > 1 || q[2]) { this.schieb(-dx * this.d * .0016, dy * this.d * .0016, 0); if (ab && a) this.d = cl(this.d * ab / a, .9, 60); ab = a; } else { this.y -= dx * .006; this.p = cl(this.p + dy * .005, -1.35, 1.5); } });
    const up = e => { P.delete(e.pointerId); neu(); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('wheel', e => { e.preventDefault(); this.d = cl(this.d * Math.exp(cl(e.deltaY, -160, 160) * .0014), .9, 60); }, { passive: false });
    const knopf = (q, f) => $(q).addEventListener('click', f); knopf('#fzu', () => this.ende()); knopf('#faus', () => this.knips()); knopf('#flook', () => { this.li = (this.li + 1) % Object.keys(LOOK).length; this.zeige(); }); knopf('#ftext', () => { this.text = !this.text; this.zeige(); }); knopf('#fzeit', () => this.zeit()); knopf('#fmann', () => { this.ohne = !this.ohne; this.zeige(); }); knopf('#fneu', () => this.weg()); knopf('#fsave', () => this.sichern()); knopf('#fteil', () => this.teilen());
    addEventListener('keydown', e => { if (this.an && e.code === 'Enter' && !e.repeat && !e.target.closest?.('button')) { e.preventDefault(); if (this.datei) this.sichern(); else this.knips(); } });
  }
  schieb(r, h, v) { const s = Math.sin(this.y), c = Math.cos(this.y), a = this.sk.p, z = this.z; z.x += -c * r + s * v; z.z += s * r + c * v; z.y += h; const l = Math.hypot(z.x - a.x, z.z - a.z); if (l > 30) { z.x = a.x + (z.x - a.x) * 30 / l; z.z = a.z + (z.z - a.z) * 30 / l; } z.y = cl(z.y, a.y - 6, a.y + 26); }
  start(spiel) {
    const p = this.sk.p, c = this.cam.position; this.an = true; this.spiel = spiel; this.ohne = false; this.z.set(p.x, p.y + .95, p.z); const x = this.z.x - c.x, y = c.y - this.z.y, z = this.z.z - c.z, h = Math.hypot(x, z); this.y = Math.atan2(x, z); this.p = Math.atan2(y, h); this.d = cl(Math.hypot(h, y), 1.6, 12); this.weg(); this.zeige(); document.body.classList.add('fotom'); $('#faus').focus({ preventScroll: true });
  }
  ende() { this.an = false; this.weg(); this.look.value.set(1, 1, 0, 0); this.sk.r.root.visible = true; document.body.classList.remove('fotom'); this.fertig(this.spiel); }
  zeige() { const n = Object.keys(LOOK)[this.li]; this.look.value.set(...LOOK[n]); $('#flook').textContent = 'Look: ' + n; $('#ftext').setAttribute('aria-pressed', this.text); $('#fmann').setAttribute('aria-pressed', !this.ohne); this.sk.r.root.visible = !this.ohne; $('#fort').textContent = this.text ? this.ort() : ''; }
  kamera(dt) {
    const k = this.k(), v = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), w = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), u = (k.Space ? 1 : 0) - (k.ShiftLeft || k.ShiftRight ? 1 : 0), t = dt * (2 + this.d * .5); if (v || w || u) this.schieb(v * t, u * t, w * t);
    const c = this.cam, z = this.z, h = Math.cos(this.p) * this.d; c.position.set(z.x - Math.sin(this.y) * h, z.y + Math.sin(this.p) * this.d, z.z - Math.cos(this.y) * h); const g = this.tief(); if (g) { g.heran?.(c.position, this.sk.p); const o = g.oben?.(c.position.x, c.position.z); if (isFinite(o)) c.position.y = Math.min(c.position.y, o - .3); } const b = this.boden(c.position.x, c.position.z) + .18; if (isFinite(b) && c.position.y < b) c.position.y = b; c.lookAt(z);
    const f = c.aspect > 1.78 ? Math.atan(Math.tan(50 * Math.PI / 360) * Math.pow(1.78 / c.aspect, .6)) * 360 / Math.PI : 50; if (Math.abs(c.fov - f) > .01) { c.fov = f; c.updateProjectionMatrix(); }
  }
  knips() { if (!this.datei && !this.jetzt) this.jetzt = true; }
  // Wird gleich nach dem Zeichnen aufgerufen: einmal größer zeichnen, abholen, Größe zurückstellen
  nach() {
    if (!this.jetzt) return; this.jetzt = false; const A = this.cam.aspect, W = A >= 1 ? 1920 : Math.round(1920 * A), H = Math.round(W / A), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); try { x.drawImage(this.bild(W, H), 0, 0, W, H); } finally { this.groesse(); }
    if (this.text) { const o = this.ort(), s = H / 1080, g = x.createLinearGradient(0, H - 190 * s, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = g; x.fillRect(0, H - 190 * s, W, 190 * s); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; x.font = `700 ${54 * s}px "Barlow Condensed",Impact,Arial`; x.fillText(o, 44 * s, H - 42 * s); x.textAlign = 'right'; x.font = `600 ${36 * s}px "Barlow Condensed",Impact,Arial`; x.fillText('Schwabenslide', W - 44 * s, H - 42 * s); }
    const b = $('#blitz'); b.classList.remove('an'); void b.offsetWidth; b.classList.add('an'); c.toBlob(q => { if (!q || !this.an) return; this.datei = new File([q], `Schwabenslide-${this.ort().replace(/[^\p{L}\d]+/gu, '-').replace(/^-|-$/g, '')}.jpg`, { type: 'image/jpeg' }); const i = $('#fbild img'); i.src = this.url = URL.createObjectURL(q); let t = false; try { t = !!navigator.canShare?.({ files: [this.datei] }); } catch { } $('#fteil').hidden = !t; $('#fhin').textContent = this.touch ? 'Du kannst das Bild auch lange gedrückt halten, um es zu sichern.' : ''; $('#fbild').hidden = false; $('#fsave').focus({ preventScroll: true }); this.da?.(); }, 'image/jpeg', .92);
  }
  weg() { this.jetzt = false; $('#fbild').hidden = true; $('#fbild img').removeAttribute('src'); if (this.url) URL.revokeObjectURL(this.url); this.url = this.datei = null; }
  async sichern() {
    const m = t => { $('#fhin').textContent = t; }, F = this.datei; if (!F) return; let d = null; if (window.claude?.use) { m('Einen Moment …'); d = await Promise.race([window.claude.use('downloads').catch(() => null), new Promise(r => setTimeout(r, 4000, null))]); } if (d) { try { await d.save({ filename: F.name, data: F }); m('Bild gespeichert.'); } catch { m('Nicht gespeichert. Du kannst das Bild auch lange gedrückt halten oder mit rechts anklicken.'); } return; }
    const a = document.createElement('a'); a.href = this.url; a.download = F.name; document.body.append(a); a.click(); a.remove(); m(this.touch ? 'Liegt bei deinen Downloads. Sonst: Bild lange gedrückt halten.' : 'Liegt bei deinen Downloads.');
  }
  async teilen() { try { await navigator.share({ files: [this.datei], title: 'Schwabenslide' }); } catch (e) { if (e.name !== 'AbortError') $('#fhin').textContent = 'Teilen geht hier nicht. Speichere das Bild und verschicke es von dort.'; } }
}
