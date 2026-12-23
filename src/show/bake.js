// Worker: makes one instrument at a time (src/show/instruments.js) so the page never stops for it.
import { KIT } from './instruments.js';
onmessage = (e) => { const [id, i] = e.data, k = KIT[id][i], b = (k.make || k)(); postMessage({ id, i, f: k.f || 0, ...b }, b.ch.map((c) => c.buffer)); };
