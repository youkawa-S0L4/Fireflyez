/**
 * KKBP import bridge for Tsukuyomi-den.
 * Accepts FBX exported by Koikatsu Blender Plugin / Blender and prepares
 * meshes, materials, morphs and skeleton for the existing viewer.
 * Does not extract proprietary game assets or convert a PNG card into a real mesh.
 */
(function (global) {
  'use strict';

  const KK_BONE_RE = /^(cf_[njd]_|cf_J_|p_cf_|o_)|koikatsu|charamaker|illusion|kkbp/i;
  const TEXTURE_KIND = {
    map: /(^|[_ .-])(maintex|albedo|diffuse|basecolor|base_color|color|tex)([_ .-]|$)/i,
    normalMap: /(^|[_ .-])(normal|normalmap|nrm|bump)([_ .-]|$)/i,
    roughnessMap: /roughness|rough|smoothness/i,
    metalnessMap: /metallic|metalness/i,
    alphaMap: /opacity|alpha|transparency/i,
    emissiveMap: /emission|emissive/i
  };

  function clean(s) {
    return String(s || '').toLowerCase().replace(/\\/g, '/').split('/').pop()
      .replace(/\.(png|jpe?g|tga|bmp|webp|dds)$/i, '')
      .replace(/\s*\(instance\)|\s*\.\d+$/g, '')
      .replace(/[^a-z0-9]+/g, '');
  }

  function classify(group) {
    const info = { meshes: 0, skinnedMeshes: 0, bones: 0, morphs: 0, materials: 0, textures: 0, kkSignals: 0, boneNames: [] };
    if (!group || typeof group.traverse !== 'function') return info;
    const seenBones = new Set(), seenMats = new Set();
    group.traverse(o => {
      if (o.isMesh) {
        info.meshes++;
        if (o.isSkinnedMesh) info.skinnedMeshes++;
        if (o.morphTargetDictionary) info.morphs += Object.keys(o.morphTargetDictionary).length;
        [].concat(o.material || []).forEach(m => {
          if (!m || seenMats.has(m)) return;
          seenMats.add(m); info.materials++;
          ['map','normalMap','roughnessMap','metalnessMap','alphaMap','emissiveMap'].forEach(k => { if (m[k]) info.textures++; });
          if (KK_BONE_RE.test(m.name || '')) info.kkSignals++;
        });
        if (KK_BONE_RE.test(o.name || '')) info.kkSignals++;
      }
      if (o.isBone && !seenBones.has(o)) {
        seenBones.add(o); info.bones++;
        if (info.boneNames.length < 500) info.boneNames.push(o.name || '');
        if (KK_BONE_RE.test(o.name || '')) info.kkSignals++;
      }
    });
    info.isKoikatsu = info.kkSignals > 0;
    return info;
  }

  function prepare(group, KKBones) {
    const info = classify(group);
    if (!group || !info.meshes) throw new Error('KKBP: FBX không có mesh.');
    const bones = [];
    group.traverse(o => { if (o.isBone && !bones.includes(o)) bones.push(o); });
    const remap = KKBones && bones.length ? KKBones.remapSkeleton(bones) : { renamed: 0, total: bones.length };
    let materialCount = 0;
    group.traverse(o => {
      if (!o.isMesh) return;
      o.frustumCulled = false;
      if (o.geometry && o.geometry.computeVertexNormals && !o.geometry.attributes.normal) o.geometry.computeVertexNormals();
      [].concat(o.material || []).forEach(m => {
        if (!m) return;
        materialCount++;
        m.side = 2; // THREE.DoubleSide, avoids inverted Blender exports disappearing
        if (m.map) { m.map.encoding = 3001; m.map.needsUpdate = true; } // sRGBEncoding
        if (m.normalMap && m.normalScale && typeof m.normalScale.set === 'function') m.normalScale.set(1, 1);
        if (m.alphaMap || /hair|eyelash|lash|transparent|alpha/i.test(m.name || '')) {
          m.transparent = true;
          m.depthWrite = false;
          if (m.alphaTest == null || m.alphaTest < 0.01) m.alphaTest = 0.12;
        }
        m.needsUpdate = true;
      });
    });
    group.userData = group.userData || {};
    group.userData.kkbp = { version: '1.0.0', detected: info.isKoikatsu, meshes: info.meshes,
      skinnedMeshes: info.skinnedMeshes, bones: info.bones, morphs: info.morphs,
      materials: materialCount, remappedBones: remap.renamed };
    return { info, remap, bones };
  }

  function textureIndex(files) {
    return (files || []).filter(f => /\.(png|jpe?g|tga|bmp|webp|dds)$/i.test(f.name || f.path || String(f)))
      .map(f => ({ file: f, name: String(f.name || f.path || f), key: clean(f.name || f.path || f) }));
  }

  function matchTexture(materialName, files, kind) {
    const target = clean(materialName);
    if (!target) return null;
    const re = TEXTURE_KIND[kind || 'map'] || TEXTURE_KIND.map;
    const ranked = (files || []).map(x => {
      const name = x.name || x.path || String(x);
      const base = x.key || clean(name);
      const semantic = re.test(name) ? 30 : 0;
      const exact = base === target ? 100 : 0;
      const related = base.includes(target) || target.includes(base) ? Math.min(base.length, target.length) : 0;
      return { file: x.file || x, score: exact + semantic + related };
    }).filter(x => x.score > 0).sort((a,b) => b.score - a.score);
    return ranked.length ? ranked[0].file : null;
  }

  const API = { classify, prepare, textureIndex, matchTexture, clean, VERSION: '1.0.0' };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else global.KKBP = API;
})(typeof window !== 'undefined' ? window : globalThis);
