// Pictures arrive late. Whoever draws them asks to be told, so a graph at rest
// can stay asleep instead of redrawing on the chance that something loaded.

const listeners = new Set();

/** Call `fn` whenever a picture became drawable. Returns the unsubscribe function. */
export function onAsset(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const tell = () => { for (const fn of listeners) fn(); };

/** A picture is ready; with `fadeMs`, keep telling until its fade-in is over. */
export function assetReady(fadeMs = 0) {
  tell();
  if (listeners.size) for (let t = 40; t < fadeMs + 40; t += 40) setTimeout(tell, t);
}
