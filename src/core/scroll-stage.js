/**
 * Scroll stage: a tall section holds a sticky 100vh stage; scrolling steps through N items.
 * It never hijacks scroll. html and body must use overflow-x: clip (not hidden) or sticky breaks.
 *   const s = scrollStage(section, { steps: 8, onStep: (i) => ..., onProgress: (p) => ... });
 */
export function scrollStage(section, { steps = 1, onStep, onProgress } = {}) {
  let index = -1,
    queued = 0,
    last = 0;
  const progress = () => {
    const top = section.getBoundingClientRect().top + scrollY;
    return Math.max(0, Math.min(steps - 1, (scrollY - top) / innerHeight));
  };
  const run = (force) => {
    queued = 0;
    const p = progress();
    onProgress?.(p, p - last);
    last = p;
    const i = Math.round(p);
    if (i !== index || force) {
      index = i;
      onStep?.(i, force);
    }
  };
  const onScroll = () => {
    if (!queued) queued = requestAnimationFrame(() => run(false));
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  run(true);
  return {
    update: () => run(true),
    get index() {
      return index;
    },
    set steps(n) {
      steps = n;
      run(true);
    },
    goto(i) {
      const top = section.getBoundingClientRect().top + scrollY;
      scrollTo({ top: top + i * innerHeight, behavior: 'smooth' });
    },
    destroy() {
      removeEventListener('scroll', onScroll);
      removeEventListener('resize', onScroll);
      cancelAnimationFrame(queued);
    },
  };
}
