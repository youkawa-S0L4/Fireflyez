/**
 * Smoke test UnifiedModel (chạy bằng node, không cần DOM).
 * node tests/unified-model.test.cjs
 */
const path = require('path');
const fs = require('fs');
const vm = require('vm');

const code = fs.readFileSync(path.join(__dirname, '../core/unified-model.js'), 'utf8');
const sandbox = {
  console,
  module: { exports: {} },
  window: {},
  globalThis: {}
};
sandbox.window = sandbox.globalThis = sandbox;
vm.runInNewContext(code, sandbox);
const UM = sandbox.module.exports.fromPMX ? sandbox.module.exports : sandbox.UnifiedModel;
if (!UM || !UM.fromPMX) {
  console.error('FAIL: UnifiedModel not exported');
  process.exit(1);
}

let ok = 0, fail = 0;
function assert(cond, msg) {
  if (cond) { ok++; console.log('  ✓', msg); }
  else { fail++; console.error('  ✗', msg); }
}

console.log('UnifiedModel v' + UM.VERSION);

// --- fromPMX with minimal fake P ---
const fakeP = {
  ver: 2.1,
  pos: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
  nor: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]),
  uv: new Float32Array([0, 0, 1, 0, 0, 1]),
  si: new Uint16Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
  sw: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]),
  idx: new Uint32Array([0, 1, 2]),
  tex: ['tex0.png'],
  mt: [
    { name: 'Body', d: [1, 1, 1, 1], fl: 0, t: 0, ec: [0, 0, 0, 1], es: 0.5, sp: -1, sm: 0, tn: -1, n: 1 },
    { name: 'Bra', d: [1, 0.8, 0.8, 1], fl: 0, t: 0, ec: [0, 0, 0, 1], es: 0, sp: -1, sm: 0, tn: -1, n: 0 }
  ],
  bn: [
    { name: 'センター', x: 0, y: 0, z: 0, par: -1, lay: 0, fl: 0 },
    { name: '上半身', x: 0, y: 1, z: 0, par: 0, lay: 0, fl: 0 }
  ],
  mo: [
    { name: 'まばたき', t: 1, d: null },
    { name: 'nude', t: 1, d: null },
    { name: 'bra off', t: 1, d: null }
  ],
  rb: [],
  jt: []
};

const um = UM.fromPMX(fakeP, 'test_char');
assert(um.source === 'pmx', 'source = pmx');
assert(um.bones.length === 2, '2 bones');
assert(um.materials.length === 2, '2 materials');
assert(um.morphs.length === 3, '3 morphs');
assert(um.meshes.length === 1, '1 mesh');
assert(um.meta.vertexCount === 3, 'vertexCount 3');
assert(um.raw === fakeP, 'raw keeps original P');

// clothing classification
assert(um.materials[1].clothingGroup === 'underwear' || UM.classifyClothing('Bra') === 'underwear', 'Bra → underwear');
assert(UM.classifyClothing('Hair') === 'hair', 'Hair → hair');
assert(UM.isAdultName('nude'), 'isAdultName nude');
assert(UM.isAdultName('まばたき') === false, 'blink not adult');

// optimizeR18
const st = UM.optimizeR18(um);
assert(st && st.adultMorphs >= 1, 'optimizeR18 finds adult morphs');
assert(um.meta.isAdultHint === true, 'isAdultHint set');
assert(um.meta.r18 && um.meta.r18.adultMorphs >= 1, 'meta.r18 present');

// presets
const presets = UM.getR18Presets(um);
assert(presets.nude && Array.isArray(presets.nude.show), 'preset nude');
assert(presets.underwear && Array.isArray(presets.underwear.hideMats), 'preset underwear');
assert(presets.categories && presets.categories.face, 'categories.face');

// from3DMigoto with minimal group-like
const fakeGroup = {
  traverse(fn) {},
  name: 'test3dm'
};
const um3 = UM.from3DMigoto(fakeGroup, { name: 'Ganyu Mod', character: 'ganyu', game: 'genshin', isAdultHint: true });
assert(um3.source === '3dmigoto', '3dm source');
assert(um3.meta.character === 'ganyu', 'character id');
assert(um3.meta.isAdultHint === true, 'adult hint from opts');

// Koikatsu stub
let threw = false;
try { UM.fromKoikatsu({ card: new ArrayBuffer(0) }); } catch (e) { threw = true; }
assert(threw, 'fromKoikatsu without mesh throws');

console.log('\nResult: ' + ok + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
