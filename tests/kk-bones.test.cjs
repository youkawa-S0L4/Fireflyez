const path = require('path');
const fs = require('fs');
const vm = require('vm');
const code = fs.readFileSync(path.join(__dirname, '../core/kk-bones.js'), 'utf8');
const sandbox = { console, module: { exports: {} }, window: {}, globalThis: {} };
sandbox.window = sandbox.globalThis = sandbox;
vm.runInNewContext(code, sandbox);
const KK = sandbox.module.exports.fromPMX ? null : (sandbox.module.exports.toMMD ? sandbox.module.exports : sandbox.KKBones);
if (!KK || !KK.toMMD) { console.error('FAIL export'); process.exit(1); }
let ok=0,fail=0;
function assert(c,m){if(c){ok++;console.log('  ✓',m)}else{fail++;console.error('  ✗',m)}}
console.log('KKBones v'+KK.VERSION);
assert(KK.toMMD('cf_j_head')==='頭', 'cf_j_head → 頭');
assert(KK.toMMD('cf_j_spine01')==='上半身', 'spine01 → 上半身');
assert(KK.toMMD('cf_j_arm00_L')==='左腕', 'arm L');
assert(KK.toMMD('cf_j_thigh00_R')==='右足', 'thigh R');
assert(KK.toMMD('unknown_bone')==='unknown_bone', 'passthrough');
const bones=[{name:'cf_j_head'},{name:'cf_j_neck'},{name:'misc'}];
const r=KK.remapSkeleton(bones,[{name:'a'},{name:'b'},{name:'c'}]);
assert(r.renamed===2, 'renamed 2');
assert(bones[0].name==='頭', 'bone renamed');
const map=KK.buildNameMap([{name:'頭'},{name:'首'}]);
assert(KK.resolveIndex(map,'cf_j_head')===0, 'resolve via map');
console.log('\nResult:',ok,'passed,',fail,'failed');
process.exit(fail?1:0);
