const path=require('path');
const KKBP=require('../core/kkbp-pipeline.js');
let ok=0,fail=0;function a(v,m){if(v){ok++;console.log(' ✓',m)}else{fail++;console.error(' ✗',m)}}
const group={traverse(fn){[
 {isMesh:true,name:'Body',material:{name:'cf_m_body',map:null}},
 {isBone:true,name:'cf_j_head'}, {isBone:true,name:'cf_j_spine01'}
].forEach(fn)}};
const info=KKBP.classify(group);
a(info.meshes===1,'counts mesh');a(info.bones===2,'counts bones');a(info.isKoikatsu,'detects KK bone naming');
a(KKBP.clean('Materials\\cf_m_body_MainTex.png')==='cfmbodymaintex','normalizes texture path');
const files=KKBP.textureIndex([{name:'cf_m_body_MainTex.png',path:'tex/cf_m_body_MainTex.png'},{name:'cf_m_body_Normal.png',path:'tex/cf_m_body_Normal.png'}]);
a(KKBP.matchTexture('cf_m_body',files,'map').name==='cf_m_body_MainTex.png','prefers base color texture');
a(KKBP.matchTexture('cf_m_body',files,'normalMap').name==='cf_m_body_Normal.png','matches normal texture');
console.log(`Result: ${ok} passed, ${fail} failed`);process.exit(fail?1:0);
