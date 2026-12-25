/**
 * The controls every piece shares, whatever it draws:
 *
 *   value      0 to 1    the number the piece shows
 *   state      idle, reading, locked, alert
 *   intensity  0 to 1    how strongly the accents show
 *   rank       hero, support, quiet
 *   fui-change           one event for every change a person makes
 *
 * seed and detail are shared too, on the pieces that have them.
 *
 * A piece keeps its number in its own unit (degrees, a notch, a level) and says which prop that is:
 *
 *   static drive = { prop: 'heading', from: 0, to: 359, snap: true };
 *
 * `from` and `to` are the native numbers for value 0 and value 1. Either can be a function of the element, for a scale
 * that depends on another prop. `snap` keeps whole numbers. Use `list` in place of from and to for a prop that is one of a
 * list of names. When the native prop is already called value and runs from
 * 0 to 1, write `static drive = 'value'`.
 */
export const STATES = ['idle', 'reading', 'locked', 'alert'];
export const RANKS = ['hero', 'support', 'quiet'];

const COMMON = {
  state: {
    type: 'enum',
    options: STATES,
    default: 'reading',
    shared: true,
    summary: 'idle fades the accents, reading is normal, locked holds, alert turns them to the alert colour.',
  },
  intensity: {
    type: 'number',
    min: 0,
    max: 1,
    step: 0.05,
    default: 1,
    shared: true,
    summary: 'How strongly the accents show. 0 leaves only the ink.',
  },
  rank: {
    type: 'enum',
    options: RANKS,
    default: 'support',
    shared: true,
    summary: 'hero draws heavier lines, support is normal, quiet is thin, pale and still. Use one hero on a screen.',
  },
};

const ratio = (n, a, b) => (b === a ? 0 : Math.min(1, Math.max(0, (n - a) / (b - a))));
const at = (edge, el) => (typeof edge === 'function' ? edge(el) : edge);

/** The native number for a share of the range. */
export function fromShare(drive, el, share) {
  if (drive.list) return drive.list[Math.round(share * (drive.list.length - 1))];
  const a = at(drive.from, el);
  const b = at(drive.to, el);
  const n = a + (b - a) * share;
  return drive.snap ? Math.round(n) : +n.toFixed(4);
}
/** The share of the range for a native number. */
export function toShare(drive, el, n) {
  if (drive.list) return +ratio(drive.list.indexOf(n), 0, drive.list.length - 1).toFixed(4);
  return +ratio(n, at(drive.from, el), at(drive.to, el)).toFixed(4);
}

/** Give a class the shared props. define() calls this before it registers the tag. */
export function share(Cls) {
  const { meta } = Cls;
  if (typeof Cls.drive === 'string') Cls.drive = { prop: Cls.drive, from: 0, to: 1 };
  const own = { ...meta.props };
  const add = {};
  const { drive } = Cls;
  if (drive && drive.prop !== 'value' && !own.value) {
    const defaults = { get: (k) => own[k].default };
    add.value = {
      type: 'number',
      min: 0,
      max: 1,
      step: 0.01,
      default: toShare(drive, defaults, own[drive.prop].default),
      shared: true,
      summary: `The same control as ${drive.prop}, from 0 to 1.`,
    };
  }
  for (const k in COMMON) if (!own[k] || own[k].shared) add[k] = COMMON[k];
  // a subclass may share its parent's meta object, so replace it instead of changing it
  meta.props = { ...own, ...add };
}

const told = new Set();
/** Say something once in the console, for a page that uses an old name. */
export function tell(key, message) {
  if (told.has(key)) return;
  told.add(key);
  console.warn(message);
}

/**
 * How state, intensity and rank reach the drawing: they change the tokens on the element, so SVG, CSS and canvas pieces
 * all follow without knowing about it. --fui-lead-* are the theme's own colours, set next to the theme (tokens.css).
 */
export const CONTRACT_CSS = `
[data-fui-set]{
--fui-signal:color-mix(in srgb,var(--fui-tint,var(--fui-lead)) calc(var(--fui-i,1)*100%),var(--fui-dim));
--fui-signal-2:color-mix(in srgb,var(--fui-tint,var(--fui-lead-2)) calc(var(--fui-i,1)*100%),var(--fui-dim));
--fui-signal-3:color-mix(in srgb,var(--fui-tint,var(--fui-lead-3)) calc(var(--fui-i,1)*100%),var(--fui-dim))}
[data-fui-set]:is([state=reading],[state=locked]){--fui-tint:initial}
[data-fui-set]:is([state=idle],[rank=quiet]){--fui-tint:var(--fui-dim)}
[data-fui-set][state=alert]{--fui-tint:var(--fui-alert)}
[data-fui-set][rank=hero]{--fui-stroke-hair:1.5px;--fui-stroke-regular:2.4px;--fui-stroke-heavy:4.5px}
[data-fui-set][rank=quiet]{--fui-stroke-hair:.6px;--fui-stroke-regular:.8px;--fui-stroke-heavy:1.4px;--fui-ink:color-mix(in srgb,var(--fui-lead-ink) 62%,var(--fui-surface))}
[data-fui-set][rank=quiet] *{animation:none!important}
`;
/** What a person did. Each of these also goes out as fui-change, with the shared value and state. */
export const USER_EVENTS = new Set(['fui-input', 'fui-select', 'fui-step', 'fui-lock', 'fui-toggle', 'fui-adjust']);
