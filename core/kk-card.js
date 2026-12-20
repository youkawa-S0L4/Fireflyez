/**
 * Koikatsu / Honeycome character card PNG reader (header + preview).
 * Card = PNG (to IEND) + binary tail. Mesh vẫn cần FBX export kèm theo.
 */
(function (global) {
  'use strict';

  const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const MARKERS = [
    '【KoiKatuChara】',
    '【KoiKatuCharaS】',
    '【KoiKatuCharaSun】',
    '【AIS_Chara】',
    '【Hone】'
  ];

  function findIEND(u8) {
    // Đi theo từng chunk PNG (tránh nhầm chữ "IEND" nằm trong dữ liệu ảnh)
    if (u8.length > 20 && u8[0] === 0x89) {
      let q = 8;
      while (q + 12 <= u8.length) {
        const len = ((u8[q] << 24) | (u8[q + 1] << 16) | (u8[q + 2] << 8) | u8[q + 3]) >>> 0;
        if (u8[q + 4] === 0x49 && u8[q + 5] === 0x45 && u8[q + 6] === 0x4e && u8[q + 7] === 0x44) return q + 12 + len;
        q += 12 + len;
      }
    }
    // Look for IEND chunk type bytes
    for (let i = 8; i < u8.length - 12; i++) {
      if (u8[i] === 0x49 && u8[i + 1] === 0x45 && u8[i + 2] === 0x4e && u8[i + 3] === 0x44) {
        // chunk: length(4) type(4) data(0) crc(4) → end at i-4+12 = i+8
        return i + 8; // position after full IEND chunk
      }
    }
    return -1;
  }

  function isPng(u8) {
    if (u8.length < 8) return false;
    for (let i = 0; i < 8; i++) if (u8[i] !== PNG_SIG[i]) return false;
    return true;
  }

  function readI32(u8, p) {
    return (u8[p] | (u8[p + 1] << 8) | (u8[p + 2] << 16) | (u8[p + 3] << 24)) >> 0;
  }

  function readLenStr(u8, p, maxLen) {
    if (p >= u8.length) return { s: '', p };
    const len = u8[p];
    p += 1;
    if (len < 0 || len > (maxLen || 64) || p + len > u8.length) return { s: '', p };
    const s = new TextDecoder('utf-8').decode(u8.subarray(p, p + len));
    return { s, p: p + len };
  }

  function readLenStrI32(u8, p, maxLen) {
    if (p + 4 > u8.length) return { data: null, p };
    const len = readI32(u8, p);
    p += 4;
    if (len < 0 || len > (maxLen || 5e6) || p + len > u8.length) return { data: null, p };
    return { data: u8.subarray(p, p + len), p: p + len };
  }

  /**
   * Scan binary for plausible character name (UTF-8 sequences of 2–20 CJK / kana).
   */
  function guessName(u8, start) {
    const dec = new TextDecoder('utf-8', { fatal: false });
    const slice = u8.subarray(start, Math.min(u8.length, start + 200000));
    // Look for msgpack-like string patterns near "lastname" / "firstname" keys
    const text = dec.decode(slice);
    const m = text.match(/(?:lastname|firstname|fullname|名前)[^\u3040-\u30ff\u4e00-\u9fff]{0,8}([\u3040-\u30ff\u4e00-\u9fff]{1,12})/);
    if (m) return m[1];
    // Fallback: first run of 2+ CJK/kana
    const m2 = text.match(/[\u3040-\u30ff\u4e00-\u9fff]{2,10}/);
    return m2 ? m2[0] : null;
  }

  /**
   * @returns {{isCard:boolean, product?:string, header?:string, version?:string, name?:string, pngBytes?:Uint8Array, faceBytes?:Uint8Array, marker?:string, error?:string}}
   */
  function parseCard(buf) {
    const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    if (!isPng(u8)) return { isCard: false, error: 'Không phải PNG' };

    const end = findIEND(u8);
    if (end < 0 || end >= u8.length) return { isCard: false, error: 'Không có dữ liệu sau IEND' };

    const pngBytes = u8.subarray(0, end);
    let p = end;

    // product_no int32 LE
    if (p + 4 > u8.length) return { isCard: false, error: 'Thiếu product_no' };
    const productNo = readI32(u8, p);
    p += 4;

    const hdr = readLenStr(u8, p, 64);
    p = hdr.p;
    const header = hdr.s;
    const isKnown = MARKERS.some(m => header.indexOf(m.replace(/【|】/g, '')) >= 0 || header === m) ||
      /KoiKatu|AIS_Chara|Hone|Chara/i.test(header);

    if (!isKnown && productNo !== 100) {
      return { isCard: false, error: 'Không nhận ra marker card Illusion', header, productNo };
    }

    const ver = readLenStr(u8, p, 32);
    p = ver.p;
    const version = ver.s;

    // face_image length-prefixed with int32
    const face = readLenStrI32(u8, p, 2e6);
    p = face.p;

    let product = 'Koikatsu';
    if (/AIS/i.test(header)) product = 'AI Shoujo / HS2';
    else if (/Sun/i.test(header)) product = 'Koikatsu Sunshine';
    else if (/Hone/i.test(header)) product = 'Honeycome';

    const kind = /Clothes|Coordinate/i.test(header) ? 'clothes' : 'chara';
    const name = kind === 'clothes' ? (readLenStr(u8, p, 64).s || null) : (guessName(u8, p) || null);

    return {
      isCard: true,
      product,
      productNo,
      header,
      version,
      name,
      kind,
      pngBytes,
      faceBytes: face.data,
      marker: header,
      tailOffset: end
    };
  }

  function isCard(buf) {
    try {
      return !!parseCard(buf).isCard;
    } catch (e) {
      return false;
    }
  }

  /**
   * Tạo object URL preview từ pngBytes hoặc faceBytes.
   */
  function previewURL(card) {
    if (!card || !card.isCard) return null;
    const bytes = card.faceBytes && card.faceBytes.length > 100 ? card.faceBytes : card.pngBytes;
    if (!bytes) return null;
    const blob = new Blob([bytes], { type: 'image/png' });
    return URL.createObjectURL(blob);
  }

  const API = {
    parseCard,
    isCard,
    previewURL,
    MARKERS,
    VERSION: '0.1.0'
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else global.KKCard = API;
})(typeof window !== 'undefined' ? window : globalThis);
