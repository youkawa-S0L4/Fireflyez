/* Nhớ thêm motion, camera VMD, nhạc và góc máy của phiên trước (model đã do index.html tự mở lại). */
(function () {
  'use strict';
  const KEY = 'vnc-session-extra', KINDS = ['motion', 'cam', 'audio'];
  let pending = null, stable = 0, waited = 0, busy = false;
  try { pending = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
  const modelPid = () => (MS.length && MS[0].src && MS[0].src.pid) || null;
  function save() {
    if (pending || busy || !modelPid()) return;
    const d = { pid: modelPid(), items: {}, view: [th, ph, ds, tg.x, tg.y, tg.z] };
    for (const k of KINDS) if (LAST[k]) d.items[k] = { pid: LAST[k].pid, key: LAST[k].key };
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (_) {}
  }
  async function apply(d) {
    busy = true;
    for (const k of KINDS) {
      const s = d.items && d.items[k];
      const e = s && LIB.find(x => x.kind === k && x.pid === s.pid && x.key === s.key);
      if (e) try { await libApply(e); } catch (_) { hint('Không mở lại được: ' + e.name); }
    }
    const v = d.view;
    if (v && v.every(Number.isFinite)) { th = v[0]; ph = v[1]; ds = v[2]; tg.set(v[3], v[4], v[5]); }
    busy = false;
  }
  setInterval(() => {
    if (!pending) return save();
    const ready = AUTO && !NOPK && modelPid() === pending.pid;
    stable = ready ? stable + 1 : 0;
    if (stable >= 2) { const d = pending; pending = null; apply(d); }
    else if (++waited > 90 || (!NOPK && modelPid() && modelPid() !== pending.pid)) pending = null;
  }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
})();
