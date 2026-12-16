/**
 * Koikatsu / Illusion bone name → standard MMD Japanese bone names.
 * Dùng khi nạp FBX export (KKBP, SB3U, PMX exporter) để VMD MMD chạy được.
 */
(function (global) {
  'use strict';

  // cf_j_* / cf_J_* → 日本語 MMD
  const KK_TO_MMD = {
    // Root / torso
    'cf_n_height': '全ての親',
    'cf_j_hips': '下半身',
    'cf_j_waist01': '腰',
    'cf_j_waist02': '下半身',
    'cf_j_spine01': '上半身',
    'cf_j_spine02': '上半身2',
    'cf_j_spine03': '上半身2',
    'cf_j_neck': '首',
    'cf_j_head': '頭',
    'cf_j_hips': '下半身',
    // Shoulders / arms L
    'cf_j_shoulder_L': '左肩',
    'cf_j_arm00_L': '左腕',
    'cf_j_forearm01_L': '左ひじ',
    'cf_j_hand_L': '左手首',
    // Shoulders / arms R
    'cf_j_shoulder_R': '右肩',
    'cf_j_arm00_R': '右腕',
    'cf_j_forearm01_R': '右ひじ',
    'cf_j_hand_R': '右手首',
    // Legs L
    'cf_j_thigh00_L': '左足',
    'cf_j_leg01_L': '左ひざ',
    'cf_j_foot_L': '左足首',
    'cf_j_toes_L': '左つま先',
    // Legs R
    'cf_j_thigh00_R': '右足',
    'cf_j_leg01_R': '右ひざ',
    'cf_j_foot_R': '右足首',
    'cf_j_toes_R': '右つま先',
    // Fingers L
    'cf_j_thumb01_L': '左親指０',
    'cf_j_thumb02_L': '左親指１',
    'cf_j_thumb03_L': '左親指２',
    'cf_j_index01_L': '左人指１',
    'cf_j_index02_L': '左人指２',
    'cf_j_index03_L': '左人指３',
    'cf_j_middle01_L': '左中指１',
    'cf_j_middle02_L': '左中指２',
    'cf_j_middle03_L': '左中指３',
    'cf_j_ring01_L': '左薬指１',
    'cf_j_ring02_L': '左薬指２',
    'cf_j_ring03_L': '左薬指３',
    'cf_j_little01_L': '左小指１',
    'cf_j_little02_L': '左小指２',
    'cf_j_little03_L': '左小指３',
    // Fingers R
    'cf_j_thumb01_R': '右親指０',
    'cf_j_thumb02_R': '右親指１',
    'cf_j_thumb03_R': '右親指２',
    'cf_j_index01_R': '右人指１',
    'cf_j_index02_R': '右人指２',
    'cf_j_index03_R': '右人指３',
    'cf_j_middle01_R': '右中指１',
    'cf_j_middle02_R': '右中指２',
    'cf_j_middle03_R': '右中指３',
    'cf_j_ring01_R': '右薬指１',
    'cf_j_ring02_R': '右薬指２',
    'cf_j_ring03_R': '右薬指３',
    'cf_j_little01_R': '右小指１',
    'cf_j_little02_R': '右小指２',
    'cf_j_little03_R': '右小指３',
    // Eyes / face helpers
    'Eyesx': '両目',
    'cf_J_hitomi_tx_L': '左目',
    'cf_J_hitomi_tx_R': '右目',
    'cf_J_FaceBase': '頭',
    'cf_J_FaceRoot': '頭',
    // Bust (optional – keep name but mark)
    'cf_j_bust01_L': '左胸',
    'cf_j_bust01_R': '右胸',
    'cf_d_bust00': '胸'
  };

  // Case-insensitive + underscore/dot variants
  function norm(n) {
    return String(n || '').replace(/\s+/g, '').toLowerCase();
  }

  const LOOKUP = {};
  Object.keys(KK_TO_MMD).forEach(k => {
    LOOKUP[norm(k)] = KK_TO_MMD[k];
    // also without cf_ prefix variants
    LOOKUP[norm(k.replace(/^cf_[jn]_/i, ''))] = KK_TO_MMD[k];
  });

  function toMMD(name) {
    if (!name) return name;
    const hit = LOOKUP[norm(name)];
    if (hit) return hit;
    // heuristic: cf_j_shoulder_L style already covered; try L/R suffix swap
    const m = name.match(/^(.*?)[\._]?([LR])$/i);
    if (m) {
      const base = LOOKUP[norm(m[1])];
      if (base) return base;
    }
    return name;
  }

  /**
   * Đổi tên xương trên THREE.Skeleton / bone list + P.bn.
   * @returns {{renamed: number, total: number}}
   */
  function remapSkeleton(bones, pBones) {
    let renamed = 0;
    const list = bones || [];
    list.forEach((b, i) => {
      if (!b || !b.name) return;
      const neu = toMMD(b.name);
      if (neu !== b.name) {
        b.name = neu;
        renamed++;
      }
      if (pBones && pBones[i]) pBones[i].name = b.name;
    });
    return { renamed, total: list.length };
  }

  /**
   * Build index map from source bone names → target bone indices (for merge/skin transfer).
   */
  function buildNameMap(targetBones) {
    const map = new Map();
    (targetBones || []).forEach((b, i) => {
      const n = (b.name || b).toLowerCase();
      map.set(n, i);
      map.set(toMMD(b.name || b).toLowerCase(), i);
    });
    return map;
  }

  function resolveIndex(nameMap, boneName) {
    if (!nameMap || boneName == null) return -1;
    const n = String(boneName);
    if (nameMap.has(n.toLowerCase())) return nameMap.get(n.toLowerCase());
    const mmd = toMMD(n);
    if (nameMap.has(mmd.toLowerCase())) return nameMap.get(mmd.toLowerCase());
    return -1;
  }

  const API = {
    KK_TO_MMD,
    toMMD,
    remapSkeleton,
    buildNameMap,
    resolveIndex,
    VERSION: '0.1.0'
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else global.KKBones = API;
})(typeof window !== 'undefined' ? window : globalThis);
