/* How the brass rotor moves: a heavy weight on a free bearing. It swings, it can go right over the top, and it comes to rest hanging
   down. Whatever it does winds the barrel. Pure maths, no drawing. Angles are clockwise. */
const G = 7.5, // how hard the weight wants to hang down
  DRAG = 0.34;

export function movement({ still = false, on = () => {} } = {}) {
  const S = { run: true, a: -0.62, v: 0, wind: 0, going: 0, beat: 0, osc: 0 };
  let wait = 0.6,
    side = 1,
    tick = 0;
  return {
    S,
    /** Give the weight a push. n above 1 pushes harder; a negative n pushes the other way. */
    push(n = 1) {
      if (still) S.a += n * 0.5;
      else S.v += n * 3.6;
      on('click');
    },
    step(dt) {
      if (still) return;
      // while it runs by itself, a small movement of the wrist now and then
      wait -= dt;
      if (S.run && wait < 0) {
        S.v += side * (2.6 + 1.9 * Math.abs(Math.sin(S.beat * 0.37)));
        side = -side;
        wait = 3.4;
      }
      const was = S.v;
      S.v += (-G * Math.sin(S.a) - DRAG * S.v) * dt;
      S.a += S.v * dt;
      if (was * S.v < 0 && Math.abs(Math.sin(S.a)) > 0.3) on('tick');
      S.wind += Math.abs(S.v) * dt * 0.09; // it winds whichever way it swings
      S.beat += dt;
      S.osc = Math.sin(S.beat * 11) * 1.9;
      // the train moves on in steps, one for each half swing of the balance
      const n = Math.floor((S.beat * 11) / Math.PI);
      if (n !== tick) {
        tick = n;
        on('beat');
      }
      S.going += (n * 0.03 - S.going) * Math.min(1, dt * 38);
    },
  };
}

// small synthetic sounds, off until asked for
export function voice() {
  let ac,
    nb,
    live = false;
  const click = (f, q, g, dur) => {
    const s = ac.createBufferSource();
    s.buffer = nb;
    const b = ac.createBiquadFilter();
    b.type = 'bandpass';
    b.frequency.value = f * (0.94 + Math.random() * 0.12);
    b.Q.value = q;
    const v = ac.createGain(),
      t = ac.currentTime;
    v.gain.setValueAtTime(g, t);
    v.gain.exponentialRampToValueAtTime(0.0004, t + dur);
    s.connect(b).connect(v).connect(ac.destination);
    s.start(t, Math.random());
    s.stop(t + dur);
  };
  const V = {
    set(on) {
      live = on;
      if (!on) return;
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
        const d = nb.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      ac.resume();
    },
    play(k) {
      if (!live || !ac) return;
      if (k === 'tick') click(2100, 7, 0.16, 0.025);
      if (k === 'beat') click(4200, 9, 0.12, 0.02);
      if (k === 'click') click(3200, 5, 0.4, 0.04);
      if (k === 'thud') {
        const o = ac.createOscillator(),
          v = ac.createGain(),
          t = ac.currentTime;
        o.frequency.setValueAtTime(150, t);
        o.frequency.exponentialRampToValueAtTime(48, t + 0.13);
        v.gain.setValueAtTime(0.35, t);
        v.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        o.connect(v).connect(ac.destination);
        o.start();
        o.stop(t + 0.21);
        click(2300, 3, 0.5, 0.06);
      }
    },
  };
  return V;
}
