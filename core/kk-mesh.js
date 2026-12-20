/**
 * Dựng mesh xấp xỉ từ card Koikatsu (không cần asset game).
 * - Skeleton tên MMD chuẩn → VMD dùng được một phần
 * - Tỷ lệ body từ shapeValueBody (height, bust, …)
 * - Texture mặt từ ảnh card / face thumbnail
 * Đây là proxy character, không phải mesh gốc Illusion.
 */
(function (global) {
  'use strict';

  const BONE_ORDER = [
    '全ての親', 'センター', '下半身', '上半身', '上半身2', '首', '頭',
    '左肩', '左腕', '左ひじ', '左手首',
    '右肩', '右腕', '右ひじ', '右手首',
    '左足', '左ひざ', '左足首',
    '右足', '右ひざ', '右足首',
    '左胸', '右胸'
  ];

  /** Heuristic: lấy mảng float 0..1 dài ~44 (body) hoặc ~52 (face) từ binary card. */
  /** Card Koikatsu lưu mảng float theo msgpack: 0xdc + độ dài(2 byte) + N × (0xca + float32 big-endian). */
  function msgpackFloatArrays(u8, start, stop) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), out = [];
    for (let i = start; i + 3 < stop; i++) {
      if (u8[i] !== 0xdc) continue;
      const n = (u8[i + 1] << 8) | u8[i + 2];
      if (n < 30 || n > 80 || i + 3 + n * 5 > u8.length) continue;
      const arr = new Array(n); let ok = true, sum = 0;
      for (let k = 0; k < n; k++) {
        const q = i + 3 + k * 5;
        if (u8[q] !== 0xca) { ok = false; break; }
        const v = dv.getFloat32(q + 1, false);
        if (!Number.isFinite(v) || v < -1.5 || v > 2) { ok = false; break; }
        arr[k] = Math.max(0, Math.min(1, v)); sum += v;
      }
      if (ok) { out.push({ i, n, arr }); i += 3 + n * 5 - 1; }
    }
    return out;
  }

  function extractShapeArrays(u8, start) {
    const mp = msgpackFloatArrays(u8, start, Math.min(u8.length, start + 1500000));
    const face = mp.find(x => x.n === 52), body = mp.find(x => x.n === 44);
    if (face || body) return { body: body ? body.arr : null, face: face ? face.arr : null };
    const bodyCands = [], faceCands = [];
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    // Dữ liệu nhân vật nằm ở đầu phần đuôi card; phần sau có thể là hàng chục MB plugin → chỉ quét 1,5 MB đầu
    const stop = Math.min(u8.length, start + 1500000);
    for (let i = start; i + 4 * 40 < stop; i++) {
      // loại nhanh: giá trị đầu tiên phải nằm trong 0..1
      const f0 = dv.getFloat32(i, true);
      if (!(f0 >= -0.05 && f0 <= 1.05)) continue;
      for (const len of [44, 52, 40, 33]) {
        if (i + len * 4 > u8.length) continue;
        let ok = 0, sum = 0;
        const arr = new Float32Array(len);
        for (let k = 0; k < len; k++) {
          const v = dv.getFloat32(i + k * 4, true);
          if (v >= -0.05 && v <= 1.05 && Number.isFinite(v)) { ok++; sum += v; arr[k] = Math.max(0, Math.min(1, v)); }
          else { ok = -1; break; }
        }
        if (ok === len && sum > 2 && sum < len * 0.95) {
          if (len >= 44) bodyCands.push({ i, arr, score: Math.abs(sum - len * 0.45) });
          else faceCands.push({ i, arr, score: Math.abs(sum - len * 0.45) });
          i += len * 4 - 1;
          break;
        }
      }
    }
    bodyCands.sort((a, b) => a.score - b.score);
    faceCands.sort((a, b) => a.score - b.score);
    return {
      body: bodyCands[0] ? Array.from(bodyCands[0].arr) : null,
      face: faceCands[0] ? Array.from(faceCands[0].arr) : null
    };
  }

  function extractSkinColor(u8, start) {
    // tìm cụm 3–4 float gần khoảng skin tone
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    for (let i = start; i + 16 < Math.min(u8.length, start + 500000); i += 4) {
      const r = dv.getFloat32(i, true), g = dv.getFloat32(i + 4, true), b = dv.getFloat32(i + 8, true);
      if (r > 0.55 && r <= 1 && g > 0.35 && g <= 1 && b > 0.3 && b <= 1 && r >= g && g >= b * 0.9) {
        return { r, g, b };
      }
    }
    return { r: 0.96, g: 0.82, b: 0.74 };
  }

  function bone(name, parent, x, y, z) {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(x, y, z);
    if (parent) parent.add(b);
    return b;
  }

  /**
   * Tạo humanoid skinned thô + morph bust/height.
   * @param {object} opts { bodyShapes, faceShapes, skin, faceTexture, name }
   */
  function buildApproxCharacter(opts) {
    opts = opts || {};
    const body = opts.bodyShapes || [];
    const height = body[0] != null ? 0.85 + body[0] * 0.35 : 1.0; // scale Y
    const bust = body[2] != null ? 0.15 + body[2] * 0.55 : 0.35;
    const hip = body[4] != null ? 0.2 + body[4] * 0.35 : 0.28;
    const headSz = body[1] != null ? 0.85 + body[1] * 0.3 : 1.0;
    const skinC = opts.skin || { r: 0.96, g: 0.82, b: 0.74 };

    const root = new THREE.Group();
    root.name = opts.name || 'KK Approx';

    // --- skeleton ---
    const bAll = bone('全ての親', null, 0, 0, 0);
    const bCenter = bone('センター', bAll, 0, 0.95 * height, 0);
    const bLower = bone('下半身', bCenter, 0, -0.05, 0);
    const bUpper = bone('上半身', bCenter, 0, 0.08, 0);
    const bUpper2 = bone('上半身2', bUpper, 0, 0.22 * height, 0);
    const bNeck = bone('首', bUpper2, 0, 0.18 * height, 0);
    const bHead = bone('頭', bNeck, 0, 0.12 * height, 0);
    const bShL = bone('左肩', bUpper2, 0.12, 0.14 * height, 0);
    const bArmL = bone('左腕', bShL, 0.14, 0, 0);
    const bElbL = bone('左ひじ', bArmL, 0.22, -0.02, 0);
    const bHandL = bone('左手首', bElbL, 0.2, 0, 0);
    const bShR = bone('右肩', bUpper2, -0.12, 0.14 * height, 0);
    const bArmR = bone('右腕', bShR, -0.14, 0, 0);
    const bElbR = bone('右ひじ', bArmR, -0.22, -0.02, 0);
    const bHandR = bone('右手首', bElbR, -0.2, 0, 0);
    const bThL = bone('左足', bLower, 0.09, -0.08, 0);
    const bKnL = bone('左ひざ', bThL, 0, -0.38 * height, 0);
    const bFtL = bone('左足首', bKnL, 0, -0.36 * height, 0);
    const bThR = bone('右足', bLower, -0.09, -0.08, 0);
    const bKnR = bone('右ひざ', bThR, 0, -0.38 * height, 0);
    const bFtR = bone('右足首', bKnR, 0, -0.36 * height, 0);
    const bBustL = bone('左胸', bUpper2, 0.08, 0.05, 0.06);
    const bBustR = bone('右胸', bUpper2, -0.08, 0.05, 0.06);

    const bones = [bAll, bCenter, bLower, bUpper, bUpper2, bNeck, bHead,
      bShL, bArmL, bElbL, bHandL, bShR, bArmR, bElbR, bHandR,
      bThL, bKnL, bFtL, bThR, bKnR, bFtR, bBustL, bBustR];

    const skeleton = new THREE.Skeleton(bones);

    // helper: box part skinned to one bone
    function part(w, h, d, boneIndex, ox, oy, oz, color, name) {
      const geo = new THREE.BoxGeometry(w, h, d, 1, 1, 1);
      geo.translate(ox, oy, oz);
      const n = geo.attributes.position.count;
      const si = new Float32Array(n * 4), sw = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { si[i * 4] = boneIndex; sw[i * 4] = 1; }
      geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
      geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(color.r, color.g, color.b),
        roughness: 0.65,
        metalness: 0.05,
        skinning: true
      });
      const mesh = new THREE.SkinnedMesh(geo, mat);
      mesh.name = name || 'part';
      mesh.bind(skeleton);
      mesh.frustumCulled = false;
      return mesh;
    }

    function spherePart(r, boneIndex, ox, oy, oz, color, name, sx, sy, sz) {
      const geo = new THREE.SphereGeometry(r, 12, 10);
      geo.scale(sx || 1, sy || 1, sz || 1);
      geo.translate(ox, oy, oz);
      const n = geo.attributes.position.count;
      const si = new Float32Array(n * 4), sw = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { si[i * 4] = boneIndex; sw[i * 4] = 1; }
      geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
      geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(color.r, color.g, color.b),
        roughness: 0.6,
        skinning: true
      });
      const mesh = new THREE.SkinnedMesh(geo, mat);
      mesh.name = name || 'sphere';
      mesh.bind(skeleton);
      mesh.frustumCulled = false;
      return mesh;
    }

    const idx = name => bones.findIndex(b => b.name === name);

    // torso
    root.add(part(0.28 + hip * 0.15, 0.35 * height, 0.16, idx('上半身'), 0, 0.12 * height, 0, skinC, 'torso'));
    root.add(part(0.26 + hip * 0.2, 0.22 * height, 0.15, idx('下半身'), 0, -0.12 * height, 0, skinC, 'hip'));
    // head
    const head = spherePart(0.12 * headSz, idx('頭'), 0, 0.08, 0, skinC, 'head', 0.95, 1.05, 0.95);
    root.add(head);
    // face plane with card texture
    if (opts.faceTexture) {
      const fg = new THREE.PlaneGeometry(0.18 * headSz, 0.22 * headSz);
      const n = fg.attributes.position.count;
      const si = new Float32Array(n * 4), sw = new Float32Array(n * 4);
      const bi = idx('頭');
      for (let i = 0; i < n; i++) { si[i * 4] = bi; sw[i * 4] = 1; }
      fg.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
      fg.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
      fg.translate(0, 0.06, 0.11 * headSz);
      const fm = new THREE.MeshStandardMaterial({
        map: opts.faceTexture,
        transparent: true,
        depthWrite: true,
        roughness: 0.8,
        skinning: true
      });
      const face = new THREE.SkinnedMesh(fg, fm);
      face.name = 'face_card';
      face.bind(skeleton);
      face.frustumCulled = false;
      root.add(face);
    }
    // arms
    root.add(part(0.07, 0.28, 0.07, idx('左腕'), 0.12, -0.05, 0, skinC, 'armL'));
    root.add(part(0.06, 0.26, 0.06, idx('左ひじ'), 0.12, -0.05, 0, skinC, 'foreL'));
    root.add(part(0.07, 0.28, 0.07, idx('右腕'), -0.12, -0.05, 0, skinC, 'armR'));
    root.add(part(0.06, 0.26, 0.06, idx('右ひじ'), -0.12, -0.05, 0, skinC, 'foreR'));
    // legs
    root.add(part(0.1, 0.4 * height, 0.1, idx('左足'), 0.05, -0.2 * height, 0, skinC, 'thighL'));
    root.add(part(0.09, 0.38 * height, 0.09, idx('左ひざ'), 0.02, -0.18 * height, 0, skinC, 'calfL'));
    root.add(part(0.1, 0.4 * height, 0.1, idx('右足'), -0.05, -0.2 * height, 0, skinC, 'thighR'));
    root.add(part(0.09, 0.38 * height, 0.09, idx('右ひざ'), -0.02, -0.18 * height, 0, skinC, 'calfR'));
    // bust
    root.add(spherePart(0.08 + bust * 0.12, idx('左胸'), 0.02, 0, 0.04, skinC, 'bustL', 1, 0.9, 0.85));
    root.add(spherePart(0.08 + bust * 0.12, idx('右胸'), -0.02, 0, 0.04, skinC, 'bustR', 1, 0.9, 0.85));
    // simple hair cap
    const hairC = opts.hairColor || { r: 0.15, g: 0.12, b: 0.2 };
    root.add(spherePart(0.13 * headSz, idx('頭'), 0, 0.1, -0.02, hairC, 'hair', 1.1, 1.2, 1.15));
    // simple top clothes tint
    const clothC = opts.clothColor || { r: 0.35, g: 0.4, b: 0.75 };
    root.add(part(0.3, 0.2 * height, 0.17, idx('上半身'), 0, 0.1 * height, 0.01, clothC, 'top'));

    // invisible helper skeleton root
    const arm = new THREE.Group();
    arm.add(bAll);
    root.add(arm);
    root.userData.skeleton = skeleton;
    root.userData.bones = bones;
    root.userData.approx = true;
    root.userData.bodyShapes = body;
    root.userData.kkProxy = true;

    // scale overall
    root.scale.setScalar(1.0);
    return root;
  }

  /**
   * Từ card parse + buffer → character group THREE.
   */
  async function fromCard(card, rawBuf) {
    if (!card || !card.isCard) throw new Error('Không phải card hợp lệ');
    const u8 = rawBuf instanceof Uint8Array ? rawBuf : new Uint8Array(rawBuf);
    const start = card.tailOffset || 0;
    const shapes = extractShapeArrays(u8, start);
    const skin = extractSkinColor(u8, start);
    let faceTexture = null;
    const bytes = card.faceBytes && card.faceBytes.length > 200 ? card.faceBytes : card.pngBytes;
    if (bytes && typeof createImageBitmap === 'function') {
      try {
        const bm = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
        const c = document.createElement('canvas');
        c.width = bm.width; c.height = bm.height;
        c.getContext('2d').drawImage(bm, 0, 0);
        if (bm.close) bm.close();
        faceTexture = new THREE.CanvasTexture(c);
        faceTexture.encoding = THREE.sRGBEncoding;
        faceTexture.needsUpdate = true;
      } catch (e) { /* ignore */ }
    }
    const group = buildApproxCharacter({
      name: card.name || 'KK Card Proxy',
      bodyShapes: shapes.body || [],
      faceShapes: shapes.face || [],
      skin,
      faceTexture,
      hairColor: { r: 0.2, g: 0.15, b: 0.28 },
      clothColor: { r: 0.4, g: 0.45, b: 0.8 }
    });
    group.userData.card = {
      name: card.name,
      product: card.product,
      version: card.version,
      bodyShapes: shapes.body,
      faceShapes: shapes.face
    };
    return group;
  }

  const API = {
    buildApproxCharacter,
    fromCard,
    extractShapeArrays,
    VERSION: '0.1.0'
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else global.KKMesh = API;
})(typeof window !== 'undefined' ? window : globalThis);
