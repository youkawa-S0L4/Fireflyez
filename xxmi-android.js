/* XXMI Android Companion for Vân Nguyệt Các.
 * Real Android-side package inspection and hand-off to the existing 3DMigoto viewer.
 * Native Windows injection / game launching is intentionally not emulated.
 */
(function (global) {
  'use strict';
  const CATALOG = [
    {id:'GIMI', game:'Genshin Impact', owner:'SilentNightSound', repo:'GIMI-Package', url:'https://github.com/SilentNightSound/GIMI-Package', platform:'Windows native importer'},
    {id:'WWMI', game:'Wuthering Waves', owner:'SpectrumQT', repo:'WWMI-Package', url:'https://github.com/SpectrumQT/WWMI-Package', platform:'Windows native importer'},
    {id:'ZZMI', game:'Zenless Zone Zero', owner:'leotorrez', repo:'ZZMI-Package', url:'https://github.com/leotorrez/ZZMI-Package', platform:'Windows native importer'},
    {id:'SRMI', game:'Honkai: Star Rail', owner:'SpectrumQT', repo:'SRMI-Package', url:'https://github.com/SpectrumQT/SRMI-Package', platform:'Windows native importer'},
    {id:'HIMI', game:'Honkai Impact 3rd', owner:'leotorrez', repo:'HIMI-Package', url:'https://github.com/leotorrez/HIMI-Package', platform:'Windows native importer'},
    {id:'EFMI', game:'Arknights: Endfield', owner:'SpectrumQT', repo:'EFMI-Package', url:'https://github.com/SpectrumQT/EFMI-Package', platform:'Windows native importer'}
  ];
  const $ = (root, sel) => root.querySelector(sel);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ext = n => ((String(n).match(/\.([a-z0-9]+)$/i) || [,''])[1]).toLowerCase();
  let attached = false, selectedFile = null, lastReport = null;

  function attach(root) {
    if (!root || attached || !global.JSZip) return;
    const side = root.querySelector('.side');
    if (!side) return;
    attached = true;
    const panel = document.createElement('section');
    panel.className = 'xxmi-android';
    panel.innerHTML = `
<style>
#migoto .xxmi-android{border:1px solid #475569;background:#101827;border-radius:12px;padding:11px;margin:10px 0;color:#edf2ff}
#migoto .xxmi-android h3{font-size:14px;margin:0 0 7px;color:#e9ddff}
#migoto .xxmi-android .xxmi-sub{font-size:11px;line-height:1.5;color:#aebbd0;margin:4px 0 9px}
#migoto .xxmi-android .xxmi-actions{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
#migoto .xxmi-android button{min-height:40px}
#migoto .xxmi-android .xxmi-status{font-size:12px;padding:8px;border:1px solid #475569;border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere;margin:7px 0}
#migoto .xxmi-android .xxmi-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
#migoto .xxmi-android .xxmi-item{padding:7px;border:1px solid #39465d;border-radius:8px;min-width:0}
#migoto .xxmi-android .xxmi-item b{display:block;font-size:12px}
#migoto .xxmi-android .xxmi-item small{display:block;color:#aebbd0;font-size:10px;overflow-wrap:anywhere}
#migoto .xxmi-android .xxmi-report{font:11px/1.5 ui-monospace,monospace;white-space:pre-wrap;overflow:auto;max-height:250px;color:#d4deee}
#migoto .xxmi-android input[type=file]{display:none}
#migoto .xxmi-android a{color:#c7b7ff}
</style>
<h3>XXMI · Android Package Center</h3>
<div class="xxmi-sub">Quản lý package và phân tích mod 3DMigoto trên Android. Đây không phải runtime inject game: cài importer, hook D3D11 và chạy game vẫn cần Windows.</div>
<div class="xxmi-list" id="xxmi-catalog"></div>
<div class="xxmi-actions">
  <button class="primary" id="xxmi-pick">Chọn package ZIP</button>
  <button id="xxmi-scan" disabled>Phân tích package</button>
  <button id="xxmi-send" disabled>Nạp vào bộ dựng 3DM</button>
</div>
<input id="xxmi-file" type="file" accept=".zip,application/zip">
<div class="xxmi-status" id="xxmi-status">Chưa chọn package. Chọn ZIP mod hoặc dump để bắt đầu.</div>
<div class="xxmi-actions">
  <button id="xxmi-export" disabled>Xuất báo cáo JSON</button>
  <button id="xxmi-clear">Xóa lựa chọn</button>
</div>
<div class="xxmi-report" id="xxmi-report">Danh mục importer được lấy từ mã nguồn XXMI Launcher đã cung cấp. Các liên kết dẫn tới repository chính thức.</div>
<div class="xxmi-sub">Lưu ý: Android có thể kiểm kê, đọc INI và dựng các định dạng đã hỗ trợ trong Vân Nguyệt Các. Không thể thực hiện cài DLL Windows, cấu hình tiến trình game hoặc inject Direct3D 11.</div>`;
    const after = side.querySelector('.runtime-card');
    if (after) after.insertAdjacentElement('afterend', panel); else side.prepend(panel);

    const catalog = $('#xxmi-catalog', panel);
    catalog.innerHTML = CATALOG.map(x => `<div class="xxmi-item"><b>${esc(x.id)} · ${esc(x.game)}</b><small><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.owner+'/'+x.repo)}</a></small><small>${esc(x.platform)}</small></div>`).join('');
    const fileInput = $('#xxmi-file', panel), status = $('#xxmi-status', panel), reportBox = $('#xxmi-report', panel);
    const pick = $('#xxmi-pick', panel), scan = $('#xxmi-scan', panel), send = $('#xxmi-send', panel), exp = $('#xxmi-export', panel);
    pick.onclick = () => fileInput.click();
    fileInput.onchange = () => {
      selectedFile = fileInput.files && fileInput.files[0] || null;
      scan.disabled = !selectedFile; send.disabled = !selectedFile; exp.disabled = true;
      lastReport = null;
      status.textContent = selectedFile ? 'Đã chọn: '+selectedFile.name+' ('+(selectedFile.size/1048576).toFixed(2)+' MiB). Bấm Phân tích package.' : 'Chưa chọn package.';
      reportBox.textContent = 'Đang chờ phân tích.';
    };
    $('#xxmi-clear', panel).onclick = () => {
      selectedFile = null; lastReport = null; fileInput.value = '';
      scan.disabled = send.disabled = exp.disabled = true;
      status.textContent = 'Đã xóa lựa chọn.'; reportBox.textContent = 'Chưa có báo cáo.';
    };
    scan.onclick = async () => {
      if (!selectedFile) return;
      scan.disabled = true; status.textContent = 'Đang đọc ZIP và kiểm tra cấu trúc…';
      try {
        lastReport = await inspectZip(selectedFile);
        status.textContent = lastReport.summary;
        reportBox.textContent = lastReport.details.join('\n');
        exp.disabled = false;
      } catch (e) {
        status.textContent = 'Không thể phân tích ZIP: '+(e && e.message || e);
        reportBox.textContent = 'Hãy kiểm tra file ZIP có hợp lệ và không bị hỏng.';
      } finally { scan.disabled = !selectedFile; }
    };
    send.onclick = async () => {
      if (!selectedFile) return;
      if (typeof global.VNC3DMigotoImport !== 'function') {
        status.textContent = 'Bộ dựng 3DMigoto chưa sẵn sàng. Hãy tải lại ứng dụng.'; return;
      }
      send.disabled = true;
      status.textContent = 'Đang chuyển package vào tab Mod của bộ dựng 3DMigoto…';
      try {
        await global.VNC3DMigotoImport([selectedFile]);
        status.textContent = 'Đã chuyển package vào bộ dựng 3DMigoto. Tiếp tục bấm Tái dựng (ghép) trong khu vực Mod.';
      } catch (e) {
        status.textContent = 'Nạp package thất bại: '+(e && e.message || e);
      } finally { send.disabled = !selectedFile; }
    };
    exp.onclick = () => {
      if (!lastReport) return;
      const blob = new Blob([JSON.stringify(lastReport, null, 2)], {type:'application/json'});
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = 'xxmi-android-package-report.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
    };
  }

  async function inspectZip(file) {
    if (!global.JSZip) throw new Error('Thiếu JSZip');
    if (file.size > 512 * 1024 * 1024) throw new Error('ZIP vượt giới hạn 512 MiB để tránh cạn bộ nhớ điện thoại');
    const zip = await global.JSZip.loadAsync(file, {checkCRC32:false});
    const entries = Object.values(zip.files).filter(x => !x.dir);
    if (entries.length > 20000) throw new Error('ZIP có quá 20.000 mục');
    const total = entries.reduce((n,x)=>n+(Number(x._data && x._data.uncompressedSize)||0),0);
    if (total > 1536 * 1024 * 1024) throw new Error('Dung lượng giải nén ước tính vượt 1.5 GiB');
    const paths = entries.map(x=>x.name.replace(/\\/g,'/'));
    const pathSet = new Set(paths.map(x=>x.toLowerCase()));
    const counts = Object.create(null);
    for (const p of paths) { const e=ext(p)||'(không đuôi)'; counts[e]=(counts[e]||0)+1; }
    const iniFiles = entries.filter(x=>ext(x.name)==='ini');
    const features = Object.create(null), refs = [], warnings = [], iniSummaries=[];
    let drawIndexed=0, textureOverrides=0, shaderOverrides=0, commandLists=0, resourceCount=0;
    for (const entry of iniFiles) {
      const body = await entry.async('string');
      const lines = body.split(/\r?\n/);
      let sections=0, current='';
      for (const raw of lines) {
        const line=raw.trim();
        if (!line || line.startsWith(';') || line.startsWith('#')) continue;
        const h=line.match(/^\[([^\]]+)\]$/);
        if (h) {
          sections++; current=h[1].toLowerCase();
          if (current.startsWith('textureoverride')) textureOverrides++;
          if (current.startsWith('shaderoverride')) shaderOverrides++;
          if (current.startsWith('commandlist')) commandLists++;
          if (current.startsWith('resource')) resourceCount++;
          continue;
        }
        const kv=line.match(/^([^=]+?)\s*=\s*(.*)$/);
        if (kv) {
          const key=kv[1].trim().toLowerCase();
          features[key]=(features[key]||0)+1;
          if (key==='drawindexed') drawIndexed++;
          if (key==='filename' && current.startsWith('resource')) {
            const val=kv[2].trim().replace(/^["']|["']$/g,'').replace(/\\/g,'/');
            if (val && !/^(https?:|[a-z]:\/)/i.test(val)) refs.push({ini:entry.name,path:val});
          }
        }
      }
      iniSummaries.push({file:entry.name,lines:lines.length,sections});
    }
    const missing=[];
    for (const r of refs) {
      const base=r.path.split('/').pop().toLowerCase();
      const found=pathSet.has(r.path.toLowerCase()) || paths.some(p=>p.toLowerCase().endsWith('/'+r.path.toLowerCase())) || paths.some(p=>p.toLowerCase().endsWith('/'+base));
      if (!found) missing.push(r);
    }
    const hasD3dx=paths.some(p=>/^(|.*\/)d3dx\.ini$/i.test(p));
    const hasShaderFixes=paths.some(p=>/shaderfixes\//i.test(p));
    const hasModFolder=paths.some(p=>/(^|\/)mods\//i.test(p));
    const hasBuffers=!!(counts.buf||counts.ib||counts.vb||counts.fmt);
    const gameText=paths.join(' ').toLowerCase();
    const guessed=CATALOG.filter(x=>{
      const key=x.id.toLowerCase();
      return gameText.includes(key) || gameText.includes(x.game.toLowerCase().replace(/[^a-z0-9]/g,''));
    }).map(x=>x.id);
    let kind='Package 3DMigoto / chưa phân loại';
    if (hasD3dx || hasShaderFixes || hasModFolder) kind='Mod package 3DMigoto';
    else if (hasBuffers) kind='Dump / buffer package';
    else if (paths.some(p=>/\.dll$/i.test(p))) kind='Gói có DLL Windows (không chạy trên Android)';
    if (!entries.length) warnings.push('ZIP không có file.');
    if (!iniFiles.length) warnings.push('Không tìm thấy INI; chưa thể phân tích cấu hình 3DMigoto.');
    if (missing.length) warnings.push(missing.length+' resource filename có thể bị thiếu hoặc sai đường dẫn.');
    if (counts.dll) warnings.push('Có DLL native: Android không thể nạp DLL Windows.');
    if (counts.cso||counts.hlsl||counts.asm) warnings.push('Có shader artifact: Android viewer chỉ kiểm kê, không thực thi shader D3D11.');
    const details = [
      'TỆP: '+file.name,
      'LOẠI: '+kind,
      'SỐ FILE: '+entries.length+' · DUNG LƯỢNG GIẢI NÉN ƯỚC TÍNH: '+(total/1048576).toFixed(2)+' MiB',
      'NHẬN DIỆN: d3dx.ini='+hasD3dx+' · ShaderFixes='+hasShaderFixes+' · Mods/='+hasModFolder,
      'BUFFER: BUF='+ (counts.buf||0)+' · IB='+(counts.ib||0)+' · VB='+(counts.vb||0)+' · FMT='+(counts.fmt||0),
      'TEXTURE: DDS='+(counts.dds||0)+' · PNG='+(counts.png||0)+' · JPG='+(counts.jpg||0)+' · TGA='+(counts.tga||0),
      'INI: '+iniFiles.length+' · TextureOverride='+textureOverrides+' · ShaderOverride='+shaderOverrides+' · CommandList='+commandLists+' · Resource='+resourceCount+' · drawindexed='+drawIndexed,
      'IMPORTER GỢI Ý: '+(guessed.join(', ')||'Chưa xác định được từ tên file'),
      '',
      'INI FILES:'
    ];
    iniSummaries.forEach(x=>details.push('• '+x.file+' — '+x.lines+' dòng, '+x.sections+' section'));
    details.push('', 'RESOURCE KIỂM TRA: '+refs.length+' · KHÔNG TÌM THẤY: '+missing.length);
    missing.slice(0,100).forEach(x=>details.push('• '+x.ini+' → '+x.path));
    details.push('', 'CẢNH BÁO:');
    (warnings.length?warnings:['Không phát hiện cảnh báo cấu trúc cơ bản.']).forEach(x=>details.push('• '+x));
    details.push('', 'LƯU Ý: Kết quả là kiểm tra cấu trúc tĩnh. Một package có thể vẫn cần runtime/importer Windows hoặc format chưa được viewer hỗ trợ.');
    return {
      schema:'vnc-xxmi-android-report-v1', generatedAt:new Date().toISOString(),
      file:{name:file.name,size:file.size}, kind, totalEntries:entries.length, uncompressedBytes:total,
      counts, iniSummaries, iniFeatures:features, resourceReferences:refs, missingResources:missing,
      importerSuggestions:guessed, warnings, summary:kind+' · '+entries.length+' file · '+iniFiles.length+' INI · '+warnings.length+' cảnh báo',
      details
    };
  }
  global.VNCXXMIAndroid = Object.freeze({attach, catalog:CATALOG, inspectZip});
  if (typeof module!=='undefined' && module.exports) module.exports={catalog:CATALOG,inspectZip};
})(typeof window!=='undefined'?window:globalThis);
