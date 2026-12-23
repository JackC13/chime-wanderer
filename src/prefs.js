// Player preferences that aren't progress: 震動回饋 (haptics on the portrait control deck) and 左手模式
// (D-pad on the right, buttons on the left). Saved in localStorage; read by src/input.js / src/render.js.
const KEY = 'chime-wanderer.prefs.v1';
const DEFAULTS = { haptics: true, lefty: false, fps: false, cam: 'calm' };   // fps: frame-rate meter; cam: fight camera, portrait (src/camera.js)

// (deck / deckV: older saves also named one of four control decks; there is one now, the rest of the save is kept)
function load() {
  try { const p = { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) || 'null') || {}) }; delete p.deck; delete p.deckV; return p; } catch { return { ...DEFAULTS }; }
}

export const CAMS = [['calm', '平穩'], ['fixed', '固定'], ['dynamic', '動態']];   // 鏡頭 (設定 and the pause screen)
export const PREFS = load();
if (!CAMS.some(([k]) => k === PREFS.cam)) PREFS.cam = 'calm';
const listeners = new Set();
export function setPref(k, v) {
  PREFS[k] = v;
  try { localStorage.setItem(KEY, JSON.stringify(PREFS)); } catch { /* private mode */ }
  for (const f of listeners) f(k, v);
}
export const onPrefChange = (f) => listeners.add(f);
// iOS Safari has no Vibration API (buzz() is a no-op there)
export const canBuzz = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
// short "click" through the motor, if the device has one and the player wants it
export function buzz(ms = 12) {
  if (PREFS.haptics && typeof navigator !== 'undefined' && navigator.vibrate) try { navigator.vibrate(ms); } catch { /* ignore */ }
}
