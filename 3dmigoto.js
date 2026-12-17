/* 3DMigoto reconstruction viewer for Tsukuyomi-den (v8).
 * A: Dual source merge (Base face + Mod body)
 * B: Apply reconstructed body onto currently open PMX (overlay, keeps animation)
 * Supports classic VB/FMT and HSR Position/Blend/Texcoord.buf + basic DDS.
 */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  let root, scene, camera, renderer, raf, filesBase = [], filesMod = [], urls = [], modelRoot = null, animating = false;
  let loopFn = null, tog = { tits: 0, ass: 0 }, applied = false, texCache = new WeakMap();
  let activeTab = 'mod'; // which list is being filled by file picker (mod | base)
  let charInfo = null, iniMenu = [], iniKeyState = {};
  let ingestBusy = false, buildBusy = false;

  // Tên nhân vật phổ biến Genshin + HSR (nhận diện từ tên file / .ini)
  const CHAR_DB = [
    {id:'furina',name:'Furina',game:'genshin',aliases:['furina','focalors']},
    {id:'raiden',name:'Raiden Shogun',game:'genshin',aliases:['raiden','shogun']},
    {id:'yae',name:'Yae Miko',game:'genshin',aliases:['yae','miko','yaemiko']},
    {id:'ganyu',name:'Ganyu',game:'genshin',aliases:['ganyu']},
    {id:'keqing',name:'Keqing',game:'genshin',aliases:['keqing']},
    {id:'hutao',name:'Hu Tao',game:'genshin',aliases:['hutao','hu_tao','hu-tao']},
    {id:'nahida',name:'Nahida',game:'genshin',aliases:['nahida']},
    {id:'nilou',name:'Nilou',game:'genshin',aliases:['nilou']},
    {id:'shenhe',name:'Shenhe',game:'genshin',aliases:['shenhe']},
    {id:'yelan',name:'Yelan',game:'genshin',aliases:['yelan']},
    {id:'ayaka',name:'Kamisato Ayaka',game:'genshin',aliases:['ayaka']},
    {id:'kokomi',name:'Kokomi',game:'genshin',aliases:['kokomi']},
    {id:'eula',name:'Eula',game:'genshin',aliases:['eula']},
    {id:'jean',name:'Jean',game:'genshin',aliases:['jean']},
    {id:'mona',name:'Mona',game:'genshin',aliases:['mona']},
    {id:'amber',name:'Amber',game:'genshin',aliases:['amber']},
    {id:'rosaria',name:'Rosaria',game:'genshin',aliases:['rosaria']},
    {id:'lisa',name:'Lisa',game:'genshin',aliases:['lisa']},
    {id:'ningguang',name:'Ningguang',game:'genshin',aliases:['ningguang']},
    {id:'beidou',name:'Beidou',game:'genshin',aliases:['beidou']},
    {id:'fischl',name:'Fischl',game:'genshin',aliases:['fischl']},
    {id:'barbara',name:'Barbara',game:'genshin',aliases:['barbara']},
    {id:'noelle',name:'Noelle',game:'genshin',aliases:['noelle']},
    {id:'yoimiya',name:'Yoimiya',game:'genshin',aliases:['yoimiya']},
    {id:'sara',name:'Kujou Sara',game:'genshin',aliases:['sara','kujou']},
    {id:'shinobu',name:'Kuki Shinobu',game:'genshin',aliases:['shinobu','kuki']},
    {id:'collei',name:'Collei',game:'genshin',aliases:['collei']},
    {id:'dehya',name:'Dehya',game:'genshin',aliases:['dehya']},
    {id:'kirara',name:'Kirara',game:'genshin',aliases:['kirara']},
    {id:'lynette',name:'Lynette',game:'genshin',aliases:['lynette']},
    {id:'furina',name:'Furina',game:'genshin',aliases:['furina']},
    {id:'navia',name:'Navia',game:'genshin',aliases:['navia']},
    {id:'clorinde',name:'Clorinde',game:'genshin',aliases:['clorinde']},
    {id:'sigewinne',name:'Sigewinne',game:'genshin',aliases:['sigewinne']},
    {id:'mualani',name:'Mualani',game:'genshin',aliases:['mualani']},
    {id:'chasca',name:'Chasca',game:'genshin',aliases:['chasca']},
    {id:'xilonen',name:'Xilonen',game:'genshin',aliases:['xilonen']},
    {id:'mavuika',name:'Mavuika',game:'genshin',aliases:['mavuika']},
    {id:'citlali',name:'Citlali',game:'genshin',aliases:['citlali']},
    {id:'mizuki',name:'Mizuki',game:'genshin',aliases:['mizuki','yumemizuki']},
    {id:'skirk',name:'Skirk',game:'genshin',aliases:['skirk']},
    {id:'zibai',name:'Zibai',game:'genshin',aliases:['zibai']},
    {id:'lumine',name:'Lumine',game:'genshin',aliases:['lumine','femaleplayer']},
    {id:'firefly',name:'Firefly',game:'hsr',aliases:['firefly','sam']},
    {id:'kafka',name:'Kafka',game:'hsr',aliases:['kafka']},
    {id:'silverwolf',name:'Silver Wolf',game:'hsr',aliases:['silverwolf','silver_wolf','swolf']},
    {id:'stelle',name:'Stelle',game:'hsr',aliases:['stelle']},
    {id:'seele',name:'Seele',game:'hsr',aliases:['seele']},
    {id:'bronya',name:'Bronya',game:'hsr',aliases:['bronya']},
    {id:'himeko',name:'Himeko',game:'hsr',aliases:['himeko']},
    {id:'march7th',name:'March 7th',game:'hsr',aliases:['march7','march7th','march']},
    {id:'jingliu',name:'Jingliu',game:'hsr',aliases:['jingliu']},
    {id:'fuxuan',name:'Fu Xuan',game:'hsr',aliases:['fuxuan','fu_xuan']},
    {id:'tingyun',name:'Tingyun',game:'hsr',aliases:['tingyun']},
    {id:'ruanmei',name:'Ruan Mei',game:'hsr',aliases:['ruanmei','ruan_mei']},
    {id:'blackswan',name:'Black Swan',game:'hsr',aliases:['blackswan','black_swan']},
    {id:'sparkle',name:'Sparkle',game:'hsr',aliases:['sparkle']},
    {id:'robin',name:'Robin',game:'hsr',aliases:['robin']},
    {id:'acheron',name:'Acheron',game:'hsr',aliases:['acheron']},
    {id:'jade',name:'Jade',game:'hsr',aliases:['jade']},
    {id:'feixiao',name:'Feixiao',game:'hsr',aliases:['feixiao']},
    {id:'lingsha',name:'Lingsha',game:'hsr',aliases:['lingsha']},
    {id:'yunli',name:'Yunli',game:'hsr',aliases:['yunli']},
    {id:'rappa',name:'Rappa',game:'hsr',aliases:['rappa']},
    {id:'theherta',name:'The Herta',game:'hsr',aliases:['theherta','the_herta']},
    {id:'aglaea',name:'Aglaea',game:'hsr',aliases:['aglaea']},
    {id:'castorice',name:'Castorice',game:'hsr',aliases:['castorice']},
    {id:'cipher',name:'Cipher',game:'hsr',aliases:['cipher']},
    {id:'mydei',name:'Mydei',game:'hsr',aliases:['mydei']},
    {id:'tribbie',name:'Tribbie',game:'hsr',aliases:['tribbie']},
    {id:'hyacine',name:'Hyacine',game:'hsr',aliases:['hyacine']},
    {id:'cyrene',name:'Cyrene',game:'hsr',aliases:['cyrene']},
  ];

  const css = `#migoto{position:fixed;inset:0;z-index:100;background:#080b12f2;color:#edf2ff;display:none;font:14px system-ui}
#migoto.on{display:flex;flex-direction:column}
#migoto .mh{display:flex;gap:8px;align-items:center;padding:10px 14px;background:#111827;border-bottom:1px solid #334155;flex-wrap:wrap}
#migoto .mh strong{flex:1;font-size:16px}
#migoto button{border:1px solid #526078;background:#1e293b;color:#fff;border-radius:9px;padding:8px 11px;font:inherit;cursor:pointer}
#migoto button.primary{background:#6651b8;border-color:#8b78df}
#migoto button:disabled{opacity:.45;cursor:default}
#migoto button.tab{padding:6px 10px;opacity:.7}
#migoto button.tab.on{opacity:1;background:#334155;border-color:#8b78df}
#migoto .body{display:grid;grid-template-columns:minmax(0,1fr) 340px;grid-template-rows:minmax(0,1fr);min-height:0;flex:1;overflow:hidden}
#migoto #mg-view{position:relative;overflow:hidden;min-width:0;min-height:0}
#migoto canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
#migoto .side{overflow:auto;padding:12px;background:#111827;border-left:1px solid #334155}
#migoto .drop{border:1px dashed #64748b;border-radius:12px;padding:14px;text-align:center;margin-bottom:8px;color:#cbd5e1}
#migoto .drop.on{border-color:#8b78df;background:#1e293b88}
#migoto .muted{color:#9ca3af;font-size:12px;line-height:1.5}
#migoto .stat{padding:9px;border:1px solid #334155;border-radius:9px;margin:7px 0;overflow-wrap:anywhere;white-space:pre-wrap}
#migoto input{max-width:100%}
#migoto .actions{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
#migoto .log{white-space:pre-wrap;font:11px ui-monospace,monospace;max-height:180px;overflow:auto;color:#cbd5e1}
#migoto .src{display:flex;gap:6px;margin-bottom:8px}
#migoto .runtime-card{border:1px solid #475569;background:#0b1220;border-radius:12px;padding:11px;margin:10px 0}
#migoto .runtime-card h3{font-size:13px;margin:0 0 8px;color:#e9ddff}
#migoto .runtime-card .runtime-state{font-weight:700;margin-bottom:6px}
#migoto .runtime-card .runtime-report{font:11px/1.55 ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere;color:#cbd5e1;max-height:220px;overflow:auto}
#migoto .runtime-card button{min-height:42px}
#migoto #mg-x{position:fixed;top:max(8px,env(safe-area-inset-top));right:8px;z-index:101;width:44px;height:44px;padding:0;font-size:22px;line-height:1;background:#6651b8;border-color:#8b78df}
#migoto .mh{padding-right:60px;min-height:52px}
#migoto #mg-ui{position:absolute;top:10px;left:10px;z-index:3;width:max-content;max-width:calc(100% - 20px);box-sizing:border-box;background:#15293ff2;border:2px solid #caecff;color:#caecff;user-select:none;-webkit-user-select:none}
#migoto #mg-ui .r1{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;border-bottom:2px solid #caecff}
#migoto #mg-ui .r1 img{height:22px;width:auto;max-width:62%;object-fit:contain}
#migoto #mg-ui .gd{display:flex;flex-direction:column;gap:6px;padding:8px}
#migoto #mg-ui .gr{display:flex;gap:6px}
#migoto #mg-ui .pb{position:relative;width:56px;height:56px;padding:0;border:0;background:none;cursor:pointer;flex:none;color:#fff;font:700 13px system-ui}
#migoto #mg-ui .pb img{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#migoto #mg-ui .pb img.ic{inset:6px;width:calc(100% - 12px);height:calc(100% - 18px)}
#migoto #mg-ui .pb .bg{opacity:.9}
#migoto #mg-ui .pb .sel{display:none}
#migoto #mg-ui .pb.on .sel{display:block}
#migoto #mg-ui .pb .dots{position:absolute;left:0;right:0;bottom:4px;display:flex;justify-content:center;gap:3px;pointer-events:none}
#migoto #mg-ui .pb .dots i{width:5px;height:5px;border-radius:50%;background:#fff5}
#migoto #mg-ui .pb .dots i.on{background:#fff}
#migoto #mg-ui .pb:focus-visible,#migoto #mg-ui .sb:focus-visible{outline:2px solid #8b78df;outline-offset:2px}
#migoto #mg-ui .r3{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 8px;border-top:2px solid #caecff}
#migoto #mg-ui .fl{display:flex;gap:4px}
#migoto #mg-ui .sb{width:32px;height:28px;padding:2px;border:1px solid #fff8;border-radius:5px;background:#1e293b;color:#fff;font:700 12px system-ui;cursor:pointer}
#migoto #mg-ui .sb img{width:100%;height:100%;object-fit:contain;pointer-events:none}
#migoto #mg-ui .r3 .cr{height:18px;width:auto}
@media(max-width:600px){#migoto #mg-ui .pb{width:44px;height:44px}#migoto #mg-ui .r1 img{height:18px}}
@media(max-width:900px),(pointer:coarse){
  #migoto .body{grid-template-columns:1fr;grid-template-rows:minmax(200px,42vh) minmax(0,1fr)}
  #migoto .side{border-left:0;border-top:1px solid #334155}
}`;

  function addUI() {
    if ($('#migoto')) return;
    const st = document.createElement('style');
    st.textContent = css;
    document.head.append(st);
    root = document.createElement('section');
    root.id = 'migoto';
    root.innerHTML = `
<header class="mh">
  <strong>3DMigoto + XXMI · v8 · Android / HSR / Genshin</strong>
  <button id="mg-close">Đóng</button>
</header>
<button id="mg-x" aria-label="Đóng" title="Đóng">✕</button>
<div class="body">
  <div id="mg-view"></div>
  <aside class="side">
    <div class="src">
      <button class="tab on" id="mg-tab-mod" data-tab="mod">Mod (Body)</button>
      <button class="tab" id="mg-tab-base" data-tab="base">Gốc (Face)</button>
    </div>
    <div class="drop" id="mg-drop">
      <span id="mg-drop-label">Chọn / thả package <b>Mod</b> (Body/outfit — AhaSkin, nude…)</span><br>
      ZIP hoặc file .buf/.ib/.dds/.vb/.fmt/.ini<br>
      <input id="mg-files" type="file" multiple accept=".zip,.rar,.7z,.vb,.ib,.fmt,.ini,.buf,.dds,.png,.jpg,.jpeg,.tga,.txt">
    </div>
    <div class="muted" id="mg-counts">Mod: 0 file · Gốc: 0 file</div>
    <div class="stat" id="mg-char" style="display:none"></div>
    <div class="actions" id="mg-find" style="display:none"></div>
    <div class="actions">
      <button class="primary" id="mg-build">Tái dựng (ghép)</button>
      <button id="mg-reset" disabled>Camera</button>
      <button id="mg-export" disabled>Xuất GLB</button>
      <button id="mg-apply" disabled title="Cần mở PMX gốc trước">Áp vào PMX đang mở</button>
      <button id="mg-clear-apply" title="Gỡ overlay body 3DM">Gỡ overlay</button>
      <button id="mg-clear-tab" title="Xoá file của tab đang chọn">Xoá tab này</button>
    </div>
    <div class="actions" id="mg-toggles">
      <button id="mg-tits" disabled title="Giống phím H của mod">Ngực: tắt (H)</button>
      <button id="mg-ass" disabled title="Giống phím N của mod">Mông: tắt (N)</button>
    </div>
    <div class="actions" id="mg-inimenu" style="display:none"></div>
    <div class="muted" id="mg-variant"></div>
    <div class="stat" id="mg-stats">Chưa có dữ liệu.\n\nFull face + body:\n1) Nạp Mod (body/outfit ZIP)\n2) Nạp Gốc (Face dump) HOẶC mở PMX rồi Áp\n3) Menu icon đổi đồ như XXMI</div>
    <section class="runtime-card" aria-label="Chẩn đoán runtime Android">
      <h3>ANDROID RUNTIME · 3DMIGOTO COMPATIBILITY</h3>
      <div class="runtime-state" id="mg-runtime-state">Chưa kiểm tra môi trường</div>
      <div class="actions"><button id="mg-runtime-check" class="primary">Chẩn đoán runtime</button></div>
      <div class="runtime-report" id="mg-runtime-report">Phân tích khả năng chạy trên Android, WebGL/WebAssembly và cấu trúc package. Không tự nạp DLL hoặc can thiệp tiến trình game.</div>
    </section>
    <div class="muted">Face ưu tiên Gốc · Body/Hair ưu tiên Mod. Animation từ PMX.</div>
    <div class="log" id="mg-log"></div>
  </aside>
</div>`;
    document.body.append(root);
    try { if (window.VNCXXMIAndroid) window.VNCXXMIAndroid.attach(root); } catch (e) { console.error('XXMI panel:', e); }
    $('#mg-close').onclick = close;
    $('#mg-x').onclick = close;
    addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('on')) close(); });
    addEventListener('popstate', () => { if (root.classList.contains('on')) close(true); });
    $('#mg-build').onclick = () => build();
    $('#mg-clear-tab').onclick = clearTab;
    updateToggleUI();
    $('#mg-reset').onclick = resetCamera;
    $('#mg-export').onclick = exportGLB;
    $('#mg-apply').onclick = () => applyToPMX();
    $('#mg-clear-apply').onclick = () => {
      applied = false;
      if (window.__vncClear3dmBody) window.__vncClear3dmBody();
      else log('Chưa có bridge PMX.');
    };
    const inp = $('#mg-files');
    inp.onchange = async () => { const fl = Array.from(inp.files || []); inp.value = ''; await ingest(fl); };
    const drop = $('#mg-drop');
    drop.ondragover = e => { e.preventDefault(); drop.classList.add('on'); };
    drop.ondragleave = () => drop.classList.remove('on');
    drop.ondrop = e => {
      e.preventDefault();
      drop.classList.remove('on');
      ingest(e.dataTransfer.files);
    };
    $('#mg-tits').onclick = () => toggleSize('tits');
    $('#mg-ass').onclick = () => toggleSize('ass');
    addEventListener('keydown', e => {
      if (!root.classList.contains('on') || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^(input|textarea|select)$/i.test((e.target && e.target.tagName) || '')) return;
      if (e.key === 'h' || e.key === 'H') toggleSize('tits');
      else if (e.key === 'n' || e.key === 'N') toggleSize('ass');
    });
    $('#mg-tab-mod').onclick = () => setTab('mod');
    $('#mg-tab-base').onclick = () => setTab('base');
    const runtimeBtn = $('#mg-runtime-check');
    if (runtimeBtn) runtimeBtn.onclick = () => runRuntimeDiagnostics();
  }

  // Giống merged.ini: $swapvar = $tits + $ass (tits: 0/1, ass: 0/2) → chọn thư mục f000(swapvar+1)
  function toggleSize(k) {
    tog[k] = tog[k] ? 0 : 1;
    updateToggleUI();
    if (modelRoot) {
      build({ keepCam: true }).then(() => { if (applied) applyToPMX(true); });
    }
  }

  function updateToggleUI() {
    const t = $('#mg-tits'), a = $('#mg-ass');
    if (!t || !a) return;
    t.textContent = 'Ngực: ' + (tog.tits ? 'bật' : 'tắt') + ' (H)';
    a.textContent = 'Mông: ' + (tog.ass ? 'bật' : 'tắt') + ' (N)';
    t.classList.toggle('on', !!tog.tits); a.classList.toggle('on', !!tog.ass);
  }

  const natCmp = (x, y) => x.localeCompare(y, undefined, { numeric: true });

  // Chọn biến thể body-size cho 1 nguồn; phần thiếu (tóc, texture...) lấy từ biến thể đầu tiên
  function selectVariant(groups) {
    const variants = [...new Set(groups.map(g => g.variant))].sort(natCmp);
    if (variants.length <= 1) return { groups, variants, sel: variants[0] || '' };
    const idx = Math.min((tog.tits ? 1 : 0) + (tog.ass ? 2 : 0), variants.length - 1);
    const sel = variants[idx], first = variants[0];
    const keys = [...new Set(groups.map(g => g.key))];
    const out = [];
    for (const k of keys) {
      const g = groups.find(x => x.key === k && x.variant === sel) ||
        groups.find(x => x.key === k && x.variant === first) || groups.find(x => x.key === k);
      if (g) out.push(g);
    }
    return { groups: out, variants, sel };
  }

  function setTab(tab) {
    activeTab = tab;
    $('#mg-tab-mod').classList.toggle('on', tab === 'mod');
    $('#mg-tab-base').classList.toggle('on', tab === 'base');
    $('#mg-drop-label').innerHTML = tab === 'mod'
      ? 'Chọn / thả package <b>Mod</b> (Body/outfit — AhaSkin, nude…)'
      : 'Chọn / thả package <b>Gốc</b> (có Face/Head)';
    updateCounts();
  }

  function updateCounts() {
    $('#mg-counts').textContent = 'Mod: ' + filesMod.length + ' file · Gốc: ' + filesBase.length + ' file';
  }


  function log(msg) {
    const el = $('#mg-log');
    if (!el) return;
    el.textContent += (el.textContent ? '\n' : '') + msg;
    el.scrollTop = el.scrollHeight;
  }

  function normName(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, '');
  }
  function detectGame(blob) {
    if (/hsr|honkai|sr_|starrail|srmi/i.test(blob)) return 'hsr';
    if (/genshin|gimi|gi_|yuanshen/i.test(blob)) return 'genshin';
    return null;
  }
  function matchChar(blob) {
    const n = normName(blob);
    let best = null, score = 0;
    for (const c of CHAR_DB) {
      for (const a of c.aliases) {
        const an = normName(a);
        if (an.length >= 3 && n.includes(an) && an.length > score) {
          best = c; score = an.length;
        }
      }
    }
    return best;
  }
  async function parseIniFiles(fileList) {
    const keys = [];
    let charGuess = null, gameGuess = null, blob = '';
    for (const f of fileList) {
      if (!/\.ini$/i.test(f.name)) continue;
      let text = '';
      try { text = await f.text(); } catch (e) { continue; }
      blob += ' ' + f.name + ' ' + text.slice(0, 8000);
      // [KeySomething] key = x
      const sections = text.split(/^\s*\[/m);
      for (const sec of sections) {
        const nl = sec.indexOf(']');
        if (nl < 0) continue;
        const title = sec.slice(0, nl).trim();
        const body = sec.slice(nl + 1);
        if (/^key/i.test(title) || /^Key/.test(title)) {
          const km = body.match(/^\s*key\s*=\s*([^\r\n;]+)/im);
          const type = /swap|cycle|var/i.test(title + body) ? 'swap' : 'toggle';
          const label = title.replace(/^key/i, '').replace(/([A-Z])/g, ' $1').trim() || title;
          keys.push({ id: title, label: label || title, key: km ? km[1].trim() : '', type });
        }
        // TextureOverrideCharNameBody → char
        const tm = title.match(/^TextureOverride([A-Za-z][A-Za-z0-9]+)(Body|Head|Dress|Hair|Face|Extra)?$/i);
        if (tm && tm[1].length >= 3) {
          const hit = matchChar(tm[1]);
          if (hit) charGuess = hit;
          else if (!charGuess) charGuess = { id: tm[1].toLowerCase(), name: tm[1], game: detectGame(blob) || 'genshin', aliases: [tm[1].toLowerCase()] };
        }
      }
      if (!gameGuess) gameGuess = detectGame(f.name + text);
    }
    return { keys, charGuess, gameGuess, blob };
  }
  async function analyzePackage(fileList) {
    const names = fileList.map(f => (f._zipPath || f.name || '')).join(' ');
    let info = matchChar(names);
    let game = detectGame(names);
    const ini = await parseIniFiles(fileList);
    if (ini.charGuess) info = ini.charGuess;
    if (ini.gameGuess) game = ini.gameGuess;
    if (info && !info.game) info.game = game || info.game;
    if (info && game) info = Object.assign({}, info, { game: info.game || game });
    charInfo = info;
    iniMenu = ini.keys || [];
    // merge with existing files' names too
    const allNames = [...filesMod, ...filesBase].map(f => f._zipPath || f.name).join(' ');
    if (!charInfo) charInfo = matchChar(allNames);
    if (charInfo && !charInfo.game) charInfo.game = detectGame(allNames) || 'genshin';
    renderCharPanel();
    renderIniMenu();
    if (charInfo) log('Nhân vật: ' + charInfo.name + ' (' + (charInfo.game === 'hsr' ? 'HSR' : 'Genshin') + ')');
    else log('Chưa nhận ra nhân vật — vẫn dựng mesh được. Đặt tên ZIP có tên char sẽ khớp tốt hơn.');
    if (iniMenu.length) log('Menu từ .ini: ' + iniMenu.length + ' phím/toggle');
  }
  function renderCharPanel() {
    const el = $('#mg-char'), find = $('#mg-find');
    if (!el || !find) return;
    if (!charInfo) { el.style.display = 'none'; find.style.display = 'none'; return; }
    const g = charInfo.game === 'hsr' ? 'Honkai: Star Rail' : 'Genshin Impact';
    el.style.display = 'block';
    el.textContent = 'Nhân vật: ' + charInfo.name + '\nGame: ' + g + '\n→ Tìm dump Gốc / PMX khớp bên dưới (mở web, tự tải).';
    find.style.display = 'flex';
    find.innerHTML = '';
    const q = encodeURIComponent(charInfo.name);
    const q2 = encodeURIComponent(charInfo.name + (charInfo.game === 'hsr' ? ' HSR' : ' Genshin') + ' 3dmigoto');
    const links = [
      ['GameBanana mod', 'https://gamebanana.com/search?_sType=Mod&_sModelName=Mod&_sOrder=bestmatch&st=' + q],
      ['GameBanana dump/gốc', 'https://gamebanana.com/search?_sType=Mod&_sModelName=Mod&_sOrder=bestmatch&st=' + encodeURIComponent(charInfo.name + ' dump')],
      ['Tìm PMX / model', 'https://www.google.com/search?q=' + encodeURIComponent(charInfo.name + ' PMX OR "model dump" ' + (charInfo.game === 'hsr' ? 'HSR OR "star rail"' : 'Genshin'))],
      ['Tìm nude mod', 'https://www.google.com/search?q=' + q2 + '+nude+mod'],
    ];
    for (const [lab, url] of links) {
      const b = document.createElement('button');
      b.textContent = lab;
      b.onclick = () => window.open(url, '_blank', 'noopener');
      find.append(b);
    }
  }
  function renderPartMenu() {
    let box = $('#mg-parts');
    if (!box) { box = document.createElement('div'); box.id = 'mg-parts'; box.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px'; $('#mg-stats').after(box); }
    box.textContent = 'Menu mod (bật/tắt phần):';
    for (const mesh of modelRoot.children) {
      const b = document.createElement('button');
      const paint = () => { b.textContent = (mesh.visible ? '✓ ' : '✕ ') + mesh.name; };
      b.type = 'button'; paint();
      b.onclick = () => { mesh.visible = !mesh.visible; paint(); if (applied) applyToPMX(true); };
      box.append(b);
    }
    if (!filesMod.length) renderHunt(box);
  }

  // Săn hash IB trên dump gốc: phần đang chọn biến mất, giống marking mặc định của 3DMigoto
  function renderHunt(box) {
    const list = modelRoot.children.filter(m => m.userData.hash);
    if (!list.length) return;
    let i = -1;
    const info = document.createElement('div'); info.style.width = '100%';
    const step = d => {
      if (i >= 0) list[i].visible = true;
      i = i < 0 ? (d > 0 ? 0 : list.length - 1) : (i + d + list.length) % list.length;
      list[i].visible = false;
      info.textContent = 'IB ' + (i + 1) + '/' + list.length + ': ' + list[i].userData.hash + ' · ' + list[i].name;
    };
    const btn = (label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = fn; box.append(b); };
    btn('◀ IB trước', () => step(-1));
    btn('IB sau ▶', () => step(1));
    btn('Chép hash', () => { if (i >= 0) navigator.clipboard.writeText(list[i].userData.hash).then(() => log('Đã chép ' + list[i].userData.hash), () => log('Không chép được, hãy chép tay.')); });
    box.append(info);
  }

  // Bảng PRESET giống bảng vẽ trong game: dùng chính ảnh UI của mod (pre1.png, mod_name_image.png, button.png...)
  const uiUrl = new Map();
  function modImg(name) {
    const f = filesMod.find(x => (x.name || '').toLowerCase() === name.toLowerCase());
    if (!f) return null;
    if (!uiUrl.has(f)) { const u = URL.createObjectURL(f); uiUrl.set(f, u); }
    return uiUrl.get(f);
  }
  const FOOT = [['randomize', 'Ngẫu nhiên'], ['fully_dress', 'Mặc đủ'], ['fully_undress', 'Cởi hết'], ['save1', 'Lưu 1'], ['save2', 'Lưu 2'], ['save3', 'Lưu 3']];
  const modIni = () => (filesMod.find(f => /\.ini$/i.test(f.name)) || {}).name || '';
  function savePersist() {
    if (!gimiMenu) return;
    try {
      const o = {}; for (const v of gimiMenu.persist) if (v in gimiVars && !/^\$(cm_|ui_|mouse|menu)/i.test(v)) o[v] = gimiVars[v];
      localStorage.setItem('vnc3dm:' + modIni(), JSON.stringify(o));
    } catch (e) {}
  }
  function restorePersist() {
    try { Object.assign(gimiVars, JSON.parse(localStorage.getItem('vnc3dm:' + modIni()) || '{}')); } catch (e) {}
  }
  // Bảng menu giống bảng vẽ trong game: nút bật/tắt (có chấm trạng thái), nút ngẫu nhiên / mặc đủ / cởi hết / lưu
  function renderMenuPanel() {
    const view = $('#mg-view'); if (!view) return;
    let box = $('#mg-ui'); if (box) box.remove();
    const mn = gimiMenu; if (!mn) return;
    box = document.createElement('div'); box.id = 'mg-ui';
    box.addEventListener('pointerdown', e => e.stopPropagation());
    box.addEventListener('wheel', e => e.stopPropagation());
    const img = (src, alt, cls) => { const i = document.createElement('img'); i.src = src; i.alt = alt || ''; i.draggable = false; if (cls) i.className = cls; return i; };
    const act = it => { mn.press(it, gimiVars); savePersist(); build({ keepCam: true, keepLog: true }); };
    const r1 = document.createElement('div'); r1.className = 'r1';
    const nm = modImg('mod_name_image.png'), kd = modImg('mod_kind_image.png');
    if (nm) r1.append(img(nm, 'Mod')); if (kd) r1.append(img(kd, ''));
    if (r1.children.length) box.append(r1);
    const bs = mn.buttons;
    if (bs.length) {
      const gd = document.createElement('div'); gd.className = 'gd';
      const rows = bs.length < 10 ? 1 : 2, per = Math.ceil(bs.length / rows);
      for (let r = 0; r < rows; r++) {
        const gr = document.createElement('div'); gr.className = 'gr';
        bs.slice(r * per, (r + 1) * per).forEach((it, k) => {
          const b = document.createElement('button'), n = r * per + k + 1;
          b.type = 'button'; b.title = (it.icon || '').replace(/\.\w+$/, '') || ('Nút ' + n); b.setAttribute('aria-label', b.title);
          const sel = !it.cycle && mn.same(it, gimiVars); b.className = 'pb' + (sel ? ' on' : '');
          const bg = modImg('button.png'), sl = modImg('Selected.png'), ic = it.icon && modImg(it.icon);
          if (bg) b.append(img(bg, '', 'bg'));
          if (ic) b.append(img(ic, b.title, 'ic')); else b.append(document.createTextNode(String(n)));
          if (sl) b.append(img(sl, '', 'sel'));
          if (it.states && it.states.length > 1) {
            const d = document.createElement('span'); d.className = 'dots'; const cur = it.states.indexOf(gimiVars[it.vars[0]] || 0);
            it.states.forEach((_, j) => { const i = document.createElement('i'); if (j === cur) i.className = 'on'; d.append(i); });
            b.append(d);
          }
          b.onclick = () => act(it); gr.append(b);
        });
        gd.append(gr);
      }
      box.append(gd);
    }
    const cr = modImg('Credits.png');
    if (mn.footer.length || cr) {
      const r3 = document.createElement('div'); r3.className = 'r3';
      const fl = document.createElement('div'); fl.className = 'fl';
      mn.footer.forEach((it, k) => {
        const [nmI, ttl] = FOOT[k] || ['', 'Nút ' + (k + 1)], b = document.createElement('button'), ic = nmI && modImg(nmI + '.png');
        b.type = 'button'; b.className = 'sb'; b.title = ttl; b.setAttribute('aria-label', ttl);
        if (ic) b.append(img(ic, ttl)); else b.textContent = String(k + 1);
        b.onclick = () => act(it); fl.append(b);
      });
      r3.append(fl); if (cr) r3.append(img(cr, 'Credits', 'cr')); box.append(r3);
    }
    view.append(box);
  }

  function renderIniMenu() {
    const box = $('#mg-inimenu');
    if (!box) return;
    // Phím chỉ phục vụ giao diện vẽ trong game (ToggleUI, chuột...) không có tác dụng trong tool → ẩn
    const uiOnly = k => Object.keys(k.vars).every(v => /^\$(cm_|ui_|mouse|menu|is_dragging|activecharacter)/i.test(v));
    const keys = gimiKeys.filter(k => !uiOnly(k));
    const keyVars = new Set(keys.flatMap(k => Object.keys(k.vars).map(v => v.toLowerCase())));
    const menuVars = new Set(gimiMenu ? [...gimiMenu.buttons, ...gimiMenu.footer].flatMap(b => b.vars) : []);
    const presets = Object.entries(gimiPresets).filter(([v]) => !keyVars.has(v) && !menuVars.has(v));
    box.textContent = (gimiMenu && gimiMenu.buttons && gimiMenu.buttons.length) ? '' : (keys.length ? 'Menu của mod:' : (presets.length ? '' : 'Mod này không có menu/phím [Key] trong .ini — vẫn xem mesh được.'));
    box.style.display = 'flex';
    // Preset chọn bằng chuột trong game (vd $demo_preset = 1/2/3): tool tự dựng nút PRESET tương ứng
    for (const [v, vals] of presets) {
      const lab = document.createElement('div');
      lab.className = 'muted'; lab.style.width = '100%';
      lab.textContent = 'Preset (' + v + '):';
      box.append(lab);
      for (const n of vals) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'tab' + ((gimiVars[v] === n) ? ' on' : '');
        b.textContent = 'PRESET ' + n;
        b.onclick = () => { gimiVars[v] = n; build({ keepCam: true, keepLog: true }); };
        box.append(b);
      }
    }
    renderMenuPanel();
    for (const k of keys) {
      const b = document.createElement('button'), len = Math.max(...Object.values(k.vars).map(v => v.length));
      b.type = 'button';
      b.textContent = k.name + (k.key ? ' [' + k.key + ']' : '') + ' · ' + ((gimiState[k.name] || 0) + 1) + '/' + len;
      b.onclick = () => {
        const i = gimiState[k.name] = ((gimiState[k.name] || 0) + 1) % len;
        for (const v in k.vars) gimiVars[v] = k.vars[v][i % k.vars[v].length];
        build({ keepCam: true, keepLog: true });
      };
      box.append(b);
    }
  }


  async function runRuntimeDiagnostics() {
    const state = $('#mg-runtime-state'), report = $('#mg-runtime-report');
    const btn = $('#mg-runtime-check');
    if (!state || !report) return;
    if (!window.VNCMigotoRuntime || typeof window.VNCMigotoRuntime.analyze !== 'function') {
      state.textContent = 'Thiếu module chẩn đoán';
      report.textContent = 'Không tìm thấy migoto-runtime.js. Hãy kiểm tra gói cài đặt.';
      return;
    }
    if (btn) btn.disabled = true;
    state.textContent = 'Đang kiểm tra…';
    try {
      const all = [...filesMod, ...filesBase];
      const result = await window.VNCMigotoRuntime.analyze(all, {
        userAgent: navigator.userAgent || '',
        webgl: !!renderer && !!renderer.getContext(),
        wasm: typeof WebAssembly !== 'undefined',
        worker: typeof Worker !== 'undefined',
        sharedArrayBuffer: typeof SharedArrayBuffer !== 'undefined',
        webgpu: !!(navigator.gpu),
        d3d11Bridge: !!(window.__VNC_NATIVE_BRIDGE__ && window.__VNC_NATIVE_BRIDGE__.d3d11)
      });
      state.textContent = result.headline;
      report.textContent = result.lines.join('\n');
      log('Runtime diagnostics: ' + result.headline);
    } catch (e) {
      state.textContent = 'Chẩn đoán gặp lỗi';
      report.textContent = String(e && e.message || e);
      log('Runtime diagnostics lỗi: ' + (e && e.message || e));
    } finally { if (btn) btn.disabled = false; }
  }

  function open() {
    addUI();
    root.classList.add('on');
    try { history.pushState({ migoto: 1 }, ''); } catch (e) {}
    initView();
    // preload BC7 decoder in background
    getBC7Decoder().catch(() => {});
    if (!filesMod.length && !filesBase.length) {
      restoreStore().then(ok => { if (ok) build({ keepLog: true }); });
    }
  }

  function close(fromPop) {
    if (!root.classList.contains('on')) return;
    root.classList.remove('on');
    if (fromPop !== true) { try { if (history.state && history.state.migoto) history.back(); } catch (e) {} }
    if (raf) cancelAnimationFrame(raf);
    animating = false;
    urls.forEach(u => URL.revokeObjectURL(u));
    urls = [];
    uiUrl.forEach(u => URL.revokeObjectURL(u)); uiUrl.clear();
  }

  function initView() {
    if (renderer) { if (!animating && loopFn) { animating = true; loopFn(); } return; }
    const view = $('#mg-view');
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0f18);
    camera = new THREE.PerspectiveCamera(45, 1, 0.01, 5000);
    camera.position.set(1.5, 1.2, 2.2);
    const mobileGL = (typeof matchMedia === 'function' && matchMedia('(max-width: 800px)').matches) || /Android|iPhone|iPad/i.test(navigator.userAgent || '');
    renderer = new THREE.WebGLRenderer({ antialias: !mobileGL, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobileGL ? 1.25 : 1.75));
    view.append(renderer.domElement);
    const dl = new THREE.DirectionalLight(0xffffff, 1.35); dl.position.set(2, 4, 3); scene.add(dl);
    const dl2 = new THREE.DirectionalLight(0xfff0e8, 0.45); dl2.position.set(-2, 1, -2); scene.add(dl2);
    scene.add(new THREE.AmbientLight(0xffffff, 0.65));
    scene.add(new THREE.HemisphereLight(0xffffff, 0x334455, 0.4));
    try { if (renderer.outputEncoding !== undefined) renderer.outputEncoding = THREE.sRGBEncoding; } catch (e) {}

    let dragging = false, lx = 0, ly = 0, theta = 0.6, phi = 0.4, dist = 2.8;
    const updateCam = () => {
      camera.position.set(dist * Math.sin(theta) * Math.cos(phi), dist * Math.sin(phi), dist * Math.cos(theta) * Math.cos(phi));
      camera.lookAt(0, 0, 0);
    };
    updateCam();
    const canvas = renderer.domElement;
    canvas.addEventListener('pointerdown', e => { dragging = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointerup', e => { dragging = false; try { canvas.releasePointerCapture(e.pointerId); } catch (_) {} });
    canvas.addEventListener('pointermove', e => {
      if (!dragging) return;
      theta -= (e.clientX - lx) * 0.008; phi = Math.max(-1.4, Math.min(1.4, phi + (e.clientY - ly) * 0.008));
      lx = e.clientX; ly = e.clientY; updateCam();
    });
    canvas.addEventListener('wheel', e => { e.preventDefault(); dist = Math.max(0.15, Math.min(80, dist * (e.deltaY > 0 ? 1.12 : 0.89))); updateCam(); }, { passive: false });
    const resize = () => {
      const w = view.clientWidth || 1, h = view.clientHeight || 1;
      camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h, false);
    };
    new ResizeObserver(resize).observe(view); resize();
    const loop = () => { raf = requestAnimationFrame(loop); renderer.render(scene, camera); };
    loopFn = loop; animating = true; loop();
  }

  async function ingest(fileList) {
    const arr = Array.from(fileList || []);
    if (!arr.length) return;
    if (ingestBusy) { log('Đang nạp gói trước đó — vui lòng chờ hoàn tất.'); return; }
    ingestBusy = true;
    try { await ingestFiles(arr); } finally { ingestBusy = false; }
  }

  async function ingestFiles(arr) {
    log('Nạp vào ' + (activeTab === 'mod' ? 'Mod' : 'Gốc') + ': ' + arr.length + ' mục…');
    const out = [];
    for (const f of arr) {
      if (/\.(zip|rar|7z)$/i.test(f.name)) {
        try {
          log('Đang giải nén ' + f.name + '…');
          const zip = (window.VNArchive && /\.(rar|7z)$/i.test(f.name)) ? await window.VNArchive.load(f) : await JSZip.loadAsync(f);
          const names = Object.keys(zip.files).filter(n => !zip.files[n].dir);
          const mobileDevice = /Android|iPhone|iPad/i.test(navigator.userAgent || '');
          const maxArchiveBytes = mobileDevice ? 700 * 1024 * 1024 : 2 * 1024 * 1024 * 1024;
          const estimatedBytes = names.reduce((sum, n) => sum + ((zip.files[n] && zip.files[n]._data && zip.files[n]._data.uncompressedSize) || 0), 0);
          if (estimatedBytes > maxArchiveBytes) throw new Error('Gói giải nén quá lớn (' + (estimatedBytes / 1048576).toFixed(0) + ' MB). Giới hạn an toàn thiết bị: ' + (maxArchiveBytes / 1048576).toFixed(0) + ' MB.');
          // Giữ TẤT CẢ biến thể body-size (FireflyModf0001..0004); chọn lúc dựng bằng nút Ngực/Mông
          const variantFolders = new Set();
          for (const name of names) {
            const parts = name.replace(/\\/g, '/').split('/');
            parts.pop();
            const par = parts.filter(Boolean).pop() || '';
            if (/f0*\d+$/i.test(par) || /size|variant|body\d/i.test(par)) variantFolders.add(par);
          }
          if (variantFolders.size > 1) log('Phát hiện ' + variantFolders.size + ' body-size: ' + [...variantFolders].sort(natCmp).join(', '));
          for (const name of names) {
            // Giữ toàn bộ DDS: LightMap/NormalMap/Glow/Glitter là texture phụ của shader mod.
            const entry = zip.files[name];
            const blob = await entry.async('blob');
            // Keep unique basename; if collision, prefix with parent folder
            const parts = name.replace(/\\/g, '/').split('/');
            let base = parts.pop();
            const parent = parts.filter(Boolean).pop() || '';
            // Always use flat basename after variant filter (no collision within one variant)
            const file = new File([blob], base, { type: blob.type || 'application/octet-stream' });
            file._zipPath = name;
            file._variant = variantFolders.has(parent) ? parent : '';
            out.push(file);
            if (out.length % 24 === 0) await new Promise(resolve => setTimeout(resolve, 0));
          }
          log('ZIP → ' + out.length + ' file');
        } catch (e) { log('Lỗi giải nén ' + f.name + ': ' + (e && e.message || e)); }
      } else out.push(f);
    }
    if (!out.length) { log('Không có file hợp lệ để nạp.'); return; }
    // Tự nhận Mod/Gốc theo nội dung: chỉ có Face/Head → Gốc; chỉ có Body/Hair → Mod
    let target = activeTab;
    if (out.some(f => /-(vb0|ib)=\w+\.txt$|^hash\.json$/i.test(f.name))) target = 'base';
    else if (out.some(f => /\.ini$/i.test(f.name))) target = 'mod';
    if (target === 'mod') { gimiVars = {}; gimiState = {}; gimiRestored = false; }
    if (target !== activeTab) { log('Tự nhận: đây là package ' + (target === 'mod' ? 'Mod' : 'Gốc') + ' → chuyển tab'); setTab(target); }
    // Cộng dồn (không ghi đè): nạp nhiều ZIP/file liên tiếp đều giữ lại
    if (target === 'mod') filesMod = mergeFiles(filesMod, out); else filesBase = mergeFiles(filesBase, out);
    updateCounts();
    log('Đã nạp ' + out.length + ' file vào ' + (target === 'mod' ? 'Mod' : 'Gốc'));
    await analyzePackage([...filesMod, ...filesBase]);
    await build({ keepLog: true });
    await saveStore();
  }

  function mergeFiles(list, add) {
    const m = new Map();
    for (const f of list) m.set((f._variant || '') + '/' + (f._zipPath || f.name), f);
    for (const f of add) m.set((f._variant || '') + '/' + (f._zipPath || f.name), f);
    return [...m.values()];
  }

  // ---- Lưu lần nạp trước (IndexedDB) để mở lại không phải chọn file nữa ----
  function idb() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('migoto-store', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
  }
  async function idbOp(mode, fn) {
    const db = await idb();
    return new Promise((res, rej) => {
      const tx = db.transaction('kv', mode), st = tx.objectStore('kv'), rq = fn(st);
      tx.oncomplete = () => { db.close(); res(rq && rq.result); }; tx.onerror = () => { db.close(); rej(tx.error); };
    });
  }
  const pack = list => list.map(f => ({ name: f.name, variant: f._variant || '', zip: f._zipPath || '', blob: f }));
  const unpack = arr => (arr || []).map(o => {
    const f = new File([o.blob], o.name, { type: o.blob.type || 'application/octet-stream' });
    f._variant = o.variant; f._zipPath = o.zip; return f;
  });
  async function saveStore() {
    try {
      await idbOp('readwrite', st => { st.put(pack(filesMod), 'mod'); return st.put(pack(filesBase), 'base'); });
    } catch (e) { log('Không lưu được bộ nhớ: ' + (e && e.message || e)); }
  }
  async function restoreStore() {
    try {
      const m = await idbOp('readonly', st => st.get('mod')), b = await idbOp('readonly', st => st.get('base'));
      if (!(m && m.length) && !(b && b.length)) return false;
      filesMod = unpack(m); filesBase = unpack(b);
      updateCounts();
      log('Khôi phục lần nạp trước: Mod ' + filesMod.length + ' · Gốc ' + filesBase.length + ' file');
      return true;
    } catch (e) { return false; }
  }
  async function clearTab() {
    if (activeTab === 'mod') filesMod = []; else filesBase = [];
    texCache = new WeakMap();
    updateCounts(); await saveStore();
    log('Đã xoá ' + (activeTab === 'mod' ? 'Mod' : 'Gốc'));
    if (filesMod.length || filesBase.length) await build({ keepLog: true });
    else {
      if (modelRoot) { scene.remove(modelRoot); modelRoot = null; }
      $('#mg-stats').textContent = 'Chưa có dữ liệu.';
    }
  }

  // ---- DDS (same as v41) ----
  const DDS_MAGIC = 0x20534444, DDPF_FOURCC = 0x4, DDPF_RGB = 0x40, DDPF_ALPHAPIXELS = 0x1;
  const FOURCC_DXT1 = 0x31545844, FOURCC_DXT5 = 0x35545844, FOURCC_DX10 = 0x30315844;
  const DXGI_BC1 = 71, DXGI_BC3 = 77, DXGI_BC7 = 98, DXGI_BC7S = 99;

  function decodeDXT1Block(block, out, outX, outY, width) {
    const c0 = block[0] | (block[1] << 8), c1 = block[2] | (block[3] << 8);
    const colors = new Uint8Array(16);
    const r0 = ((c0 >> 11) & 31) * 255 / 31 | 0, g0 = ((c0 >> 5) & 63) * 255 / 63 | 0, b0 = (c0 & 31) * 255 / 31 | 0;
    const r1 = ((c1 >> 11) & 31) * 255 / 31 | 0, g1 = ((c1 >> 5) & 63) * 255 / 63 | 0, b1 = (c1 & 31) * 255 / 31 | 0;
    colors[0] = r0; colors[1] = g0; colors[2] = b0; colors[3] = 255;
    colors[4] = r1; colors[5] = g1; colors[6] = b1; colors[7] = 255;
    if (c0 > c1) {
      colors[8] = (2 * r0 + r1) / 3 | 0; colors[9] = (2 * g0 + g1) / 3 | 0; colors[10] = (2 * b0 + b1) / 3 | 0; colors[11] = 255;
      colors[12] = (r0 + 2 * r1) / 3 | 0; colors[13] = (g0 + 2 * g1) / 3 | 0; colors[14] = (b0 + 2 * b1) / 3 | 0; colors[15] = 255;
    } else {
      colors[8] = (r0 + r1) / 2 | 0; colors[9] = (g0 + g1) / 2 | 0; colors[10] = (b0 + b1) / 2 | 0; colors[11] = 255;
      colors[12] = 0; colors[13] = 0; colors[14] = 0; colors[15] = 0;
    }
    let bits = block[4] | (block[5] << 8) | (block[6] << 16) | (block[7] << 24);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const code = bits & 3; bits >>>= 2; const px = outX + x, py = outY + y; if (px >= width) continue;
      const o = (py * width + px) * 4;
      out[o] = colors[code * 4]; out[o + 1] = colors[code * 4 + 1]; out[o + 2] = colors[code * 4 + 2]; out[o + 3] = colors[code * 4 + 3];
    }
  }
  function decodeDXT5Block(block, out, outX, outY, width) {
    const a0 = block[0], a1 = block[1], alphas = new Uint8Array(8);
    alphas[0] = a0; alphas[1] = a1;
    if (a0 > a1) for (let i = 1; i <= 6; i++) alphas[i + 1] = ((7 - i) * a0 + i * a1) / 7 | 0;
    else { for (let i = 1; i <= 4; i++) alphas[i + 1] = ((5 - i) * a0 + i * a1) / 5 | 0; alphas[6] = 0; alphas[7] = 255; }
    let abits = 0n; for (let i = 0; i < 6; i++) abits |= BigInt(block[2 + i]) << BigInt(8 * i);
    const c0 = block[8] | (block[9] << 8), c1 = block[10] | (block[11] << 8);
    const colors = new Uint8Array(12);
    const r0 = ((c0 >> 11) & 31) * 255 / 31 | 0, g0 = ((c0 >> 5) & 63) * 255 / 63 | 0, b0 = (c0 & 31) * 255 / 31 | 0;
    const r1 = ((c1 >> 11) & 31) * 255 / 31 | 0, g1 = ((c1 >> 5) & 63) * 255 / 63 | 0, b1 = (c1 & 31) * 255 / 31 | 0;
    colors[0] = r0; colors[1] = g0; colors[2] = b0; colors[3] = r1; colors[4] = g1; colors[5] = b1;
    colors[6] = (2 * r0 + r1) / 3 | 0; colors[7] = (2 * g0 + g1) / 3 | 0; colors[8] = (2 * b0 + b1) / 3 | 0;
    colors[9] = (r0 + 2 * r1) / 3 | 0; colors[10] = (g0 + 2 * g1) / 3 | 0; colors[11] = (b0 + 2 * b1) / 3 | 0;
    let bits = block[12] | (block[13] << 8) | (block[14] << 16) | (block[15] << 24);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const code = bits & 3; bits >>>= 2; const aCode = Number(abits & 7n); abits >>= 3n;
      const px = outX + x, py = outY + y; if (px >= width) continue;
      const o = (py * width + px) * 4;
      out[o] = colors[code * 3]; out[o + 1] = colors[code * 3 + 1]; out[o + 2] = colors[code * 3 + 2]; out[o + 3] = alphas[aCode];
    }
  }


  // ---- BC7 via texture2ddecoder-wasm (CDN) ----
  let _bc7Mod = null, _bc7Loading = null;
  async function getBC7Decoder() {
    // Ưu tiên bộ giải mã JS nội bộ (bc7.js): chạy offline, không phụ thuộc CDN
    if (window.BC7) return { decode_bc7: async (data, w, h) => window.BC7.decodeBGRA(data, w, h) };
    if (_bc7Mod) return _bc7Mod;
    if (_bc7Loading) return _bc7Loading;
    _bc7Loading = (async () => {
      try {
        const mod = await import('https://cdn.jsdelivr.net/npm/texture2ddecoder-wasm@1.2.6/dist/index.mjs');
        await mod.initialize({
          wasmPath: 'https://cdn.jsdelivr.net/npm/texture2ddecoder-wasm@1.2.6/wasm/'
        });
        _bc7Mod = mod;
        log('BC7 decoder (WASM) sẵn sàng');
        return mod;
      } catch (e) {
        log('Không tải được BC7 WASM: ' + (e && e.message ? e.message : e));
        _bc7Loading = null;
        throw e;
      }
    })();
    return _bc7Loading;
  }

  async function decodeBC7ToRGBA(blockData, width, height) {
    const mod = await getBC7Decoder();
    // returns BGRA
    const bgra = await mod.decode_bc7(blockData, width, height);
    if (!bgra) return null;
    // BGRA -> RGBA
    const rgba = new Uint8Array(bgra.length);
    for (let i = 0; i < bgra.length; i += 4) {
      rgba[i] = bgra[i + 2];
      rgba[i + 1] = bgra[i + 1];
      rgba[i + 2] = bgra[i];
      rgba[i + 3] = bgra[i + 3];
    }
    return rgba;
  }

  async function loadDDSTexture(file) {
    const buf = await file.arrayBuffer();
    const dv = new DataView(buf);
    if (dv.byteLength < 128 || dv.getUint32(0, true) !== DDS_MAGIC) throw new Error('Không phải DDS: ' + file.name);
    const height = dv.getUint32(12, true), width = dv.getUint32(16, true);
    const pfFlags = dv.getUint32(80, true), fourCC = dv.getUint32(84, true);
    let format = null, dataOffset = 128, blockSize = 16;
    if (pfFlags & DDPF_FOURCC) {
      if (fourCC === FOURCC_DXT1) { format = 'dxt1'; blockSize = 8; }
      else if (fourCC === FOURCC_DXT5) { format = 'dxt5'; blockSize = 16; }
      else if (fourCC === FOURCC_DX10) {
        dataOffset = 148;
        const dxgi = dv.getUint32(128, true);
        if (dxgi === DXGI_BC1) { format = 'dxt1'; blockSize = 8; }
        else if (dxgi === DXGI_BC3) { format = 'dxt5'; blockSize = 16; }
        else if (dxgi === DXGI_BC7 || dxgi === DXGI_BC7S) { format = 'bc7'; blockSize = 16; }
        else throw new Error('DXGI ' + dxgi + ' chưa hỗ trợ');
      } else throw new Error('FourCC chưa hỗ trợ');
    } else if (pfFlags & DDPF_RGB) format = 'rgba';
    else throw new Error('Pixel format không hỗ trợ');
    // Giới hạn kích thước texture (ảnh 8192x4096 làm điện thoại đơ/hết RAM)
    const isMobile = /Android|iPhone|iPad|Mobi/i.test(navigator.userAgent);
    const MAX_TEX = isMobile ? 2048 : 4096;

    const f = Math.max(1, Math.ceil(Math.max(width, height) / MAX_TEX));
    const ow = Math.max(1, Math.floor(width / f)), oh = Math.max(1, Math.floor(height / f));
    let rgba;
    if (format === 'bc7') {
      // Giải mã theo dải 256px + thu nhỏ ngay → không cần cấp phát ảnh full-size
      const bw = Math.ceil(width / 4), bh = Math.ceil(height / 4);
      const blockData = new Uint8Array(buf, dataOffset, Math.min(bw * bh * 16, buf.byteLength - dataOffset));
      rgba = new Uint8Array(ow * oh * 4);
      const stripBlocks = f * Math.max(1, Math.floor(64 / f)); // bội của f
      try {
        for (let by0 = 0; by0 < bh; by0 += stripBlocks) {
          const rows = Math.min(stripBlocks, bh - by0), sh = rows * 4;
          const strip = blockData.subarray(by0 * bw * 16, (by0 + rows) * bw * 16);
          const bgra = await (await getBC7Decoder()).decode_bc7(strip, width, sh);
          if (!bgra) { log('BC7 decode null: ' + file.name); return null; }
          const y0 = by0 * 4 / f | 0, n = f * f;
          for (let oy = 0; oy < Math.floor(sh / f) && y0 + oy < oh; oy++) {
            for (let ox = 0; ox < ow; ox++) {
              let r = 0, g = 0, bl = 0, al = 0;
              for (let dy = 0; dy < f; dy++) {
                let o = ((oy * f + dy) * width + ox * f) * 4;
                for (let dx = 0; dx < f; dx++, o += 4) { bl += bgra[o]; g += bgra[o + 1]; r += bgra[o + 2]; al += bgra[o + 3]; }
              }
              const d = ((y0 + oy) * ow + ox) * 4;
              rgba[d] = r / n; rgba[d + 1] = g / n; rgba[d + 2] = bl / n; rgba[d + 3] = al / n;
            }
          }
        }
        log('DDS BC7 OK: ' + file.name + ' (' + width + '×' + height + (f > 1 ? ' → ' + ow + '×' + oh : '') + ')');
      } catch (e) {
        log('BC7 decode lỗi (' + file.name + '): ' + (e && e.message ? e.message : e));
        return null;
      }
    } else {
      const full = new Uint8Array(width * height * 4);
      if (format === 'rgba') {
        const bpp = (pfFlags & DDPF_ALPHAPIXELS) ? 4 : 3; let src = dataOffset;
        for (let i = 0; i < width * height; i++) {
          full[i * 4] = dv.getUint8(src); full[i * 4 + 1] = dv.getUint8(src + 1); full[i * 4 + 2] = dv.getUint8(src + 2);
          full[i * 4 + 3] = bpp === 4 ? dv.getUint8(src + 3) : 255; src += bpp;
        }
      } else {
        const blocksX = Math.max(1, Math.ceil(width / 4)), blocksY = Math.max(1, Math.ceil(height / 4));
        let src = dataOffset;
        for (let by = 0; by < blocksY; by++) for (let bx = 0; bx < blocksX; bx++) {
          const block = new Uint8Array(buf, src, blockSize); src += blockSize;
          if (format === 'dxt1') decodeDXT1Block(block, full, bx * 4, by * 4, width);
          else decodeDXT5Block(block, full, bx * 4, by * 4, width);
        }
      }
      if (f === 1) rgba = full;
      else {
        rgba = new Uint8Array(ow * oh * 4); const n = f * f;
        for (let oy = 0; oy < oh; oy++) for (let ox = 0; ox < ow; ox++) {
          const acc = [0, 0, 0, 0];
          for (let dy = 0; dy < f; dy++) { let o = ((oy * f + dy) * width + ox * f) * 4; for (let dx = 0; dx < f; dx++, o += 4) for (let c = 0; c < 4; c++) acc[c] += full[o + c]; }
          const d = (oy * ow + ox) * 4; for (let c = 0; c < 4; c++) rgba[d + c] = acc[c] / n;
        }
      }
    }
    const tex = new THREE.DataTexture(rgba, ow, oh, THREE.RGBAFormat);
    tex.needsUpdate = true; tex.flipY = false; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
    try { tex.encoding = THREE.sRGBEncoding; } catch (e) {}

    try { const maxA = (window.__vncRenderer && window.__vncRenderer.capabilities.getMaxAnisotropy()) || 8; tex.anisotropy = Math.min(16, maxA); } catch(e) { tex.anisotropy = 8; }

    log('DDS OK: ' + file.name + ' ' + ow + 'x' + oh + ' (' + format + ')');
    return tex;

  }

  async function loadTexture(file) {
    if (texCache.has(file)) return texCache.get(file);
    const t = await loadTexture0(file);
    texCache.set(file, t || false); // nhớ cả lần lỗi để bấm preset không giải mã lại
    return t;
  }

  async function loadTexture0(file) {
    if (/\.dds$/i.test(file.name)) {
      try { return await loadDDSTexture(file); } catch (e) { log('DDS lỗi: ' + e.message); return null; }
    }
    if (/\.(png|jpe?g|tga)$/i.test(file.name)) {
      const u = URL.createObjectURL(file); urls.push(u);
      return await new Promise(res => new THREE.TextureLoader().load(u, t => { t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; try { const maxA = (window.__vncRenderer && window.__vncRenderer.capabilities.getMaxAnisotropy()) || 8; t.anisotropy = Math.min(16, maxA); } catch(e) { t.anisotropy = 8; } res(t); }, undefined, () => res(null)));

    }
    return null;
  }

  function classifyPart(name) {
    const n = (name || '').toLowerCase();
    if (/face|head|脸|頭|头|瞳|eye|eyebrow|eyelash|mouth|tongue|tooth/.test(n)) return 'face';
    if (/hair|发|髮|髪|ponytail|twin/.test(n)) return 'hair';
    if (/body|dress|cloth|skirt|sleeve|靴|boot|leg|arm|胸|体|胴|服装|outfit|underwear|pant|bra|body/.test(n)) return 'body';
    return 'other';
  }
  function partStats(root) {
    const c = { face: 0, hair: 0, body: 0, other: 0, mod: 0, base: 0 };
    if (!root) return c;
    root.traverse(o => {
      if (!o.isMesh) return;
      const p = o.userData.part || 'other';
      c[p] = (c[p] || 0) + 1;
      if (o.userData.source === 'mod') c.mod++;
      if (o.userData.source === 'base') c.base++;
    });
    return c;
  }
  function pmxOpen() {
    try {
      if (typeof MS !== 'undefined' && MS && MS.length) {
        const m = MS[typeof AI === 'number' ? AI : 0];
        return !!(m && m.mesh && m.P && !m.P.fx);
      }
    } catch (e) {}
    return false;
  }
  function renderFaceGap(stats) {
    let box = document.getElementById('mg-facegap');
    if (!box) {
      box = document.createElement('div');
      box.id = 'mg-facegap';
      box.style.cssText = 'margin:8px 0;padding:10px;border-radius:10px;border:1px solid #f6c;background:#3a1830ee;font-size:13px;line-height:1.4';
      const host = document.getElementById('mg-stats');
      if (host) host.after(box);
    }
    const hasFace = stats.face > 0;
    const hasPmx = pmxOpen();
    const bigBody = !!(modelRoot && (() => { let n = 0; modelRoot.traverse(o => { if (o.isMesh && o.geometry && o.geometry.attributes.position) n = Math.max(n, o.geometry.attributes.position.count); }); return n > 20000; })());
    if (hasFace || bigBody) {
      box.style.borderColor = '#6c8';
      box.style.background = '#183a28ee';
      box.innerHTML = (hasFace
        ? ('<b>Face OK</b> — ' + stats.face + ' mesh mặt · tóc ' + stats.hair + ' · body ' + stats.body)
        : ('<b>Full body mesh</b> (HSR/XXMI) — đầu/mặt thường nằm trong body + Diffuse.dds. Body parts: ' + stats.body)) +
        '<br><span style="opacity:.85">Dùng menu icon để đổi đồ như in-game. Cần file .dds trong ZIP để có màu/face.</span>' +
        (hasPmx ? '<br><button type="button" id="mg-gap-apply" class="pri" style="margin-top:8px;min-height:40px">Áp lên PMX đang mở</button>' : '');
    } else {
      box.style.borderColor = '#f6c';
      box.style.background = '#3a1830ee';
      box.innerHTML = '<b>Thiếu mesh mặt tách</b> — body-only / chưa nạp Diffuse.' +
        '<div style="display:flex;flex-direction:column;gap:6px;margin-top:8px">' +
        '<button type="button" id="mg-gap-base" style="min-height:40px">Nạp dump Gốc (Face) nếu có</button>' +
        (hasPmx
          ? '<button type="button" id="mg-gap-apply" class="pri" style="min-height:40px">Áp body lên PMX → full</button>'
          : '<button type="button" id="mg-gap-pmx" style="min-height:40px">Mở PMX rồi Áp</button>') +
        '</div>';
    }
    const ba = document.getElementById('mg-gap-apply');
    if (ba) ba.onclick = () => applyToPMX(false);
    const bb = document.getElementById('mg-gap-base');
    if (bb) bb.onclick = () => { setTab('base'); log('Chọn tab Gốc (Face) → nạp ZIP/dump face+head+hair của nhân vật.'); };
    const bp = document.getElementById('mg-gap-pmx');
    if (bp) bp.onclick = () => { close(); if (typeof hint === 'function') hint('Mở PMX nhân vật (đủ mặt), rồi lại 3DM → Dựng → Áp vào PMX'); };
  }

  let gimiVars = {}, gimiKeys = [], gimiState = {}, gimiPresets = {}, gimiMenu = null, gimiRestored = false;
  async function build(opts) {
    opts = opts || {};
    if (buildBusy) return;
    buildBusy = true;
    try {
      if (!opts.keepLog) $('#mg-log').textContent = '';
      const vs = selectVariant(filesMod.map(f => ({ variant: f._variant || '', f })).filter(x => x.variant));
      const mod = filesMod.filter(f => !f._variant || f._variant === vs.sel);
      if (!gimiRestored) { gimiRestored = true; restorePersist(); }
      const m = await GIMI.assemble(mod, gimiVars);
      if (m && m.vars) Object.assign(gimiVars, m.vars);
      // gốc: bỏ phần mod đã thay (trùng hash IB)
      const base = await GIMI.assemble(filesBase, {}, m.hashes);
      m.warn.concat(base.warn).forEach(log);
      const all = [...m.parts.map(p => ({ ...p, src: 'mod' })), ...base.parts.map(p => ({ ...p, src: 'base' }))];
      if (!all.length && !m.menu) throw new Error('Không dựng được. Mod cần .ini + .buf + .ib; gốc cần dump -vb0=/-ib= .txt.');
      const root = new THREE.Group(), texCache = new Map();
      for (const p of all) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(p.pos, 3));
        geo.setAttribute('normal', new THREE.BufferAttribute(p.nrm, 3));
        if (p.uv) geo.setAttribute('uv', new THREE.BufferAttribute(p.uv, 2));
        geo.setIndex(new THREE.BufferAttribute(p.index, 1));
        // Nạp bộ texture theo material từ TextureOverride* trong .ini (Diffuse/Normal/Light/Glow...).
        const maps = p.maps || {};
        const texFor = async (f, role) => {
          if (!f) return null;
          if (!texCache.has(f)) texCache.set(f, await loadTexture(f));
          const tex = texCache.get(f) || null;
          // Color textures are sRGB; normal/light/specular data must remain linear.
          if (tex && role && role !== 'diffuse' && role !== 'emissive' && THREE.LinearEncoding !== undefined) tex.encoding = THREE.LinearEncoding;
          if (tex && (role === 'diffuse' || role === 'emissive') && THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
          return tex;
        };
        const map = await texFor(p.tex || maps.diffuse, 'diffuse');
        const normalMap = await texFor(maps.normal, 'normal');
        const lightMap = await texFor(maps.light, 'light');
        const emissiveMap = await texFor(maps.glow, 'emissive');
        // Shine/Glitter/Circle are XXMI shader masks, not standard roughness/alpha maps.
        // Keep their resource references instead of applying them to the wrong PBR channel.
        if (map) map.encoding = THREE.sRGBEncoding;
        if (emissiveMap) emissiveMap.encoding = THREE.sRGBEncoding;
        // LightMap trong XXMI là dữ liệu tuyến tính; UV2 của mesh dùng cùng UV0 khi dump không có UV thứ hai.
        if (geo.attributes.uv && !geo.attributes.uv2) geo.setAttribute('uv2', geo.attributes.uv);
        const material = new THREE.MeshStandardMaterial({
          map, normalMap, lightMap, lightMapIntensity: lightMap ? 0.55 : 1,
          emissiveMap, emissive: emissiveMap ? new THREE.Color(0xffffff) : new THREE.Color(0x000000),
          emissiveIntensity: emissiveMap ? 0.12 : 0,
          roughness: 0.72,
          metalness: 0.02, side: THREE.DoubleSide, envMapIntensity: 0.3
        });
        // Giữ các map đặc thù để có thể bổ sung shader Glitter/Circle chính xác hơn về sau.
        material.userData.modMaps = { glitter: maps.glitter || null, circle: maps.circle || null, shine: maps.shine || null };
        const mesh = new THREE.Mesh(geo, material);
        mesh.name = p.name; mesh.userData.part = classifyPart(p.name); mesh.userData.source = p.src; mesh.userData.hash = p.hash;
        root.add(mesh);
      }
      if (modelRoot) { scene.remove(modelRoot); modelRoot.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
      modelRoot = root; scene.add(root);
      /* Unified Model System – gắn 3DMigoto vào lớp thống nhất */
      try {
        if (window.UnifiedModel) {
          const char = (typeof charInfo === 'object' && charInfo) ? charInfo : null;
          modelRoot.userData.um = UnifiedModel.from3DMigoto(root, {
            name: (char && char.name) || '3DMigoto Model',
            character: char && char.id,
            game: char && char.game,
            isAdultHint: true
          });
          UnifiedModel.optimizeR18(modelRoot.userData.um);
          window.__vncLast3dmUM = modelRoot.userData.um;
        }
      } catch (ue) { console.warn('UnifiedModel from3DMigoto', ue); }
      if (root.children.length) {
      const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3());
      root.position.sub(box.getCenter(new THREE.Vector3()));
      const d = Math.max(size.x, size.y, size.z) || 1;
      camera.near = d / 1000; camera.far = d * 100; camera.updateProjectionMatrix();
      if (!opts.keepCam) { camera.position.set(0, d * 0.2, d * 2); camera.lookAt(0, 0, 0); }
      } else log('Mọi phần đang ẩn theo lựa chọn menu.');
      gimiKeys = m.keys; gimiPresets = m.presets || {}; gimiMenu = m.menu || null; renderIniMenu(); renderPartMenu();
      const st = partStats(root);
      $('#mg-stats').textContent = 'Mod: ' + m.parts.length + ' · Gốc: ' + base.parts.length +
        ' · face ' + st.face + ' · tóc ' + st.hair + ' · body ' + st.body;
      renderFaceGap(st);
      $('#mg-reset').disabled = $('#mg-export').disabled = $('#mg-apply').disabled = false;
      if (applied) applyToPMX(true);
      else if (st.face === 0 && pmxOpen()) log('Gợi ý: bấm «Áp body lên PMX» để thấy full face + body.');
    } catch (e) {
      $('#mg-stats').textContent = 'Lỗi: ' + (e && e.message || e);
      log('LỖI: ' + (e && e.message || e));
    } finally { buildBusy = false; }
  }

  function resetCamera() {
    if (!modelRoot) return;
    const b = new THREE.Box3().setFromObject(modelRoot);
    const s = b.getSize(new THREE.Vector3());
    const m = Math.max(s.x, s.y, s.z) || 1;
    camera.position.set(m * 1.8, m * 1.2, m * 2); camera.lookAt(0, 0, 0);
  }

  function exportGLB() {
    if (!modelRoot) return;
    const run = () => {
      if (!THREE.GLTFExporter) { log('Thiếu GLTFExporter'); return; }
      new THREE.GLTFExporter().parse(modelRoot, result => {
        const blob = new Blob([result], { type: 'model/gltf-binary' });
        const u = URL.createObjectURL(blob), a = document.createElement('a');
        a.href = u; a.download = '3dmigoto-merged.glb'; a.click();
        setTimeout(() => URL.revokeObjectURL(u), 3000);
      }, e => log('GLB lỗi: ' + e.message), { binary: true });
    };
    if (THREE.GLTFExporter) return run();
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/exporters/GLTFExporter.js';
    s.onload = run; s.onerror = () => log('Không tải GLTFExporter'); document.head.append(s);
  }

  function applyToPMX(silent) {
    if (!modelRoot) { log('Chưa dựng model'); return; }
    const bodyOnly = new THREE.Group();
    // Body + hair from mod overlay; face stays on PMX
    modelRoot.children.forEach(c => {
      const part = c.userData.part;
      if (part === 'body' || part === 'hair' || part === 'other') bodyOnly.add(c.clone(true));
    });
    if (!bodyOnly.children.length) {
      modelRoot.children.forEach(c => {
        if (c.userData.part !== 'face') bodyOnly.add(c.clone(true));
      });
    }
    if (!bodyOnly.children.length) {
      log('Không có mesh body/hair để áp.');
      return;
    }
    if (window.__vncApply3dmBody) {
      const ok = window.__vncApply3dmBody(bodyOnly);
      if (ok) { applied = true; log(silent === true ? 'Đã cập nhật overlay theo body-size.' : 'Full: face/xương/VMD từ PMX + body/outfit từ 3DM. Đổi đồ bằng menu 3DM rồi Áp lại nếu cần.'); }
      else log('Áp thất bại — hãy mở PMX gốc trước ở app chính.');
    } else {
      log('Bridge PMX chưa sẵn sàng. Tải lại trang (v8).');
    }
  }

  function addButton() {
    if ($('#b3dm')) return;
    const b = document.createElement('button');
    b.id = 'b3dm'; b.type = 'button'; b.textContent = '3DM';
    b.title = 'Ghép mod 3DMigoto + model gốc, áp lên PMX';
    const anchor = $('#badd');
    if (anchor) anchor.insertAdjacentElement('afterend', b);
    else ($('#top') || document.body).append(b);
    b.onclick = open;
  }

  window.__open3DMigoto = open;
  window.VNC3DMigotoImport = function(files) { activeTab = 'mod'; if (root && $('#mg-tab-mod')) { $('#mg-tab-mod').click(); } return ingest(files); };
  addButton();
})();
