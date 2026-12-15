/* 3DMigoto reconstruction viewer for Vân Nguyệt Các (v44).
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
  <strong>3DMigoto · v60 · Android Runtime / HSR / Genshin</strong>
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
      <span id="mg-drop-label">Chọn / thả package <b>Mod</b> (Body/Hair)</span><br>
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
    <div class="stat" id="mg-stats">Chưa có dữ liệu.\n\nHỗ trợ HSR + Genshin:\n• Nạp ZIP mod nude → tự nhận char + menu phím\n• Gợi ý link tải dump Gốc khớp\n• Tái dựng full màu → Áp vào PMX</div>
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
      ? 'Chọn / thả package <b>Mod</b> (Body/Hair)'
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
  function renderIniMenu() {
    const box = $('#mg-inimenu');
    if (!box) return;
    box.innerHTML = '';
    if (!iniMenu.length) { box.style.display = 'none'; return; }
    box.style.display = 'flex';
    const title = document.createElement('div');
    title.className = 'muted';
    title.style.width = '100%';
    title.textContent = 'Menu từ file .ini mod:';
    box.append(title);
    for (const item of iniMenu.slice(0, 24)) {
      const id = item.id;
      if (iniKeyState[id] === undefined) iniKeyState[id] = 0;
      const b = document.createElement('button');
      const lab = item.label + (item.key ? ' [' + item.key + ']' : '');
      b.textContent = lab + (iniKeyState[id] ? ' ✓' : '');
      b.classList.toggle('on', !!iniKeyState[id]);
      b.title = 'Toggle theo .ini: ' + id;
      b.onclick = () => {
        iniKeyState[id] = iniKeyState[id] ? 0 : 1;
        b.textContent = lab + (iniKeyState[id] ? ' ✓' : '');
        b.classList.toggle('on', !!iniKeyState[id]);
        // map known size keys
        if (/tit|breast|ngực|boob/i.test(id + item.label)) { tog.tits = iniKeyState[id]; updateToggleUI(); }
        if (/ass|hip|mông|butt/i.test(id + item.label)) { tog.ass = iniKeyState[id]; updateToggleUI(); }
        if (modelRoot) build({ keepCam: true }).then(() => { if (applied) applyToPMX(true); });
        log('Menu: ' + item.label + ' → ' + (iniKeyState[id] ? 'bật' : 'tắt'));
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
            if (/lightmap.*\.dds$/i.test(name)) continue; // không dùng, tiết kiệm RAM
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
    const hsrGroups = groupHSR(out);
    const classicFiles = out.filter(f => /\.(vb|fmt)$/i.test(f.name));
    if (!hsrGroups.length && classicFiles.length) {
      log('Phát hiện VB/FMT classic (' + classicFiles.length + ' file), nhưng bộ dựng hiện tại chỉ giải mã HSR Position/Blend/Texcoord.buf + IB. Gói classic cần parser FMT/VB riêng.');
    }
    const kinds = new Set(hsrGroups.map(x => x.part));
    let target = activeTab;
    if (kinds.has('face') && !kinds.has('body')) target = 'base';
    else if (kinds.has('body') && !kinds.has('face')) target = 'mod';
    if (target !== activeTab) { log('Tự nhận: đây là package ' + (target === 'mod' ? 'Mod' : 'Gốc') + ' → chuyển tab'); setTab(target); }
    // Cộng dồn (không ghi đè): nạp nhiều ZIP/file liên tiếp đều giữ lại
    if (target === 'mod') filesMod = mergeFiles(filesMod, out); else filesBase = mergeFiles(filesBase, out);
    updateCounts();
    log('Đã nạp ' + out.length + ' file vào ' + (target === 'mod' ? 'Mod' : 'Gốc'));
    await analyzePackage([...filesMod, ...filesBase]);
    await saveStore();
    await build({ keepLog: true });
  }

  function mergeFiles(list, add) {
    const m = new Map();
    for (const f of list) m.set((f._variant || '') + '/' + f.name, f);
    for (const f of add) m.set((f._variant || '') + '/' + f.name, f);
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
    if (t) texCache.set(file, t);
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
    const n = name.toLowerCase();
    if (/face|head|脸|頭|头|face/.test(n)) return 'face';
    if (/hair|发|髮|髪/.test(n)) return 'hair';
    if (/body|dress|cloth|body|体|胴|服装/.test(n)) return 'body';
    return 'other';
  }

  function groupHSR(fileList) {
    const groups = {};
    for (const f of fileList) {
      const n = f.name;
      let kind = null, key = null;
      if (/Position\.buf$/i.test(n)) { kind = 'pos'; key = n.replace(/Position\.buf$/i, ''); }
      else if (/Blend\.buf$/i.test(n)) { kind = 'blend'; key = n.replace(/Blend\.buf$/i, ''); }
      else if (/Texcoord\.buf$/i.test(n)) { kind = 'tex'; key = n.replace(/Texcoord\.buf$/i, ''); }
      else if (/\.ib$/i.test(n) && !/DISABLED/i.test(n)) {
        const m = n.match(/^(.+?)([A-Z]?)\.ib$/i);
        if (m) { kind = 'ib'; key = m[1]; f._sub = m[2] || ''; }
      }
      if (kind && key) {
        const gk = (f._variant || '') + '\u0000' + key;
        if (!groups[gk]) groups[gk] = { key, variant: f._variant || '', part: classifyPart(key), pos: null, blend: null, tex: null, ibs: [], source: null };
        if (kind === 'ib') groups[gk].ibs.push(f);
        else groups[gk][kind] = f;
      }
    }
    return Object.values(groups).filter(g => g.pos && g.ibs.length);
  }

  // Detect IB format (R16_UINT vs R32_UINT) and drop degenerate triangles.
  async function readIndices(ibuf, vcount, name) {
    const len = ibuf.byteLength;
    const scan = async (arr) => {
      let m = 0;
      for (let i = 0; i < arr.length; i += 60000) {
        const end = Math.min(arr.length, i + 60000);
        for (let j = i; j < end; j++) if (arr[j] > m) m = arr[j];
        if (end < arr.length) await new Promise(resolve => setTimeout(resolve, 0));
      }
      return m;
    };
    const copy = len - (len % 4);
    const a32 = (len >= 12 && len % 4 === 0) ? new Uint32Array(ibuf.slice(0, copy)) : null;
    const a16 = (len % 2 === 0) ? new Uint16Array(ibuf.slice(0, len)) : null;
    const max32 = a32 && a32.length % 3 === 0 ? await scan(a32) : Infinity;
    const max16 = a16 && a16.length % 3 === 0 ? await scan(a16) : Infinity;
    const ok32 = !!a32 && a32.length % 3 === 0 && max32 < vcount;
    const ok16 = !!a16 && a16.length % 3 === 0 && max16 < vcount;
    let arr = null, fmt = '';
    if (ok32 && ok16) {
      let oddZero = true;
      for (let i = 1; i < a16.length; i += 2) {
        if (a16[i] !== 0) { oddZero = false; break; }
        if (i % 60000 === 1) await new Promise(resolve => setTimeout(resolve, 0));
      }
      if (oddZero) { arr = a32; fmt = 'R32'; } else { arr = a16; fmt = 'R16'; }
    } else if (ok32) { arr = a32; fmt = 'R32'; }
    else if (ok16) { arr = a16; fmt = 'R16'; }
    else { log('IB ' + name + ' lệch (vcount=' + vcount + ') → bỏ'); return null; }
    const out = new Uint32Array(arr.length); let k = 0, bad = 0;
    for (let i = 0; i + 2 < arr.length; i += 3) {
      const x = arr[i], y = arr[i + 1], z = arr[i + 2];
      if (x === y || y === z || x === z) { bad++; continue; }
      out[k++] = x; out[k++] = y; out[k++] = z;
      if (i && i % 60000 === 0) await new Promise(resolve => setTimeout(resolve, 0));
    }
    log('IB ' + name + ' ' + fmt + ' · ' + (k / 3) + ' tri' + (bad ? ' (bỏ ' + bad + ' tam giác suy biến)' : ''));
    return out.subarray(0, k);
  }

  async function buildGroup(g, texFiles, tag) {
    const posBuf = await g.pos.arrayBuffer();
    const posStride = 40;
    if (posBuf.byteLength < posStride || posBuf.byteLength % posStride !== 0) {
      log('Position.buf sai kích thước/stride 40: ' + g.key + ' (' + posBuf.byteLength + ' byte)'); return [];
    }
    const vcount = posBuf.byteLength / posStride;
    const mobile = (typeof matchMedia === 'function' && matchMedia('(max-width: 800px)').matches) || /Android|iPhone|iPad/i.test(navigator.userAgent || '');
    const maxVerts = mobile ? 1800000 : 4500000;
    if (vcount < 3 || vcount > maxVerts) { log('Bỏ ' + g.key + ': ' + vcount.toLocaleString() + ' vertex vượt giới hạn an toàn ' + maxVerts.toLocaleString()); return []; }
    const pos = new Float32Array(vcount * 3), nrm = new Float32Array(vcount * 3);
    const pdv = new DataView(posBuf);
    // Chia nhỏ vòng lặp để trình duyệt có thời gian xử lý thao tác chạm và cập nhật giao diện.
    const chunk = mobile ? 18000 : 60000;
    for (let start = 0; start < vcount; start += chunk) {
      const end = Math.min(vcount, start + chunk);
      for (let i = start; i < end; i++) {
        const o = i * posStride, j = i * 3;
        const x = pdv.getFloat32(o, true), y = pdv.getFloat32(o + 4, true), z = pdv.getFloat32(o + 8, true);
        const nx = pdv.getFloat32(o + 12, true), ny = pdv.getFloat32(o + 16, true), nz = pdv.getFloat32(o + 20, true);
        if (!Number.isFinite(x + y + z + nx + ny + nz)) { log('Dữ liệu vertex không hợp lệ: ' + g.key); return []; }
        pos[j] = x; pos[j + 1] = y; pos[j + 2] = z;
        nrm[j] = nx; nrm[j + 1] = ny; nrm[j + 2] = nz;
      }
      if (end < vcount) await new Promise(resolve => setTimeout(resolve, 0));
    }
    let uvs = null;
    if (g.tex) {
      const tb = await g.tex.arrayBuffer();
      const tStride = Math.round(tb.byteLength / vcount);
      if (tStride >= 8 && tStride <= 32) {
        uvs = new Float32Array(vcount * 2);
        const tdv = new DataView(tb);
        let uvOff = (tStride === 12 || tStride === 20) ? 4 : (tStride === 8 ? 0 : Math.max(0, tStride - 8));
        for (let i = 0; i < vcount; i++) {
          const o = i * tStride + uvOff;
          if (o + 8 <= tb.byteLength) { uvs[i * 2] = tdv.getFloat32(o, true); uvs[i * 2 + 1] = tdv.getFloat32(o + 4, true); }
        }
      }
    }
    // Khớp texture thông minh (giống cách xem mod Genshin/HSR):
    // 1) cùng prefix/hash với component  2) Diffuse/Albedo  3) theo part  4) fallback bất kỳ diffuse trong package
    const matMap = await findBestTexture(g, texFiles);

    const meshes = [];
    for (const ibFile of g.ibs) {
      const ibuf = await ibFile.arrayBuffer();
      const indices = await readIndices(ibuf, vcount, ibFile.name);
      if (!indices) continue;
      const ic = indices.length;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      if (uvs) geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(new THREE.BufferAttribute(indices, 1));
      geo.computeBoundingSphere();
      if (geo.attributes.normal) { /* keep */ } else geo.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff, roughness: 0.85, metalness: 0.02,
        side: THREE.DoubleSide, map: matMap || null,
        transparent: !!(matMap && matMap.format === THREE.RGBAFormat),
        alphaTest: matMap ? 0.02 : 0
      });
      if (matMap && matMap.encoding !== undefined) { try { mat.map.encoding = THREE.sRGBEncoding; } catch (e) {} }
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = g.key + (ibFile._sub || '') + (tag ? '@' + tag : '');
      mesh.userData.part = g.part;
      mesh.userData.source = tag;
      meshes.push(mesh);
      log((tag || '') + ' ' + mesh.name + ' [' + g.part + '] ' + vcount + 'v ' + Math.floor(ic / 3) + 'tri' + (matMap ? ' +tex(' + (matMap.name || '?') + ')' : ' (chưa có texture)'));
    }
    return meshes;
  }

  // Tách token hữu ích từ tên file (hash, part, Diffuse...)
  function nameTokens(n) {
    return String(n || '').toLowerCase().replace(/\\/g, '/').split('/').pop()
      .replace(/\.(dds|png|jpe?g|tga|buf|ib)$/i, '')
      .split(/[_\-.\s]+/).filter(Boolean);
  }
  function pathPrefix(n) {
    const s = String(n || '').replace(/\\/g, '/');
    const i = s.lastIndexOf('/');
    return i >= 0 ? s.slice(0, i).toLowerCase() : '';
  }
  async function findBestTexture(g, texFiles) {
    if (!texFiles || !texFiles.length) return null;
    const key = (g.key || '').toLowerCase();
    const keyTok = nameTokens(g.key);
    const part = g.part || 'other';
    const scoreOne = (f) => {
      const n = f.name.toLowerCase();
      const base = n.replace(/\\/g, '/').split('/').pop();
      const tok = nameTokens(f.name);
      let s = 0;
      // cùng thư mục / variant
      if (f._variant && f._variant === g.variant) s += 8;
      if (pathPrefix(f.name) && pathPrefix(g.pos && g.pos.name) && pathPrefix(f.name) === pathPrefix(g.pos.name)) s += 12;
      // trùng hash/prefix component (thường 8+ hex)
      for (const t of keyTok) {
        if (t.length >= 6 && (base.includes(t) || tok.includes(t))) s += t.length >= 8 ? 25 : 12;
      }
      if (key && base.includes(key.slice(0, Math.min(12, key.length)))) s += 15;
      // ưu tiên Diffuse / Albedo / Color, tránh lightmap/normal
      if (/diffuse|albedo|basecolor|base_color|\bcol\b|color|d\.|ps-t0|diffuseMap/i.test(base) && !/light/i.test(base)) s += 30;
      if (/lightmap|light_map|\blm\b|shadow/i.test(base)) s -= 25;
      if (/normal|bump|specular|metal|rough|orm|ao\b/i.test(base)) s -= 20;
      // theo part
      if (part === 'body' && /body|dress|cloth|outfit|体|服装/i.test(base)) s += 10;
      if (part === 'hair' && /hair|发|髪|髪/i.test(base)) s += 10;
      if (part === 'face' && /face|head|脸|頭|头|skin/i.test(base)) s += 10;
      // định dạng ổn định
      if (/\.png|\.jpe?g/i.test(base)) s += 3;
      if (/\.dds/i.test(base)) s += 4;
      return s;
    };
    const ranked = texFiles.map(f => ({ f, s: scoreOne(f) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s);
    // nếu không ai > 0, vẫn thử lấy texture diffuse bất kỳ trong package (tránh model xám)
    let pick = ranked[0];
    if (!pick) {
      const anyDiff = texFiles.find(f => /diffuse|albedo|color/i.test(f.name) && !/light|normal|metal/i.test(f.name));
      if (anyDiff) pick = { f: anyDiff, s: 1 };
      else if (texFiles.length === 1) pick = { f: texFiles[0], s: 1 };
    }
    if (!pick) { log('Không khớp texture cho ' + g.key); return null; }
    const tex = await loadTexture(pick.f);
    if (tex) {
      try { tex.encoding = THREE.sRGBEncoding; tex.name = pick.f.name; } catch (e) {}
      log('Texture ' + g.key + ' ← ' + pick.f.name + ' (score ' + pick.s + ')');
    }
    return tex;
  }


  async function build(opts) {
    opts = opts || {};
    if (buildBusy) { log('Đang dựng model — bỏ qua yêu cầu trùng.'); return; }
    buildBusy = true;
    try {
      if (!filesMod.length && !filesBase.length) throw new Error('Chưa nạp file nào.');
      if (!opts.keepLog) $('#mg-log').textContent = '';
      log('Bắt đầu ghép…');
      if (modelRoot) {
        scene.remove(modelRoot);
        modelRoot.traverse(o => {
          if (o.geometry && o.geometry.dispose) o.geometry.dispose();
          if (o.material) {
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            mats.forEach(m => { if (m.dispose) m.dispose(); });
          }
        });
        modelRoot = null;
      }
      modelRoot = new THREE.Group();

      const vm = selectVariant(groupHSR(filesMod));
      const vb = selectVariant(groupHSR(filesBase));
      const groupsMod = vm.groups, groupsBase = vb.groups;
      const hasVar = vm.variants.length > 1;
      $('#mg-tits').disabled = $('#mg-ass').disabled = !hasVar;
      $('#mg-variant').textContent = hasVar
        ? 'Body-size: ' + vm.sel + ' (' + vm.variants.length + ' biến thể · swapvar=' + ((tog.tits ? 1 : 0) + (tog.ass ? 2 : 0)) + ')' : '';
      if (hasVar) log('Biến thể đang dùng: ' + vm.sel);
      groupsMod.forEach(g => g.source = 'mod');
      groupsBase.forEach(g => g.source = 'base');

      // Merge policy:
      // face → prefer base, else mod
      // body → prefer mod, else base
      // hair → prefer mod, else base
      // other → both
      const byPart = { face: [], body: [], hair: [], other: [] };
      for (const g of groupsBase) byPart[g.part] = byPart[g.part] || [], byPart[g.part].push(g);
      for (const g of groupsMod) byPart[g.part] = byPart[g.part] || [], byPart[g.part].push(g);

      const chosen = [];
      function pick(part, prefer) {
        const list = byPart[part] || [];
        const pref = list.filter(g => g.source === prefer);
        const alt = list.filter(g => g.source !== prefer);
        if (pref.length) chosen.push(...pref);
        else if (alt.length) chosen.push(...alt);
      }
      pick('face', 'base');
      pick('body', 'mod');
      pick('hair', 'mod');
      // other: take all unique keys, mod wins on conflict
      const otherKeys = new Set();
      for (const g of (byPart.other || [])) {
        if (otherKeys.has(g.key)) continue;
        const modG = (byPart.other || []).find(x => x.key === g.key && x.source === 'mod');
        chosen.push(modG || g);
        otherKeys.add(g.key);
      }

      if (!chosen.length) {
        // fallback: just build everything from mod then base
        chosen.push(...groupsMod, ...groupsBase);
      }

      log('Chọn ' + chosen.length + ' nhóm: ' + chosen.map(g => g.key + '(' + g.part + '/' + g.source + ')').join(', '));

      const allTex = [...filesMod, ...filesBase].filter(f => /\.(png|jpe?g|dds)$/i.test(f.name));
      let built = 0, totalVerts = 0, totalTris = 0;
      for (const g of chosen) {
        const texFiles = (g.source === 'mod' ? filesMod : filesBase).filter(f => /\.(png|jpe?g|dds)$/i.test(f.name));
        // also allow cross textures
        const tex = texFiles.length ? texFiles : allTex;
        const meshes = await buildGroup(g, tex, g.source);
        for (const mesh of meshes) {
          modelRoot.add(mesh);
          built++;
          const pos = mesh.geometry.getAttribute('position');
          const idx = mesh.geometry.getIndex();
          totalVerts += pos ? pos.count : 0;
          totalTris += idx ? Math.floor(idx.count / 3) : 0;
        }
      }

      if (!built) throw new Error('Không dựng được mesh. Cần Position.buf + .ib.');

      scene.add(modelRoot);
      const box = new THREE.Box3().setFromObject(modelRoot);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      modelRoot.position.sub(center);
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      if (!opts.keepCam) camera.position.set(maxDim * 1.8, maxDim * 1.2, maxDim * 2);
      camera.near = maxDim / 10000; camera.far = maxDim * 100; camera.updateProjectionMatrix();
      if (!opts.keepCam) camera.lookAt(0, 0, 0);

      const parts = {};
      modelRoot.children.forEach(c => { parts[c.userData.part] = (parts[c.userData.part] || 0) + 1; });
      $('#mg-stats').textContent =
        'Ghép thành công ' + built + ' mesh\n' +
        totalVerts.toLocaleString() + ' v · ' + totalTris.toLocaleString() + ' tri\n' +
        'Parts: ' + JSON.stringify(parts) + '\n' +
        (parts.face ? 'Có Face' : 'Chưa có Face (nạp thêm Gốc)') +
        (parts.body ? ' · Có Body' : ' · Chưa có Body');
      $('#mg-reset').disabled = false;
      $('#mg-export').disabled = false;
      $('#mg-apply').disabled = false;
      log('Hoàn tất ghép.');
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
      if (ok) { applied = true; log(silent === true ? 'Đã cập nhật overlay theo body-size.' : 'Đã áp Body+Hair 3DM lên PMX (overlay). Face + xương + VMD vẫn từ PMX gốc.'); }
      else log('Áp thất bại — hãy mở PMX gốc trước ở app chính.');
    } else {
      log('Bridge PMX chưa sẵn sàng. Tải lại trang (v44).');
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
  addButton();
})();
