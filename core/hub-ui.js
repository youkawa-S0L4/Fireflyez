/**
 * Hub UI – giao diện mobile kiểu Linux (Phosh / Plasma Mobile).
 * Hộp menu lớn cho: Mở model, Nguồn (PMX/KK/3DM), Trạng thái Unified, Hướng dẫn nhanh.
 * Không thay logic render – chỉ UX.
 */
(function (global) {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];

  let root, dock, home, openBox;
  let built = false;

  const CSS = `
#vnc-hub{position:fixed;inset:0;z-index:12;pointer-events:none;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
#vnc-hub *{box-sizing:border-box}
#vnc-hub .panel{pointer-events:auto;background:var(--pnx,#1c2635fa);color:var(--fg,#e5eaf3);border:1px solid var(--bd,#91a4c02b);
  border-radius:16px;box-shadow:0 18px 48px #000a;backdrop-filter:blur(20px) saturate(1.2);-webkit-backdrop-filter:blur(20px) saturate(1.2)}
#vnc-hub.home-on #vnc-home{display:flex}
#vnc-home{display:none;position:fixed;inset:0;z-index:12;flex-direction:column;align-items:stretch;justify-content:flex-end;
  padding:calc(12px + env(safe-area-inset-top,0px)) 14px calc(72px + env(safe-area-inset-bottom,0px));
  background:radial-gradient(ellipse at 50% 0%,#5b4bb833,transparent 55%),linear-gradient(165deg,#0d121c 0%,#121a28 50%,#1a1530 100%);
  pointer-events:auto}
#vnc-home .brand{text-align:center;margin-bottom:10px}
#vnc-home .brand b{display:block;font-size:22px;letter-spacing:.02em}
#vnc-home .brand span{opacity:.72;font-size:13px}
#vnc-home .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;max-width:520px;width:100%;margin:0 auto}
@media(min-width:520px){#vnc-home .grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
#vnc-home .tile{display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-height:96px;padding:14px 14px 12px;
  border-radius:16px;border:1px solid #a9bad022;background:linear-gradient(145deg,#243044ee,#1a2436f0);color:inherit;
  text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}
#vnc-home .tile:active{transform:scale(.98);filter:brightness(1.08)}
#vnc-home .tile .ic{font-size:22px;line-height:1;width:36px;height:36px;border-radius:10px;display:grid;place-items:center;
  background:#8b6cf033;border:1px solid #b9a9ff33}
#vnc-home .tile strong{font-size:15px;font-weight:650}
#vnc-home .tile em{font-style:normal;font-size:12px;opacity:.72;line-height:1.35}
#vnc-dock{position:fixed;left:50%;bottom:calc(10px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);
  z-index:14;display:flex;gap:6px;padding:6px;border-radius:18px;pointer-events:auto;
  background:#121a26f2;border:1px solid #9fb1d028;box-shadow:0 10px 28px #0008;backdrop-filter:blur(16px)}
#vnc-dock button{min-width:48px;min-height:48px;border-radius:14px;border:1px solid #a9bad018;background:#263449;color:#e8eef8;
  font:13px system-ui;padding:6px 10px;cursor:pointer}
#vnc-dock button.pri{background:linear-gradient(135deg,#9275f6,#6650c9);border-color:#b9a9ff44}
#vnc-dock button:active{filter:brightness(1.1)}
#vnc-box{display:none;position:fixed;inset:0;z-index:16;align-items:flex-end;justify-content:center;
  padding:12px 12px calc(12px + env(safe-area-inset-bottom,0px));background:#0008;pointer-events:auto}
#vnc-box.on{display:flex}
#vnc-box .panel{background:#1c2635;color:#e5eaf3;border:1px solid #91a4c044;box-shadow:0 18px 48px #000a}
#vnc-box *{box-sizing:border-box}
#vnc-box .sheet{width:min(520px,100%);max-height:min(78vh,640px);overflow:auto;padding:16px 16px 18px;border-radius:18px 18px 14px 14px}
#vnc-box .sheet h3{margin:0 0 6px;font-size:17px}
#vnc-box .sheet .sub{opacity:.7;font-size:13px;margin-bottom:12px;line-height:1.4}
#vnc-box .rows{display:flex;flex-direction:column;gap:8px}
#vnc-box .row{display:flex;align-items:center;gap:12px;padding:12px 12px;border-radius:12px;border:1px solid #a9bad022;
  background:#1e2a3ccc;cursor:pointer;text-align:left;color:inherit;width:100%;font:inherit}
#vnc-box .row:active{background:#2a3a52}
#vnc-box .row .ic{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:#8b6cf02a;flex:none;font-size:18px}
#vnc-box .row strong{display:block;font-size:14px}
#vnc-box .row span{display:block;font-size:12px;opacity:.72;margin-top:2px}
#vnc-box .actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
#vnc-box .actions button{min-height:44px;flex:1;border-radius:12px;border:1px solid #a9bad022;background:#273449;color:inherit;font:14px system-ui}
#vnc-box .actions button.pri{background:linear-gradient(135deg,#9275f6,#6650c9);color:#fff;border:0}
#vnc-status{font-size:12px;opacity:.75;margin-top:10px;line-height:1.45;padding:8px 10px;border-radius:10px;background:#0003}
@media(orientation:landscape) and (max-height:480px){
  #vnc-home{padding-bottom:calc(58px + env(safe-area-inset-bottom,0px))}
  #vnc-home .grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
  #vnc-home .tile{min-height:72px;padding:10px}
  #vnc-dock{bottom:6px;padding:4px}
  #vnc-dock button{min-width:42px;min-height:42px}
}
body.vnc-has-model #vnc-home{display:none!important}
body.vnc-has-model #vnc-hub.home-on{pointer-events:none}
`;

  function inject() {
    if ($('#vnc-hub-css')) return;
    const st = document.createElement('style');
    st.id = 'vnc-hub-css';
    st.textContent = CSS;
    document.head.append(st);
  }

  function filePicker(accept, multiple) {
    return new Promise(resolve => {
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = accept || '*/*';
      if (multiple) inp.multiple = true;
      inp.style.display = 'none';
      document.body.append(inp);
      inp.onchange = () => {
        const files = [...(inp.files || [])];
        inp.remove();
        resolve(files);
      };
      inp.oncancel = () => { inp.remove(); resolve([]); };
      setTimeout(() => inp.click(), 0);
    });
  }

  function openSheet(title, sub, rows, extra) {
    if (!openBox) return;
    openBox.classList.add('on');
    const sheet = openBox.querySelector('.sheet');
    sheet.innerHTML = '';
    const h = document.createElement('h3'); h.textContent = title; sheet.append(h);
    if (sub) { const p = document.createElement('div'); p.className = 'sub'; p.textContent = sub; sheet.append(p); }
    const list = document.createElement('div'); list.className = 'rows';
    rows.forEach(r => {
      const b = document.createElement('button'); b.className = 'row'; b.type = 'button';
      b.innerHTML = '<div class="ic">' + (r.ic || '•') + '</div><div><strong>' + r.title + '</strong><span>' + (r.desc || '') + '</span></div>';
      b.onclick = async () => {
        if (r.close !== false) openBox.classList.remove('on');
        try { if (r.fn) await r.fn(); } catch (e) { if (typeof hint === 'function') hint(String(e.message || e)); }
      };
      list.append(b);
    });
    sheet.append(list);
    if (extra) sheet.append(extra);
    const acts = document.createElement('div'); acts.className = 'actions';
    const close = document.createElement('button'); close.textContent = 'Đóng'; close.onclick = () => openBox.classList.remove('on');
    acts.append(close); sheet.append(acts);
  }

  function statusLine() {
    const lines = [];
    try {
      if (window.UnifiedModel) lines.push('Unified ' + (UnifiedModel.VERSION || ''));
      if (window.KKBones) lines.push('KKBones');
      if (window.KKCard) lines.push('KKCard');
      if (typeof P !== 'undefined' && P && P._um) {
        const m = P._um.meta || {};
        lines.push('Model: ' + P._um.source + ' · ' + (m.vertexCount || 0).toLocaleString() + ' đỉnh');
        if (m.bonesRemapped) lines.push('Map xương: ' + m.bonesRemapped);
        if (m.r18) lines.push('R18: ' + m.r18.adultMorphs + ' morph');
      } else if (typeof MS !== 'undefined' && MS && MS.length) {
        lines.push(MS.length + ' model trong cảnh');
      } else lines.push('Chưa mở model');
    } catch (e) {}
    return lines.join(' · ');
  }

  function openSourceSheet() {
    openSheet(
      'Mở model / tài sản',
      'MMD (PMX) và Koikatsu (FBX/card) dùng chung pipeline Unified. 3DMigoto xem mod game.',
      [
        {
          ic: '📦', title: 'Gói ZIP / RAR / 7Z', desc: 'PMX + texture, hoặc FBX trong nén, VMD/nhạc',
          fn: async () => {
            const fs = await filePicker('.zip,.rar,.7z,application/zip');
            if (fs[0] && typeof load === 'function') load(fs[0]);
          }
        },
        {
          ic: '🎭', title: 'PMX (MMD)', desc: 'Nhân vật / sân khấu MikuMikuDance',
          fn: async () => {
            const fs = await filePicker('.pmx,.zip,.rar,.7z');
            if (fs[0] && typeof load === 'function') load(fs[0]);
          }
        },
        {
          ic: '🌸', title: 'Koikatsu FBX', desc: 'Export từ KKBP / SB3U — tự map xương → MMD',
          fn: async () => {
            const fs = await filePicker('.fbx,.zip');
            if (fs[0] && typeof load === 'function') load(fs[0]);
          }
        },
        {
          ic: '🃏', title: 'Card PNG Koikatsu', desc: 'Dựng mesh xấp xỉ ngay từ card (proxy MMD)',
          fn: async () => {
            const fs = await filePicker('.png,image/png');
            if (fs[0] && typeof load === 'function') load(fs[0]);
          }
        },
        {
          ic: '🎮', title: '3DMigoto / XXMI', desc: 'ZIP mod + menu đổi đồ như trong game',
          fn: () => {
            const b = document.getElementById('b3dm') || document.getElementById('b3d') || $$('#top button').find(x => /3DM|3dm/i.test(x.textContent || x.id || ''));
            if (b) b.click();
            else if (typeof hint === 'function') hint('Mở nút 3DM trên thanh công cụ');
          }
        },
        {
          ic: '🧱', title: 'Unity package', desc: '.unitypackage chứa FBX',
          fn: async () => {
            const fs = await filePicker('.unitypackage,.zip');
            if (fs[0] && typeof load === 'function') load(fs[0]);
          }
        }
      ]
    );
  }

  function openUnifiedSheet() {
    const st = document.createElement('div');
    st.className = 'status';
    st.id = 'vnc-status';
    st.textContent = statusLine();
    openSheet(
      'Hệ model thống nhất',
      'Một lớp dữ liệu cho PMX, FBX/Koikatsu và 3DMigoto — R18, morph, merge clothes.',
      [
        {
          ic: 'ℹ️', title: 'Trạng thái hiện tại', desc: 'Nguồn, đỉnh, xương, R18',
          close: false,
          fn: () => { const el = $('#vnc-status'); if (el) el.textContent = statusLine(); }
        },
        {
          ic: '🔗', title: 'Ghép trang phục PMX', desc: 'Tab Trang phục → Ghép mesh (cần 2 PMX)',
          fn: () => {
            if (typeof tab !== 'undefined') { try { tab = 'cloth'; if (typeof show === 'function') show(); if (typeof buildUI === 'function') buildUI(); } catch (e) {} }
            if (typeof hint === 'function') hint('Mở tab Trang phục để ghép mesh giữa hai PMX');
          }
        },
        {
          ic: '🦴', title: 'Map xương Koikatsu', desc: 'cf_j_* → tên MMD để dùng VMD',
          fn: () => {
            if (typeof bones !== 'undefined' && bones && window.KKBones && typeof P !== 'undefined' && P && P.bn) {
              const r = KKBones.remapSkeleton(bones, P.bn);
              if (typeof hint === 'function') hint('Đã map ' + r.renamed + '/' + r.total + ' xương → MMD');
              if (P._um) P._um.meta.bonesRemapped = r.renamed;
            } else if (typeof hint === 'function') hint('Cần model FBX/Koikatsu đang mở');
          }
        }
      ],
      st
    );
  }

  function openHelpSheet() {
    openSheet(
      'Vân Nguyệt Các — nhanh',
      'Trình xem PMX/VMD + Koikatsu FBX + 3DMigoto trên điện thoại.',
      [
        { ic: '1️⃣', title: 'Mở model', desc: 'Hub → Mở model, hoặc nút Mở file trên thanh', fn: openSourceSheet },
        { ic: '2️⃣', title: 'Trang phục / 18+', desc: 'Tab dưới: Trang phục, 18+ (cần mở khóa)', fn: () => {} },
        { ic: '3️⃣', title: 'Chuyển động', desc: 'Nạp VMD/zip có .vmd sau khi có model PMX', fn: async () => {
          const fs = await filePicker('.vmd,.zip');
          if (fs[0] && typeof load === 'function') load(fs[0]);
        }},
        { ic: '👗', title: 'Menu đổi đồ XXMI', desc: '3DM → nạp ZIP mod → bấm icon váy/áo như in-game', fn: () => {
          const b = document.getElementById('b3dm');
          if (b) b.click();
          else if (typeof hint==='function') hint('Mở nút 3DM trên thanh');
        }},
        { ic: '🧩', title: 'Mod VNMOD', desc: 'Nút 🧩 Quản lý mod giao diện/tư thế', fn: () => {
          const b = document.getElementById('bmod');
          if (b) b.click();
        }}
      ]
    );
  }

  function buildHome() {
    home.innerHTML = '';
    const brand = document.createElement('div');
    brand.className = 'brand';
    brand.innerHTML = '<b>月詠殿 · Vân Nguyệt</b><span>MMD + Koikatsu + 3DMigoto · mobile</span>';
    const grid = document.createElement('div');
    grid.className = 'grid';
    const tiles = [
      { ic: '📂', title: 'Mở model', desc: 'PMX · FBX · Card · ZIP · 3DM', fn: openSourceSheet },
      { ic: '🌸', title: 'Koikatsu', desc: 'Card PNG hoặc FBX export', fn: openSourceSheet },
      { ic: '🎮', title: '3DMigoto', desc: 'Xem mod body game', fn: () => {
        const b = $$('#top button').find(x => /3DM|3dm/i.test(x.textContent || '') || x.id === 'b3dm');
        if (b) b.click(); else openSourceSheet();
      }},
      { ic: '🧬', title: 'Unified', desc: 'Trạng thái hệ model thống nhất', fn: openUnifiedSheet },
      { ic: '🧩', title: 'Mod', desc: 'Gói VNMOD giao diện', fn: () => { const b = document.getElementById('bmod'); if (b) b.click(); } },
      { ic: '❔', title: 'Hướng dẫn', desc: 'Các bước dùng nhanh', fn: openHelpSheet }
    ];
    tiles.forEach(t => {
      const b = document.createElement('button');
      b.className = 'tile'; b.type = 'button';
      b.innerHTML = '<div class="ic">' + t.ic + '</div><strong>' + t.title + '</strong><em>' + t.desc + '</em>';
      b.onclick = () => { try { t.fn(); } catch (e) {} };
      grid.append(b);
    });
    home.append(brand, grid);
  }

  function buildDock() {
    dock.innerHTML = '';
    const items = [
      { id: 'home', label: 'Hub', pri: false, fn: () => {
        if (document.body.classList.contains('vnc-has-model')) {
          openSourceSheet();
        } else {
          root.classList.add('home-on');
        }
      }},
      { id: 'open', label: 'Mở', pri: true, fn: openSourceSheet },
      { id: 'uni', label: 'Unified', pri: false, fn: openUnifiedSheet },
      { id: 'help', label: '?', pri: false, fn: openHelpSheet }
    ];
    items.forEach(it => {
      const b = document.createElement('button');
      b.textContent = it.label;
      if (it.pri) b.className = 'pri';
      b.onclick = it.fn;
      dock.append(b);
    });
  }

  function syncModelFlag() {
    const has = (typeof MS !== 'undefined' && MS && MS.length > 0) || (typeof mesh !== 'undefined' && mesh);
    document.body.classList.toggle('vnc-has-model', !!has);
    if (has) root.classList.remove('home-on');
    else root.classList.add('home-on');
  }

  function build() {
    if (built) return;
    inject();
    root = document.createElement('div');
    root.id = 'vnc-hub';
    home = document.createElement('div');
    home.id = 'vnc-home';
    dock = document.createElement('div');
    dock.id = 'vnc-dock';
    openBox = document.createElement('div');
    openBox.id = 'vnc-box';
    openBox.innerHTML = '<div class="sheet panel"></div>';
    openBox.addEventListener('click', e => { if (e.target === openBox) openBox.classList.remove('on'); });
    root.append(home, dock);
    document.body.append(root, openBox);
    buildHome();
    buildDock();
    root.classList.add('home-on');
    built = true;
    // Theo dõi model
    setInterval(syncModelFlag, 800);
    syncModelFlag();
  }

  function init() {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
    else build();
  }

  global.VncHub = {
    init,
    openSourceSheet,
    openUnifiedSheet,
    openHelpSheet,
    syncModelFlag,
    VERSION: '1.0.0'
  };
  init();
})(typeof window !== 'undefined' ? window : globalThis);
