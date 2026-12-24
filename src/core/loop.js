/** One shared animation loop for the whole page. Pauses when the tab is hidden or reduced motion is on. */
export const reducedMotion =
  typeof matchMedia !== 'undefined'
    ? matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false, addEventListener() {} };
const fns = new Set();
let raf = 0;

function tick(t) {
  raf = requestAnimationFrame(tick);
  for (const f of fns) f(t);
}
function sync() {
  const want = fns.size > 0 && !document.hidden && !reducedMotion.matches;
  if (want && !raf) raf = requestAnimationFrame(tick);
  else if (!want && raf) {
    cancelAnimationFrame(raf);
    raf = 0;
  }
}
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', sync);
  reducedMotion.addEventListener?.('change', () => {
    sync();
    fns.forEach((f) => f(performance.now()));
  });
}
/** Subscribe to the loop. Returns an unsubscribe. The callback gets the frame time in ms. */
export function frame(fn) {
  fns.add(fn);
  sync();
  return () => {
    fns.delete(fn);
    sync();
  };
}
/** True when pieces should draw once and stay still. */
export const still = () => reducedMotion.matches;
