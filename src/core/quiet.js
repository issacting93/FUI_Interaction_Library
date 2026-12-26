/** Quiet-at-rest: pieces show little until something happens. Adds fui-moving (on scroll, 700ms) and fui-scan (on change, 1600ms) to a host. */
export function quiet(host, { movingMs = 700, scanMs = 1600 } = {}) {
  let mt = 0,
    st = 0,
    until = 0;
  return {
    moving() {
      host.classList.add('fui-moving');
      clearTimeout(mt);
      mt = setTimeout(() => host.classList.remove('fui-moving'), movingMs);
    },
    scan() {
      host.classList.add('fui-scan');
      until = performance.now() + scanMs;
      clearTimeout(st);
      st = setTimeout(() => {
        host.classList.remove('fui-scan');
        host.dispatchEvent(new CustomEvent('fui-settle', { bubbles: true }));
      }, scanMs);
    },
    get scanning() {
      return performance.now() < until;
    },
    destroy() {
      clearTimeout(mt);
      clearTimeout(st);
    },
  };
}
