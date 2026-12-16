const path = require('path');
const fs = require('fs');
const vm = require('vm');
const code = fs.readFileSync(path.join(__dirname, '../core/kk-card.js'), 'utf8');
const sandbox = { console, module: { exports: {} }, window: {}, globalThis: {}, TextDecoder, Blob: class{}, URL: { createObjectURL: ()=>'blob:x' } };
sandbox.window = sandbox.globalThis = sandbox;
vm.runInNewContext(code, sandbox);
const C = sandbox.module.exports.parseCard ? sandbox.module.exports : sandbox.KKCard;
if (!C) { console.error('FAIL'); process.exit(1); }
let ok=0,fail=0;
function assert(c,m){if(c){ok++;console.log('  ✓',m)}else{fail++;console.error('  ✗',m)}}
console.log('KKCard v'+C.VERSION);
// minimal fake: PNG sig + IHDR stub won't have IEND properly - test non-card
const notPng = new Uint8Array([1,2,3]);
assert(C.isCard(notPng)===false, 'reject non-png');
// Build minimal PNG with IEND + KK header
function makeFakeCard() {
  const sig = [0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a];
  // minimal IHDR + IEND
  // IEND chunk: len=0, type=IEND, crc
  const iend = [0,0,0,0, 0x49,0x45,0x4e,0x44, 0xae,0x42,0x60,0x82];
  const headerStr = Buffer.from('【KoiKatuChara】','utf8');
  const verStr = Buffer.from('0.0.0','utf8');
  const parts = [];
  parts.push(Buffer.from(sig));
  parts.push(Buffer.from(iend));
  // product 100
  const prod = Buffer.alloc(4); prod.writeInt32LE(100);
  parts.push(prod);
  parts.push(Buffer.from([headerStr.length])); parts.push(headerStr);
  parts.push(Buffer.from([verStr.length])); parts.push(verStr);
  // face image empty len 0
  const faceLen = Buffer.alloc(4); faceLen.writeInt32LE(0);
  parts.push(faceLen);
  // some text with name
  parts.push(Buffer.from('lastnameあいうfirstname花子','utf8'));
  return Buffer.concat(parts);
}
const card = C.parseCard(makeFakeCard());
assert(card.isCard===true, 'detect card');
assert(/KoiKatu/i.test(card.header), 'header');
assert(card.productNo===100, 'product 100');
assert(card.version==='0.0.0', 'version');
console.log('\nResult:',ok,'passed,',fail,'failed');
process.exit(fail?1:0);
