// Bedienung am Handy: Knöpfe größer stellen, verschieben, spiegeln, Vibration, Bildrate deckeln und anzeigen
const $ = q => document.querySelector(q), cl = (v, a, b) => Math.max(a, Math.min(b, v)), KEY = 'beutelsbach-knopf';
const GR = [[.85, 'klein'], [1, 'normal'], [1.18, 'groß'], [1.36, 'sehr groß']];
export class Handy {
  // d: { stage, mobile, auf() (vor dem Verschieben), zu() (danach), spar(an) }
  constructor(d) {
    Object.assign(this, d); this.w = { gr: 1, links: false, vib: true, spar: false, rate: false, pos: {} }; try { const w = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k in this.w) if (typeof w[k] === typeof this.w[k] && w[k] !== null) this.w[k] = w[k]; } catch { }
    if (!GR.some(g => g[0] === this.w.gr)) this.w.gr = 1; for (const k in this.w.pos) { const p = this.w.pos[k]; if (!Array.isArray(p) || !p.every(Number.isFinite)) delete this.w.pos[k]; }
    const um = (q, f) => $(q).addEventListener('click', () => { f(); this.zeige(); this.sichern(); });
    um('#kgr', () => { this.w.gr = GR[(GR.findIndex(g => g[0] === this.w.gr) + 1) % GR.length][0]; }); um('#klinks', () => { this.w.links = !this.w.links; }); um('#kvib', () => { this.w.vib = !this.w.vib; this.brumm(40); }); um('#kspar', () => { this.w.spar = !this.w.spar; }); um('#krate', () => { this.w.rate = !this.w.rate; });
    $('#kleg').addEventListener('click', () => this.start()); $('#kfertig').addEventListener('click', () => this.ende()); $('#kneu').addEventListener('click', () => { this.w.pos = {}; this.zeige(); this.sichern(); }); um('#kgr2', () => { this.w.gr = GR[(GR.findIndex(g => g[0] === this.w.gr) + 1) % GR.length][0]; });
    // Beim Verschieben fängt der Griff alle Berührungen vor dem Spiel ab
    const ab = document.getElementById('rp'); let z = null;
    ab.addEventListener('pointerdown', e => { if (!this.an) return; const b = e.target.closest('[data-pad]'); e.stopPropagation(); e.preventDefault(); if (!b || z) return; const [x, y] = this.stage.pt(e), p = this.w.pos[b.dataset.pad] || [0, 0]; z = { b, id: e.pointerId, x, y, p: [...p] }; b.classList.add('zieh'); try { b.setPointerCapture(e.pointerId); } catch { } }, true);
    ab.addEventListener('pointermove', e => { if (!this.an) return; e.stopPropagation(); if (!z || e.pointerId !== z.id) return; const [x, y] = this.stage.pt(e), h = this.stage.h / 100; this.w.pos[z.b.dataset.pad] = [z.p[0] + (x - z.x) / h * (this.w.links ? -1 : 1), z.p[1] + (y - z.y) / h]; this.legen(); }, true);
    const los = e => { if (!this.an) return; e.stopPropagation(); if (!z || e.pointerId !== z.id) return; z.b.classList.remove('zieh'); z = null; this.legen(); this.sichern(); }; ab.addEventListener('pointerup', los, true); ab.addEventListener('pointercancel', los, true); this.zeige();
  }
  sichern() { try { localStorage.setItem(KEY, JSON.stringify(this.w)); } catch { } }
  brumm(ms) { if (this.mobile && this.w.vib) try { navigator.vibrate?.(ms); } catch { } }
  zeige() {
    const w = this.w, B = document.body, T = (q, t, an) => { const b = $(q); b.textContent = t; if (an !== undefined) b.setAttribute('aria-pressed', an); }; B.classList.toggle('links', w.links); $('#rp').style.setProperty('--gr', w.gr); const g = 'Knöpfe: ' + GR.find(q => q[0] === w.gr)[1];
    T('#kgr', g); T('#kgr2', g); T('#klinks', 'Für Linkshänder spiegeln: ' + (w.links ? 'an' : 'aus'), w.links); T('#kvib', 'Vibration: ' + (w.vib ? 'an' : 'aus'), w.vib); $('#kvib').hidden = !this.mobile || !navigator.vibrate; T('#kspar', 'Akku sparen: ' + (w.spar ? 'an' : 'aus'), w.spar); T('#krate', 'Bildrate anzeigen: ' + (w.rate ? 'an' : 'aus'), w.rate); $('#bps').hidden = !w.rate; $('#knopf').hidden = !this.mobile; this.spar(w.spar); this.legen();
  }
  // Lage setzen; was aus dem Bild ragt, rückt zurück an den Rand
  legen() {
    const h = this.stage.h / 100, W = this.stage.w, H = this.stage.h; for (const b of document.querySelectorAll('#rp [data-pad]')) { const p = this.w.pos[b.dataset.pad]; if (!p) { b.style.translate = ''; continue; } b.style.translate = `${p[0] * h}px ${p[1] * h}px`; if (!b.offsetWidth) continue; const r = this.rect(b), v = this.w.links ? -1 : 1, dx = cl(r[0], 4, W - 4 - r[2]) - r[0], dy = cl(r[1], 4, H - 4 - r[3]) - r[1]; if (Math.abs(dx) > .5 || Math.abs(dy) > .5) { const q = [p[0] + dx * v / h, p[1] + dy / h]; if (this.an) this.w.pos[b.dataset.pad] = q; b.style.translate = `${q[0] * h}px ${q[1] * h}px`; } }
  }
  // Lage in Bühnenkoordinaten, auch wenn das Spiel um 90 Grad gedreht ist
  rect(b) { const r = b.getBoundingClientRect(); return this.stage.turned ? [r.top, innerWidth - r.right, r.height, r.width] : [r.left, r.top, r.width, r.height]; }
  start() { this.auf(); this.an = true; for (const b of document.querySelectorAll('#rp [data-pad][hidden]')) { b.hidden = false; b.dataset.war = 1; } document.body.classList.add('knopfm'); this.legen(); }
  ende() { if (!this.an) return; this.an = false; for (const b of document.querySelectorAll('#rp [data-war]')) { b.hidden = true; delete b.dataset.war; } document.body.classList.remove('knopfm'); this.sichern(); this.zu(); }
  zahl(f) { if (this.w.rate) $('#bps').textContent = `${Math.round(f)} Bilder/s`; }
}
