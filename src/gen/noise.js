/** Seeded instrument chatter: the short codes and coordinates that fill a readout until real data replaces them. */
const pick = (r, a) => a[Math.floor(r() * a.length)];
const dig = (r, n) => Array.from({ length: n }, () => Math.floor(r() * 10)).join('');
const WORDS = ['TR', 'JT', 'VAR', 'CAM', 'UTC', 'REV', 'LOCK', 'GATE', 'SEQ', 'RAD', 'MASS', 'DRV', 'AUX', 'NAV'];
export const token = (r) => {
  const k = r();
  return k < 0.3
    ? `0.${dig(r, 4)}`
    : k < 0.55
      ? dig(r, 4)
      : k < 0.7
        ? dig(r, 3)
        : k < 0.8
          ? dig(r, 2)
          : k < 0.88
            ? '__'
            : k < 0.96
              ? pick(r, WORDS)
              : `${pick(r, WORDS)}-${dig(r, 2)}`;
};
/** A line of groups, at most n characters. */
export function chatter(r, n = 24) {
  let s = token(r);
  for (;;) {
    const t = token(r);
    if (s.length + t.length + 1 > n) return s;
    s += ' ' + t;
  }
}
export { pick, dig };
