/* Bộ giải mã BC7 (BPTC) thuần JS — không cần mạng, không WASM. Trả về BGRA như texture2ddecoder.
 * Bảng partition lấy từ đặc tả BC7; đã so khớp từng điểm ảnh với bộ giải mã chuẩn (tests/bc7.test.js). */
(function (g) {
'use strict';
const P2 = [52428, 34952, 61166, 60616, 51328, 65260, 65224, 60544, 51200, 65516, 65152, 59392, 65512, 65280, 65520, 61440, 63248, 142, 28928, 2254, 140, 29456, 12544, 36046, 2188, 12560, 26214, 13932, 6120, 4080, 29070, 14748, 43690, 61680, 23130, 13260, 15420, 21930, 38550, 42330, 29646, 5064, 12876, 15324, 27030, 49980, 39270, 1632, 626, 1252, 20032, 10016, 51510, 37740, 14790, 25500, 37686, 40134, 33150, 59160, 52464, 4044, 30532, 60962];
const P3 = [2858963024, 1784303680, 1515864576, 1414570152, 2779054080, 2694860880, 1431675040, 1515868240, 2857697280, 2857719040, 2863289600, 2425393296, 2492765332, 2762253476, 2846200912, 705315408, 2777960512, 172118100, 2779096320, 1436590240, 2829603924, 1785348160, 2762231808, 437912832, 5285028, 2862977168, 342452500, 1768494080, 2693105056, 2860651540, 1352967248, 1784283648, 2846195712, 1351655592, 2829094992, 606348324, 11162880, 613566756, 608801316, 1352993360, 1342874960, 2863285316, 1717960704, 2778768800, 1352683680, 1764256040, 1152035396, 1717986816, 2856600644, 1420317864, 2508232064, 2526451200, 2824098984, 2157286784, 2853442580, 2526412800, 2863272980, 2689618080, 2695210400, 2516582400, 1082146944, 2846402984, 2863311428, 709513812];
const A2 = [15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,2,8,2,2,8,8,15,2,8,2,2,8,8,2,2,15,15,6,8,2,8,15,15,2,8,2,2,2,15,15,6,6,2,6,8,15,15,2,2,15,15,15,15,15,2,2,15];
const A3a = [3,3,15,15,8,3,15,15,8,8,6,6,6,5,3,3,3,3,8,15,3,3,6,10,5,8,8,6,8,5,15,15,8,15,3,5,6,10,8,15,15,3,15,5,15,15,15,15,3,15,5,5,5,8,5,10,5,10,8,13,15,12,3,3];
const A3b = [15,8,8,3,15,15,3,8,15,15,15,15,15,15,15,8,15,8,15,3,15,8,15,8,3,15,6,10,15,15,10,8,15,3,15,10,10,8,9,10,6,15,8,15,3,6,6,8,15,3,15,15,15,15,15,15,15,15,15,15,3,15,15,8];
const W2 = [0,21,43,64], W3 = [0,9,18,27,37,46,55,64], W4 = [0,4,9,13,17,21,26,30,34,38,43,47,51,55,60,64];
const WT = { 2: W2, 3: W3, 4: W4 };
// subsets, partBits, rotBits, idxSel, colorBits, alphaBits, pbit(0 none,1 mỗi đầu mút,2 chung subset), idxBits, idx2Bits
const M = [
  [3, 4, 0, 0, 4, 0, 1, 3, 0], [2, 6, 0, 0, 6, 0, 2, 3, 0], [3, 6, 0, 0, 5, 0, 0, 2, 0], [2, 6, 0, 0, 7, 0, 1, 2, 0],
  [1, 0, 2, 1, 5, 6, 0, 2, 3], [1, 0, 2, 0, 7, 8, 0, 2, 2], [1, 0, 0, 0, 7, 7, 1, 4, 0], [2, 6, 0, 0, 5, 5, 1, 2, 0]
];
const ep = new Int32Array(48), ix = new Uint8Array(16), ix2 = new Uint8Array(16), px = new Uint8Array(64);
// Giải mã 1 khối 16 byte tại b[o..o+16) → out[4*16] dạng RGBA
function block(b, o, out) {
  const b0 = b[o]; let mode = 0;
  if (!b0) { out.fill(0, 0, 64); return; }
  while (!((b0 >> mode) & 1)) mode++;
  const [ns, pb, rb, isb, cb, ab, pt, ib, i2b] = M[mode];
  let pos = mode + 1;
  const rd = n => { if (!n) return 0; let v = 0, got = 0; while (got < n) { const bi = pos >> 3, sh = pos & 7, take = Math.min(8 - sh, n - got); v |= ((b[o + bi] >> sh) & ((1 << take) - 1)) << got; got += take; pos += take; } return v; };
  const part = rd(pb), rot = rd(rb), isel = rd(isb), ne = ns * 2;
  for (let c = 0; c < 3; c++) for (let e = 0; e < ne; e++) ep[e * 4 + c] = rd(cb);
  if (ab) for (let e = 0; e < ne; e++) ep[e * 4 + 3] = rd(ab);
  let cp = cb, ap = ab;
  if (pt === 1) { for (let e = 0; e < ne; e++) { const p = rd(1); for (let c = 0; c < 3; c++) ep[e * 4 + c] = ep[e * 4 + c] << 1 | p; if (ab) ep[e * 4 + 3] = ep[e * 4 + 3] << 1 | p; } cp++; if (ab) ap++; }
  else if (pt === 2) { for (let s = 0; s < ns; s++) { const p = rd(1); for (let e = s * 2; e < s * 2 + 2; e++) for (let c = 0; c < 3; c++) ep[e * 4 + c] = ep[e * 4 + c] << 1 | p; } cp++; }
  for (let e = 0; e < ne; e++) {
    for (let c = 0; c < 3; c++) { const v = ep[e * 4 + c]; ep[e * 4 + c] = (v << (8 - cp)) | (v >> (2 * cp - 8)); }
    if (ab) { const v = ep[e * 4 + 3]; ep[e * 4 + 3] = (v << (8 - ap)) | (v >> (2 * ap - 8)); } else ep[e * 4 + 3] = 255;
  }
  // chỉ số: điểm neo của từng subset có 1 bit ít hơn (bit cao = 0)
  const sub = i => ns === 1 ? 0 : ns === 2 ? (P2[part] >> i) & 1 : (P3[part] >> (2 * i)) & 3;
  const anchor = (i) => i === 0 ? true : ns === 2 ? A2[part] === i : ns === 3 && (A3a[part] === i || A3b[part] === i);
  for (let i = 0; i < 16; i++) { const a = anchor(i) ? 1 : 0; ix[i] = rd(ib - a); }
  if (i2b) for (let i = 0; i < 16; i++) ix2[i] = rd(i === 0 ? i2b - 1 : i2b);
  for (let i = 0; i < 16; i++) {
    const s = sub(i), e0 = s * 8, e1 = e0 + 4;
    let ci, ca, cbits, abits;
    if (i2b) { if (isel) { ci = ix2[i]; cbits = i2b; ca = ix[i]; abits = ib; } else { ci = ix[i]; cbits = ib; ca = ix2[i]; abits = i2b; } }
    else { ci = ca = ix[i]; cbits = abits = ib; }
    const wc = WT[cbits][ci], wa = WT[abits][ca];
    let r = ((64 - wc) * ep[e0] + wc * ep[e1] + 32) >> 6, gg = ((64 - wc) * ep[e0 + 1] + wc * ep[e1 + 1] + 32) >> 6, bl = ((64 - wc) * ep[e0 + 2] + wc * ep[e1 + 2] + 32) >> 6;
    let al = ((64 - wa) * ep[e0 + 3] + wa * ep[e1 + 3] + 32) >> 6, t;
    if (rot === 1) { t = al; al = r; r = t; } else if (rot === 2) { t = al; al = gg; gg = t; } else if (rot === 3) { t = al; al = bl; bl = t; }
    out[i * 4] = r; out[i * 4 + 1] = gg; out[i * 4 + 2] = bl; out[i * 4 + 3] = al;
  }
}
// data: khối BC7 liên tiếp (bw*bh khối) → trả BGRA width×(bh*4)
function decodeBGRA(data, width, height) {
  const bw = (width + 3) >> 2, bh = (height + 3) >> 2, out = new Uint8Array(width * height * 4), tmp = new Uint8Array(64);
  for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
    block(data, (by * bw + bx) * 16, tmp);
    for (let y = 0; y < 4 && by * 4 + y < height; y++) for (let x = 0; x < 4 && bx * 4 + x < width; x++) {
      const s = (y * 4 + x) * 4, d = ((by * 4 + y) * width + bx * 4 + x) * 4;
      out[d] = tmp[s + 2]; out[d + 1] = tmp[s + 1]; out[d + 2] = tmp[s]; out[d + 3] = tmp[s + 3];
    }
  }
  return out;
}
g.BC7 = { decodeBGRA, block };
if (typeof module !== 'undefined' && module.exports) module.exports = g.BC7;
})(typeof window !== 'undefined' ? window : globalThis);
