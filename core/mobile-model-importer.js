/* Generic SFW 3D importer for the mobile viewer. Supports FBX, GLB/glTF and OBJ.
 * Files are processed locally; no upload or remote asset extraction is performed. */
(function () {
  'use strict';
  const button = document.createElement('button');
  button.id = 'bimport3d'; button.type = 'button'; button.textContent = '＋ 3D';
  button.title = 'Nhập model 3D: FBX, GLB, glTF hoặc OBJ';
  const top = document.getElementById('top');
  if (top) top.appendChild(button);
  const picker = document.createElement('input');
  picker.type = 'file'; picker.multiple = true; picker.accept = '.fbx,.glb,.gltf,.obj,.mtl,.png,.jpg,.jpeg,.webp,.tga,.bin'; picker.hidden = true;
  picker.id = 'mobile3d-files'; document.body.appendChild(picker);
  const panel = document.createElement('section'); panel.id = 'mobile3d-info';
  panel.style.cssText = 'position:fixed;right:10px;bottom:12px;z-index:28;max-width:min(330px,85vw);max-height:35vh;overflow:auto;padding:10px 12px;border:1px solid #7778;border-radius:12px;background:#151923ed;color:#fff;font:12px/1.45 system-ui;display:none;box-shadow:0 6px 24px #0006';
  document.body.appendChild(panel);
  const imported = [];
  const say = s => { panel.style.display = 'block'; panel.textContent = s; const m = document.getElementById('msg'); if (m) m.textContent = s; };
  button.addEventListener('click', () => picker.click());
  function ext(n) { return (String(n).match(/\.([^.]+)$/) || [,''])[1].toLowerCase(); }
  function stats(root) {
    const out = { meshes:0, skinned:0, bones:0, morphs:0, materials:new Set(), textures:new Set(), triangles:0 };
    root.traverse(o => {
      if (o.isMesh) { out.meshes++; if (o.isSkinnedMesh) out.skinned++; const g=o.geometry;
        if(g) out.triangles += g.index ? g.index.count/3 : (g.attributes.position ? g.attributes.position.count/3 : 0);
        if(o.morphTargetDictionary) out.morphs += Object.keys(o.morphTargetDictionary).length;
        [].concat(o.material||[]).forEach(m=>{if(!m)return;out.materials.add(m);['map','normalMap','roughnessMap','metalnessMap','emissiveMap','alphaMap'].forEach(k=>{if(m[k])out.textures.add(m[k]);});});
      }
      if(o.isBone) out.bones++;
    });
    return {...out,materials:out.materials.size,textures:out.textures.size,triangles:Math.round(out.triangles)};
  }
  function normalize(root) {
    root.traverse(o=>{ if(!o.isMesh)return; o.frustumCulled=true;
      [].concat(o.material||[]).forEach(m=>{ if(!m)return; m.side=THREE.DoubleSide; if(m.map){m.map.encoding=THREE.sRGBEncoding;m.map.needsUpdate=true;} m.needsUpdate=true; });
    });
  }
  function frame(root) {
    root.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(root);
    if (b.isEmpty()) throw new Error('Model không có hình học hiển thị.');
    const size=b.getSize(new THREE.Vector3()), center=b.getCenter(new THREE.Vector3());
    const span=Math.max(size.x,size.y,size.z,0.01);
    if (typeof tg !== 'undefined') tg.copy(center);
    if (typeof ds !== 'undefined') ds=Math.max(span*1.8,0.1);
    if (typeof th !== 'undefined') th=0;
    if (typeof ph !== 'undefined') ph=1.5;
    if (typeof camSnap !== 'undefined') camSnap=3;
    if (typeof dirty !== 'undefined') dirty=true;
  }
  async function load(files) {
    if (!files.length) return;
    const byName=new Map(files.map(f=>[f.name.toLowerCase(),f]));
    const file=files.find(f=>['fbx','glb','gltf','obj'].includes(ext(f.name)));
    if(!file){say('Chọn một file chính: .fbx, .glb, .gltf hoặc .obj.');return;}
    const urls=[]; const manager=new THREE.LoadingManager();
    manager.setURLModifier(url=>{
      const clean=decodeURIComponent(url.split(/[?#]/)[0]).replace(/\\/g,'/').split('/').pop().toLowerCase();
      const match=byName.get(clean); if(!match)return url;
      const u=URL.createObjectURL(match); urls.push(u); return u;
    });
    say('Đang nạp '+file.name+'…');
    try {
      let root;
      if(ext(file.name)==='fbx') {
        if(!THREE.FBXLoader) throw new Error('FBXLoader chưa tải. Hãy kết nối mạng rồi tải lại app.');
        const loader=new THREE.FBXLoader(manager); root=loader.parse(await file.arrayBuffer(),'');
      } else if(ext(file.name)==='obj') {
        if(!THREE.OBJLoader) throw new Error('OBJLoader chưa tải.');
        const objFiles=files.filter(f=>ext(f.name)==='mtl');
        const loader=new THREE.OBJLoader(manager);
        if(objFiles.length && THREE.MTLLoader){const mtl=new THREE.MTLLoader(manager).parse(await objFiles[0].text(),'');mtl.preload();loader.setMaterials(mtl);}
        root=loader.parse(await file.text());
      } else {
        if(!THREE.GLTFLoader) throw new Error('GLTFLoader chưa tải.');
        const loader=new THREE.GLTFLoader(manager);
        const data=await file.arrayBuffer();
        const gltf=await new Promise((resolve,reject)=>loader.parse(data,'',resolve,reject));
        root=gltf.scene || (gltf.scenes&&gltf.scenes[0]);
        if(!root) throw new Error('Không tìm thấy scene trong glTF.');
        root.userData.animations=gltf.animations||[];
      }
      normalize(root); frame(root); sc.add(root); imported.push(root);
      const s=stats(root); const anim=root.userData.animations||root.animations||[];
      if(anim.length && THREE.AnimationMixer){ const mixer=new THREE.AnimationMixer(root); anim.forEach(clip=>mixer.clipAction(clip).play()); imported[imported.length-1].userData.__mixer=mixer; const tick=()=>{ if(!root.parent)return; mixer.update(Math.min(.05,(performance.now()-(root.userData.__lastTick||performance.now()))/1000)); root.userData.__lastTick=performance.now(); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
      say('Đã nạp: '+file.name+'\nMesh: '+s.meshes+' · Skinned: '+s.skinned+' · Bone: '+s.bones+'\nMorph: '+s.morphs+' · Material: '+s.materials+' · Texture: '+s.textures+'\nTam giác: '+s.triangles.toLocaleString()+' · Animation: '+anim.length+'\nModel được giữ trong scene. Chọn file khác để nạp thêm.');
      window.dispatchEvent(new CustomEvent('tsukuyomi:model-imported',{detail:{name:file.name,root,stats:s}}));
    } catch(e) { say('Không nạp được '+file.name+': '+(e&&e.message||e)); }
    finally { urls.forEach(u=>setTimeout(()=>URL.revokeObjectURL(u),60000)); }
  }
  picker.addEventListener('change',()=>{const f=Array.from(picker.files||[]);load(f);picker.value='';});
  window.TsukuyomiMobileImporter={load,stats,clear(){imported.splice(0).forEach(o=>{if(o.parent)o.parent.remove(o);});panel.style.display='none';}};
})();
