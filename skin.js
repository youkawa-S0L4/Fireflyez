/* Gắn mesh mod (tư thế đứng) vào xương PMX: tự canh tỉ lệ rồi mượn trọng số của đỉnh PMX gần nhất. */
(function (g) {
'use strict';
function grid(p, c) {
  const G = new Map(), key = (x, y, z) => x + ',' + y + ',' + z, n = p.length / 3;
  for (let i = 0; i < n; i++) { const k = key(Math.floor(p[i * 3] / c), Math.floor(p[i * 3 + 1] / c), Math.floor(p[i * 3 + 2] / c)); (G.get(k) || G.set(k, []).get(k)).push(i); }
  return function near(x, y, z, max) {
    const X = Math.floor(x / c), Y = Math.floor(y / c), Z = Math.floor(z / c); let best = -1, bd = Infinity;
    for (let r = 0; r <= max; r++) {
      for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let d = -r; d <= r; d++) {
        if (Math.max(Math.abs(a), Math.abs(b), Math.abs(d)) !== r) continue;
        for (const i of G.get(key(X + a, Y + b, Z + d)) || []) { const q = (p[i * 3] - x) ** 2 + (p[i * 3 + 1] - y) ** 2 + (p[i * 3 + 2] - z) ** 2; if (q < bd) { bd = q; best = i; } }
      }
      if (best >= 0 && bd <= (r * c) ** 2) break;
    }
    return { i: best, d: Math.sqrt(bd) };
  };
}
const med = a => a.sort((x, y) => x - y)[a.length >> 1];
function fit(pmx, mod) {
  const near = grid(pmx, 0.5), S = [], step = Math.max(1, Math.floor(mod.length / 3 / 160)) * 3;
  for (let i = 0; i + 2 < mod.length; i += step) S.push([mod[i], mod[i + 1], mod[i + 2]]);
  let best = null;
  for (let s = 10; s <= 15.01; s += 0.2) for (const sx of [1, -1]) for (const sz of [1, -1]) {
    let dy = 0;
    for (let it = 0; it < 3; it++) {
      const e = [], d = [];
      for (const [x, y, z] of S) { const q = near(x * s * sx, y * s + dy, z * s * sz, 4); if (q.i >= 0) { e.push(pmx[q.i * 3 + 1] - y * s - dy); d.push(q.d); } else d.push(9); }
      const err = med(d);
      if (!best || err < best.err) best = { s, sx, sz, dy, err };
      if (e.length) dy += med(e);
    }
  }
  return best;
}
g.VNCSkin = { grid, fit };
if (typeof module !== 'undefined' && module.exports) module.exports = g.VNCSkin;
})(typeof window !== 'undefined' ? window : globalThis);
