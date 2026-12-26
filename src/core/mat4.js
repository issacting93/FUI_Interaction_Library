/** Just enough 4x4 matrix maths for one small renderer. Column-major Float32Array-compatible arrays, right-handed. */
export const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
/** mul(a, b, c) = a · b · c, applied right to left. */
export function mul(...ms) {
  return ms.reduce((a, b) => {
    const o = new Array(16);
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++)
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  });
}
export const translate = ([x, y, z]) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
export const scale = (s) => [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1];
/** Rotation by `a` radians about a unit axis through the origin. */
export function rotate([x, y, z], a) {
  const c = Math.cos(a),
    s = Math.sin(a),
    t = 1 - c;
  return [
    t * x * x + c,
    t * x * y + s * z,
    t * x * z - s * y,
    0,
    t * x * y - s * z,
    t * y * y + c,
    t * y * z + s * x,
    0,
    t * x * z + s * y,
    t * y * z - s * x,
    t * z * z + c,
    0,
    0,
    0,
    0,
    1,
  ];
}
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const times = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const unit = (a) => times(a, 1 / Math.hypot(...a));
/** Turn a direction by a matrix (no translation). */
export const turnDir = (m, [x, y, z]) => [
  m[0] * x + m[4] * y + m[8] * z,
  m[1] * x + m[5] * y + m[9] * z,
  m[2] * x + m[6] * y + m[10] * z,
];
/** Signed angle that turns direction a onto b about a unit axis. */
export const angleTo = (axis, a, b) => Math.atan2(dot(cross(a, b), axis), dot(a, b));
/** View matrix looking from `eye` at the origin. */
export function lookAtOrigin(eye, up) {
  const z = unit(eye),
    x = unit(cross(up, z)),
    y = cross(z, x);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
}
/** Perspective where a unit at distance `dist` covers `px` pixels and the origin lands on pixel (cx, cy) of a w × h view. */
export function project({ w, h, cx, cy, px, dist, near, far }) {
  return [
    (2 * dist * px) / w,
    0,
    0,
    0,
    0,
    (2 * dist * px) / h,
    0,
    0,
    1 - (2 * cx) / w,
    (2 * cy) / h - 1,
    (far + near) / (near - far),
    -1,
    0,
    0,
    (2 * far * near) / (near - far),
    0,
  ];
}
