/**
 * The one thing every part of the archive shares: which record is current, how far the ring has turned, and what is being read.
 * Parts change it through these methods and hear about it through on(). They never talk to each other.
 */
export function createArchive(list, start = 0) {
  const subs = new Set(),
    n = list.length,
    tell = (what) => subs.forEach((f) => f(what));
  const s = {
    list,
    at: Math.max(0, Math.min(n - 1, start)),
    turn: 0,
    reading: null,
    live: false,
    get record() {
      return list[s.at];
    },
    /** Go to a record the short way round. `turn` keeps counting past a full circle, so rings never unwind. */
    go(i) {
      i = Math.max(0, Math.min(n - 1, i));
      if (i === s.at) return false;
      let d = (i - s.at + n) % n;
      if (d > n / 2) d -= n;
      s.at = i;
      s.turn += d;
      tell('record');
      return true;
    },
    step(d) {
      return s.go((s.at + d + n) % n);
    },
    read(record = s.record) {
      if (s.reading) return;
      s.reading = record;
      tell('read');
    },
    close() {
      if (!s.reading) return;
      s.reading = null;
      tell('close');
    },
    /** The opening has finished, so the records may appear. */
    ready() {
      if (s.live) return;
      s.live = true;
      tell('live');
    },
    on(f) {
      subs.add(f);
      return () => subs.delete(f);
    },
  };
  s.turn = s.at;
  return s;
}
