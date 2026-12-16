/**
 * Unified Model System – Tsukuyomi-den / Vân Nguyệt Các
 * Lớp trung gian thống nhất cho PMX, FBX/Unity, 3DMigoto, (tương lai) Koikatsu.
 *
 * Mục tiêu:
 * - Một cấu trúc dữ liệu duy nhất cho renderer, R18, physics, morph, skin.
 * - Importer riêng cho từng nguồn → UnifiedModel.
 * - Cho phép merge mesh / clothes giữa các nguồn khác nhau (cùng skeleton).
 */
(function (global) {
  'use strict';

  /**
   * @typedef {Object} UBone
   * @property {string} name
   * @property {number} parent   - index, -1 = root
   * @property {number[]} restPos  [x,y,z]
   * @property {number[]} restRot  [x,y,z,w] quaternion (optional)
   * @property {number} layer
   * @property {number} flags
   * @property {number[]|null} grant  [targetBone, ratio] or null
   */

  /**
   * @typedef {Object} UMorph
   * @property {string} name
   * @property {number} type   0=group, 1=vertex, 2=bone, 3=uv, 4=mat, 8=flip...
   * @property {Float32Array|null} deltas   vertex deltas (type 1)
   * @property {Object|null} boneOffsets    { boneIndex: {pos, rot} } (type 2)
   * @property {number[]} group             [morphIndex, weight][] (type 0)
   * @property {boolean} isAdult            heuristic / override
   * @property {string} category            'face'|'body'|'cloth'|'other'
   */

  /**
   * @typedef {Object} UMaterial
   * @property {string} name
   * @property {number[]} diffuse  [r,g,b,a]
   * @property {number} flags
   * @property {number} texIndex
   * @property {number} sphereIndex
   * @property {number} sphereMode
   * @property {number} toonIndex
   * @property {number[]} edgeColor
   * @property {number} edgeSize
   * @property {number} faceCount
   * @property {boolean} isAdult
   * @property {string} clothingGroup   'outer'|'underwear'|'body'|'hair'|'face'|'accessory'|null
   */

  /**
   * @typedef {Object} UMesh
   * @property {string} name
   * @property {Float32Array} positions
   * @property {Float32Array} normals
   * @property {Float32Array} uvs
   * @property {Uint32Array|Uint16Array} indices
   * @property {Uint16Array} skinIndices   4 per vertex
   * @property {Float32Array} skinWeights  4 per vertex
   * @property {Object|null} sdef          {c, r0, r1, f} or null
   * @property {number} materialIndex
   * @property {UMorph[]} morphs           morphs that affect this mesh (vertex)
   * @property {string} source             'pmx'|'3dmigoto'|'fbx'|'koikatsu'
   */

  /**
   * @typedef {Object} UPhysics
   * @property {Object[]} rigidBodies
   * @property {Object[]} joints
   */

  /**
   * @typedef {Object} UnifiedModel
   * @property {string} id
   * @property {string} name
   * @property {'pmx'|'fbx'|'3dmigoto'|'koikatsu'|'unity'} source
   * @property {number} version
   * @property {UBone[]} bones
   * @property {UMesh[]} meshes
   * @property {UMaterial[]} materials
   * @property {string[]} textures
   * @property {UMorph[]} morphs
   * @property {UPhysics|null} physics
   * @property {Object} meta               { isAdultHint, clothingGroups, vertexCount, ... }
   * @property {Object|null} raw           keep original P / group for backward compat
   */

  const CLOTHING_KW = {
    outer: /áo|outer|shirt|jacket|coat|dress|váy|skirt|hoodie|sweater|uniform|kimono|yukata|robe/i,
    underwear: /bra|panties|panty|underwear|lingerie|đồ lót|áo ngực|quần lót|nude|naked|topless|bottomless/i,
    body: /body|skin|胴|肌|body|nude|naked|乳|胸|臀|股/i,
    hair: /hair|tóc|髪|前髪|後ろ髪/i,
    face: /face|頭|顔|eye|眉|口|nose|cheek/i,
    accessory: /ribbon|bow|hat|glasses|ear|tail|wing|horn|collar|necklace|ring|bracelet|shoes|boot|sock|glove|タイツ|ストッキング/i
  };

  const ADULT_KW = /nude|naked|nipple|pussy|vagina|penis|dick|anus|cum|semen|ahegao|bondage|dildo|vibrator|topless|lewd|sex|おっぱい|乳首|まんこ|ちんこ|アナル|精液|エロ|裸|脱|下着|パンツ|ブラ/i;

  function classifyClothing(name) {
    if (!name) return null;
    for (const [g, re] of Object.entries(CLOTHING_KW)) {
      if (re.test(name)) return g;
    }
    return null;
  }

  function isAdultName(name) {
    return ADULT_KW.test(name || '');
  }

  /**
   * Tạo UnifiedModel từ kết quả parsePMX hiện tại (P object).
   * Giữ raw để tương thích ngược với renderer cũ.
   */
  function fromPMX(P, name) {
    if (!P || !P.pos) throw new Error('fromPMX: invalid PMX data');

    const bones = (P.bn || []).map((b, i) => ({
      name: b.name || ('bone_' + i),
      parent: b.par != null ? b.par : -1,
      restPos: [b.x || 0, b.y || 0, b.z || 0],
      restRot: null,
      layer: b.lay || 0,
      flags: b.fl || 0,
      grant: b.gr || null
    }));

    const materials = (P.mt || []).map((m, i) => {
      const isAd = isAdultName(m.name);
      const cg = classifyClothing(m.name);
      return {
        name: m.name || ('mat_' + i),
        diffuse: m.d || [1, 1, 1, 1],
        flags: m.fl || 0,
        texIndex: m.t != null ? m.t : -1,
        sphereIndex: m.sp != null ? m.sp : -1,
        sphereMode: m.sm || 0,
        toonIndex: m.tn != null ? m.tn : -1,
        edgeColor: m.ec || [0, 0, 0, 1],
        edgeSize: m.es || 0,
        faceCount: m.n || 0,
        isAdult: isAd,
        clothingGroup: cg
      };
    });

    const morphs = (P.mo || []).map((m, i) => {
      const isAd = isAdultName(m.name);
      let category = 'other';
      if (/face|eye|口|眉|目|表情|blink|smile|ahegao/i.test(m.name)) category = 'face';
      else if (/breast|胸|乳|nipple|body|胴|腰|hip|ass|臀/i.test(m.name)) category = 'body';
      else if (classifyClothing(m.name) || /cloth|着|服|skirt|áo|váy|bra|panty/i.test(m.name)) category = 'cloth';
      return {
        name: m.name || ('morph_' + i),
        type: m.t != null ? m.t : 1,
        deltas: m.d || null,
        boneOffsets: m.bo || null,
        group: m.g || null,
        isAdult: isAd,
        category
      };
    });

    // PMX hiện tại dùng 1 geometry lớn + groups theo material.
    // Unified giữ 1 mesh "main" + thông tin groups để tương thích.
    const mesh = {
      name: name || 'pmx_main',
      positions: P.pos,
      normals: P.nor,
      uvs: P.uv,
      indices: P.idx,
      skinIndices: P.si,
      skinWeights: P.sw,
      sdef: P.sd || null,
      materialIndex: 0,
      morphs: morphs.filter(m => m.type === 1),
      source: 'pmx',
      groups: materials.map((m, i) => ({
        materialIndex: i,
        start: 0, // sẽ tính lại nếu cần
        count: m.faceCount * 3
      }))
    };

    // Tính start offset cho groups
    let off = 0;
    for (const g of mesh.groups) {
      g.start = off;
      off += g.count;
    }

    const adultHint = materials.some(m => m.isAdult) || morphs.some(m => m.isAdult);

    const um = {
      id: 'pmx_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7),
      name: name || 'PMX Model',
      source: 'pmx',
      version: P.ver || 2.0,
      bones,
      meshes: [mesh],
      materials,
      textures: P.tex || [],
      morphs,
      physics: (P.rb && P.rb.length) ? { rigidBodies: P.rb, joints: P.jt || [] } : null,
      meta: {
        isAdultHint: adultHint,
        vertexCount: P.pos.length / 3,
        faceCount: P.idx.length / 3,
        boneCount: bones.length,
        morphCount: morphs.length,
        materialCount: materials.length,
        hasSDEF: !!P.sd,
        clothingGroups: [...new Set(materials.map(m => m.clothingGroup).filter(Boolean))]
      },
      raw: P
    };

    return um;
  }

  /**
   * Tạo UnifiedModel từ group Three.js của 3DMigoto (sau khi build).
   * srcGroup: THREE.Group chứa các mesh đã dựng từ BUF/IB.
   */
  function from3DMigoto(srcGroup, opts) {
    opts = opts || {};
    const meshes = [];
    const materials = [];
    const textures = [];
    let texMap = new Map();

    srcGroup.traverse(obj => {
      if (!obj.isMesh && !obj.isSkinnedMesh) return;
      const geo = obj.geometry;
      if (!geo || !geo.attributes.position) return;

      const pos = geo.attributes.position.array;
      const nor = geo.attributes.normal ? geo.attributes.normal.array : null;
      const uv = geo.attributes.uv ? geo.attributes.uv.array : null;
      const idx = geo.index ? geo.index.array : null;
      const si = geo.attributes.skinIndex ? geo.attributes.skinIndex.array : null;
      const sw = geo.attributes.skinWeight ? geo.attributes.skinWeight.array : null;

      let matIdx = materials.length;
      const mat = obj.material;
      let matName = (mat && mat.name) || obj.name || ('mat_' + matIdx);
      let isAd = isAdultName(matName) || isAdultName(obj.name);
      let cg = classifyClothing(matName) || classifyClothing(obj.name);

      // texture
      let texIdx = -1;
      if (mat && mat.map && mat.map.image) {
        const key = mat.map.uuid || mat.map.image.src;
        if (texMap.has(key)) texIdx = texMap.get(key);
        else {
          texIdx = textures.length;
          textures.push(mat.map);
          texMap.set(key, texIdx);
        }
      }

      materials.push({
        name: matName,
        diffuse: mat && mat.color ? [mat.color.r, mat.color.g, mat.color.b, mat.opacity != null ? mat.opacity : 1] : [1, 1, 1, 1],
        flags: 0,
        texIndex: texIdx,
        sphereIndex: -1,
        sphereMode: 0,
        toonIndex: -1,
        edgeColor: [0, 0, 0, 1],
        edgeSize: 0,
        faceCount: idx ? idx.length / 3 : pos.length / 9,
        isAdult: isAd,
        clothingGroup: cg
      });

      meshes.push({
        name: obj.name || ('mesh_' + meshes.length),
        positions: pos instanceof Float32Array ? pos : new Float32Array(pos),
        normals: nor ? (nor instanceof Float32Array ? nor : new Float32Array(nor)) : null,
        uvs: uv ? (uv instanceof Float32Array ? uv : new Float32Array(uv)) : null,
        indices: idx ? (idx instanceof Uint32Array || idx instanceof Uint16Array ? idx : new Uint32Array(idx)) : null,
        skinIndices: si ? (si instanceof Uint16Array ? si : new Uint16Array(si)) : null,
        skinWeights: sw ? (sw instanceof Float32Array ? sw : new Float32Array(sw)) : null,
        sdef: null,
        materialIndex: matIdx,
        morphs: [],
        source: '3dmigoto',
        userData: obj.userData || {}
      });
    });

    const adultHint = materials.some(m => m.isAdult) || (opts.isAdultHint === true);

    return {
      id: '3dm_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7),
      name: opts.name || srcGroup.name || '3DMigoto Model',
      source: '3dmigoto',
      version: 1,
      bones: opts.bones || [],
      meshes,
      materials,
      textures,
      morphs: [],
      physics: null,
      meta: {
        isAdultHint: adultHint,
        vertexCount: meshes.reduce((s, m) => s + m.positions.length / 3, 0),
        faceCount: meshes.reduce((s, m) => s + (m.indices ? m.indices.length / 3 : 0), 0),
        boneCount: (opts.bones || []).length,
        morphCount: 0,
        materialCount: materials.length,
        hasSDEF: false,
        clothingGroups: [...new Set(materials.map(m => m.clothingGroup).filter(Boolean))],
        character: opts.character || null,
        game: opts.game || null
      },
      raw: srcGroup
    };
  }

  /**
   * Stub Koikatsu importer – nhận FBX đã export từ KKBP / community tools.
   * Card PNG chỉ lấy metadata + preview.
   */
  function fromKoikatsu(data, opts) {
    opts = opts || {};
    if (data && data.isObject3D) {
      const um = from3DMigoto(data, Object.assign({}, opts, { name: opts.name || 'Koikatsu Character' }));
      um.source = 'koikatsu';
      um.id = 'kk_' + um.id.slice(4);
      um.meta.sourceNote = 'FBX/export from Koikatsu tools (KKBP, SB3U, ...)';
      // Remap bones → MMD names nếu có KKBones
      if (typeof global !== 'undefined' && global.KKBones) {
        const bones = [];
        data.traverse(o => { if (o.isBone) bones.push(o); });
        const r = global.KKBones.remapSkeleton(bones, um.bones);
        um.meta.bonesRemapped = r.renamed;
      } else if (typeof window !== 'undefined' && window.KKBones) {
        const bones = [];
        data.traverse(o => { if (o.isBone) bones.push(o); });
        const r = window.KKBones.remapSkeleton(bones, um.bones);
        um.meta.bonesRemapped = r.renamed;
      }
      if (opts.card) um.meta.card = opts.card;
      return um;
    }
    if (data && data.card && (data.fbx || data.group)) {
      const g = data.group || data.fbx;
      return fromKoikatsu(g, Object.assign({}, opts, { card: data.card, name: (data.card && data.card.name) || opts.name }));
    }
    throw new Error('fromKoikatsu: cần FBX/Group đã export. Card PNG chỉ có metadata — kèm file mesh.');
  }

  /**
   * Map skin indices từ source bone names → target bone indices (merge clothes đa nguồn).
   */
  function remapSkinToTarget(umSource, targetBoneNames) {
    const KK = (typeof window !== 'undefined' && window.KKBones) || (typeof global !== 'undefined' && global.KKBones);
    const nameMap = KK ? KK.buildNameMap(targetBoneNames.map(n => ({ name: n }))) : new Map(targetBoneNames.map((n, i) => [String(n).toLowerCase(), i]));
    const resolve = (name) => {
      if (KK) return KK.resolveIndex(nameMap, name);
      const k = String(name).toLowerCase();
      return nameMap.has(k) ? nameMap.get(k) : -1;
    };
    const boneNames = (umSource.bones || []).map(b => b.name);
    const indexRemap = boneNames.map(n => resolve(n));
    let mapped = 0, missing = 0;
    indexRemap.forEach(i => { if (i >= 0) mapped++; else missing++; });
    return { indexRemap, mapped, missing, boneNames };
  }

  /**
   * Tối ưu R18: quét lại morph + material, gắn category + isAdult rõ ràng hơn.
   * Trả về thống kê để UI hiển thị.
   */
  function optimizeR18(um) {
    if (!um) return null;
    let adultMorphs = 0, adultMats = 0, clothMorphs = 0, bodyMorphs = 0, faceMorphs = 0;

    for (const m of um.morphs || []) {
      const prev = m.isAdult;
      m.isAdult = m.isAdult || isAdultName(m.name);
      if (m.isAdult) adultMorphs++;
      if (m.category === 'cloth') clothMorphs++;
      else if (m.category === 'body') bodyMorphs++;
      else if (m.category === 'face') faceMorphs++;
      // mở rộng heuristic mềm
      if (!m.isAdult && /remove|off|hide|cởi|脱|裸|下着|bra|panty|nipple|breast/i.test(m.name) && um.meta.isAdultHint) {
        m.isAdult = true;
        adultMorphs++;
      }
    }

    for (const mat of um.materials || []) {
      mat.isAdult = mat.isAdult || isAdultName(mat.name);
      if (mat.isAdult) adultMats++;
      if (!mat.clothingGroup) mat.clothingGroup = classifyClothing(mat.name);
    }

    um.meta.isAdultHint = um.meta.isAdultHint || adultMorphs > 0 || adultMats > 0;
    um.meta.r18 = {
      adultMorphs,
      adultMats,
      clothMorphs,
      bodyMorphs,
      faceMorphs,
      clothingGroups: um.meta.clothingGroups || []
    };
    return um.meta.r18;
  }

  /**
   * Helper: lấy danh sách morph R18 theo category để UI preset Nude / Đồ lót / Mặc đủ.
   */
  function getR18Presets(um) {
    if (!um) return {};
    const byCat = { face: [], body: [], cloth: [], other: [] };
    (um.morphs || []).forEach((m, i) => {
      const cat = m.category || 'other';
      if (!byCat[cat]) byCat[cat] = [];
      byCat[cat].push({ index: i, name: m.name, isAdult: !!m.isAdult });
    });
    return {
      nude: {
        // bật body adult + ẩn cloth
        show: byCat.body.filter(x => x.isAdult).map(x => x.index),
        hideMats: (um.materials || []).map((m, i) => m.clothingGroup === 'outer' || m.clothingGroup === 'underwear' ? i : -1).filter(i => i >= 0)
      },
      underwear: {
        show: byCat.cloth.filter(x => /bra|panty|underwear|đồ lót|áo ngực|quần lót/i.test(x.name)).map(x => x.index),
        hideMats: (um.materials || []).map((m, i) => m.clothingGroup === 'outer' ? i : -1).filter(i => i >= 0)
      },
      full: {
        show: [],
        hideMats: []
      },
      categories: byCat
    };
  }

  // Public API
  const UnifiedModel = {
    fromPMX,
    from3DMigoto,
    fromKoikatsu,
    optimizeR18,
    getR18Presets,
    remapSkinToTarget,
    classifyClothing,
    isAdultName,
    VERSION: '0.2.0'
  };

  // Export
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = UnifiedModel;
  } else {
    global.UnifiedModel = UnifiedModel;
  }
})(typeof window !== 'undefined' ? window : globalThis);
