/* Android-side 3DMigoto compatibility diagnostics.
 * This does NOT implement a D3D11 hook or load native Windows DLLs.
 * It reports what the browser can inspect and what requires a Windows host.
 */
(function (global) {
  'use strict';
  const text = v => String(v || '');
  const ext = name => (text(name).match(/\.([a-z0-9]+)$/i) || [,''])[1].toLowerCase();
  async function analyze(files, env) {
    env = env || {};
    files = Array.from(files || []);
    const names = files.map(f => text(f._zipPath || f.name));
    const counts = Object.create(null);
    let totalBytes = 0, iniCount = 0, iniLines = 0, iniFeatures = new Set();
    for (let i = 0; i < files.length; i++) {
      const f = files[i], e = ext(names[i]);
      counts[e] = (counts[e] || 0) + 1;
      totalBytes += Number(f.size || 0);
      if (e === 'ini' && typeof f.text === 'function') {
        iniCount++;
        let body = '';
        try { body = await f.text(); } catch (_) {}
        const lines = body.split(/\r?\n/);
        iniLines += lines.length;
        for (const line of lines) {
          const m = line.match(/^\s*([a-z_][a-z0-9_]*)\s*=/i);
          if (m) iniFeatures.add(m[1].toLowerCase());
        }
      }
    }
    const ua = text(env.userAgent);
    const android = /Android/i.test(ua);
    const nativeBridge = env.d3d11Bridge === true;
    const hasBuf = !!(counts.buf || counts.ib);
    const hasClassic = !!(counts.vb || counts.fmt);
    const hasDDS = !!counts.dds;
    const hasShader = !!(counts.cso || counts.hlsl || counts.asm);
    const lines = [];
    lines.push('NỀN TẢNG: ' + (android ? 'Android' : (/iPhone|iPad/i.test(ua) ? 'iOS' : 'Trình duyệt / thiết bị khác')));
    lines.push('WEBGL: ' + (env.webgl ? 'sẵn sàng' : 'chưa xác nhận') + ' · WASM: ' + (env.wasm ? 'có' : 'không'));
    lines.push('WEB WORKER: ' + (env.worker ? 'có' : 'không') + ' · SharedArrayBuffer: ' + (env.sharedArrayBuffer ? 'có' : 'không') + ' · WebGPU: ' + (env.webgpu ? 'có' : 'không'));
    lines.push('NATIVE D3D11 BRIDGE: ' + (nativeBridge ? 'được host cung cấp' : 'không có'));
    lines.push('');
    lines.push('GIỚI HẠN RUNTIME:');
    if (!nativeBridge) lines.push('• 3DMigoto native không thể hook Direct3D 11 từ PWA/WebView Android. DLL Windows không chạy trực tiếp trên Android.');
    else lines.push('• Có bridge native do host cung cấp; cần host tự xác thực API và quyền truy cập.');
    lines.push('• Ứng dụng hiện là bộ phân tích / xem dữ liệu dump, không phải runtime thay thế game hoặc proxy D3D11.');
    lines.push('');
    lines.push('PACKAGE ĐANG NẠP: ' + files.length + ' file · ' + (totalBytes / 1048576).toFixed(2) + ' MiB');
    lines.push('BUF: ' + (counts.buf || 0) + ' · IB: ' + (counts.ib || 0) + ' · VB: ' + (counts.vb || 0) + ' · FMT: ' + (counts.fmt || 0) + ' · DDS: ' + (counts.dds || 0));
    lines.push('INI: ' + iniCount + ' file / ' + iniLines + ' dòng · shader: ' + (hasShader ? 'có' : 'không thấy'));
    if (iniFeatures.size) lines.push('INI directives nhận diện: ' + [...iniFeatures].slice(0, 24).join(', '));
    if (hasBuf) lines.push('• Có buffer dump: bộ dựng hiện tại có thể xử lý một số cấu trúc HSR BUF/IB đã hỗ trợ.');
    if (hasClassic) lines.push('• Có VB/FMT classic: nhận diện được, nhưng parser dựng mesh classic chưa được tích hợp trong dự án.');
    if (hasDDS) lines.push('• Có DDS: giải mã phụ thuộc định dạng nén và decoder khả dụng.');
    if (hasShader) lines.push('• Có shader artifact: hiện chỉ kiểm kê, chưa thực thi hay biên dịch shader trong Android.');
    if (!files.length) lines.push('• Chưa có package; nạp file dump hoặc d3dx.ini để kiểm tra sâu hơn.');
    const headline = nativeBridge ? 'Có native bridge — cần xác minh host' : 'Chế độ Android: phân tích dump, không hook game';
    return { headline, lines, counts, iniFeatures: [...iniFeatures] };
  }
  global.VNCMigotoRuntime = Object.freeze({ analyze });
  if (typeof module !== 'undefined' && module.exports) module.exports = { analyze };
})(typeof window !== 'undefined' ? window : globalThis);
