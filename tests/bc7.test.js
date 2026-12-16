// BC7: so khớp từng byte với bộ giải mã chuẩn (Pillow/bcdec) trên 1600 khối ngẫu nhiên, đủ 8 mode
const B = require('../bc7.js'), fs = require('fs'), path = require('path'), crypto = require('crypto'), assert = require('assert');
const d = fs.readFileSync(path.join(__dirname, 'fixtures', 'rand.bc7')), W = 64, H = 400;
const bgra = B.decodeBGRA(new Uint8Array(d), W, H), rgba = Buffer.alloc(bgra.length);
for (let i = 0; i < bgra.length; i += 4) { rgba[i] = bgra[i + 2]; rgba[i + 1] = bgra[i + 1]; rgba[i + 2] = bgra[i]; rgba[i + 3] = bgra[i + 3]; }
assert.strictEqual(crypto.createHash('sha256').update(rgba).digest('hex'), 'fe36bdc413ed1be3489afa399013130ffbb24bc3e8ad4d80eff505b50c049ea1');
console.log('bc7.test: đạt (khớp bộ giải mã chuẩn)');
