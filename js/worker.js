// Hintergrundprozess: rechnet eine Kachel und gibt die Puffer ohne Kopie zurück
import { run } from './cellwork.js';
onmessage = async e => { const m = e.data; if (m.ping) { postMessage({ pong: 1 }); return; } try { const [o, t] = await run(m); postMessage({ id: m.id, o }, t); } catch (x) { postMessage({ id: m.id, err: String(x?.message || x) }); } };
