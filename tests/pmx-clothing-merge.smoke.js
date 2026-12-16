const fs=require('fs'),path=require('path'),assert=require('assert');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
for(const token of ['function mergePMXClothes(sourceIndex)','skinIndex','skinWeight','target.mesh.skeleton','Thiếu ','function removeMergedClothing','Ghép mesh vào model đang chọn','Mesh đã ghép','morphAttributes.position','morphTargetDictionary','boneMorphWeights','function rebuildMergedPhysics','jtLocal','rebuildMergedPhysics(target)']) assert(html.includes(token),'missing clothing merge feature: '+token);
const sw=fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8');assert(sw.includes("const V = 'vnc-v75'"));
console.log('pmx clothing merge smoke: passed');
