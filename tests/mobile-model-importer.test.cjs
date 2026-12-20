const fs=require('fs'),assert=require('assert');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const source=fs.readFileSync(require('path').join(__dirname,'..','core/mobile-model-importer.js'),'utf8');
for(const name of ['FBXLoader.js','GLTFLoader.js','OBJLoader.js','MTLLoader.js']) assert(html.includes(name),'missing '+name);
assert(html.includes('core/mobile-model-importer.js'));
for(const ext of ['.fbx','.glb','.gltf','.obj']) assert(source.includes("'"+ext.slice(1)+"'"),'missing '+ext);
for(const metric of ['meshes','skinned','bones','morphs','materials','textures','triangles']) assert(source.includes(metric),'missing '+metric);
assert(source.includes('URL.createObjectURL'));
console.log('PASS mobile-model-importer wiring and format coverage');
