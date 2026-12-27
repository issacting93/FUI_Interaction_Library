/**
 * Play a short movement once, counted in film frames, so pieces that start together stay together.
 *
 *   await play(el, 11, (f) => pose(f));     f runs from 0 to 11, with parts of a frame in between
 *
 * It uses the shared loop. Under reduced motion it draws the last frame and is done. Starting another movement on the same
 * element ends the first one where it is. The promise gives true if the movement ran to its end.
 */
import { frame, still } from './loop.js';
import { num } from './theme.js';

export const FPS = 30000 / 1001;
const running = new WeakMap();

export function halt(el) {
  running.get(el)?.();
}
export function play(el, frames, draw) {
  halt(el);
  if (still()) {
    draw(frames);
    return Promise.resolve(true);
  }
  const speed = num(el, 'motion-speed', 1) || 1;
  draw(0);
  return new Promise((done) => {
    let f = 0;
    let last = 0;
    const end = (whole) => {
      off();
      running.delete(el);
      done(whole);
    };
    const off = frame((t) => {
      if (still()) f = frames;
      else if (last) f = Math.min(frames, f + (Math.min(100, t - last) / 1000) * FPS * speed);
      last = t;
      draw(f);
      if (f >= frames) end(true);
    });
    running.set(el, () => end(false));
  });
}
/** Read a list of samples, one per frame, at any moment. Holds its first and last sample. */
export function sample(list, f) {
  const x = Math.min(Math.max(f, 0), list.length - 1);
  const i = Math.floor(x);
  return x === i ? list[i] : list[i] + (list[i + 1] - list[i]) * (x - i);
}
/** 0 before a, 1 after b, straight in between. */
export const ramp = (f, a, b) => Math.min(Math.max((f - a) / (b - a), 0), 1);
