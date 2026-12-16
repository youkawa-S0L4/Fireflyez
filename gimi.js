/* Đọc mod 3DMigoto (GIMI/SRMI) theo .ini và ghép với dump gốc. Không đụng DOM, không eval. */
(function (g) {
'use strict';
const low = s => String(s).toLowerCase(), baseName = s => low(s).split(/[\\/]/).pop();
function parseIni(text) {
  const ini = { vars: {}, keys: [], res: {}, sec: {} }; let s = null;
  for (let l of text.split(/\r?\n/)) {
    l = l.trim(); if (!l || l[0] === ';') continue;
    const h = l.match(/^\[(.+)\]$/);
    if (h) { const k = low(h[1]); s = ini.sec[k] || (ini.sec[k] = { name: h[1], lines: [] }); continue; }
    if (s) s.lines.push(l);
  }
  for (const [n, sec] of Object.entries(ini.sec)) {
    const kv = {};
    for (const l of sec.lines) { const m = l.match(/^([^=]+?)\s*=\s*(.*)$/); if (m) kv[low(m[1])] = m[2]; }
    if (n.startsWith('resource')) ini.res[n] = { name: n.slice(8), file: kv.filename, format: kv.format || '', stride: +kv.stride || 0 };
    if (n === 'constants') for (const l of sec.lines) { if (/\bpersist\b/i.test(l)) { const pm = l.match(/(\$\w+)/); if (pm) (ini.persist = ini.persist || new Set()).add(low(pm[1])); } const m = l.match(/(\$\w+)(?:\s*=\s*(-?[\d.]+))?/); if (m) ini.vars[low(m[1])] = +(m[2] || 0); }
    if (n.startsWith('key')) {
      const vars = {};
      for (const k in kv) if (k[0] === '$') vars[k] = kv[k].split(',').map(Number);
      if (Object.keys(vars).length) ini.keys.push({ name: sec.name.slice(3) || sec.name, key: kv.key || '', vars });
    }
  }
  for (const k of ini.keys) for (const v in k.vars) if (k.vars[v].length === 1) k.vars[v] = [ini.vars[low(v)] || 0, k.vars[v][0]];
  if ('$active' in ini.vars) ini.vars.$active = 1;
  return ini;
}
// Biến dựng sẵn của 3DMigoto/XXMI: DRAW_TYPE=1 là kiểu vẽ thường (vb0 = Position.buf)
const BUILTIN = { draw_type: 1, true: 1, false: 0, time: 0, cursor_x: 0, cursor_y: 0, res_width: 1920, res_height: 1080 };
function evalExpr(src, vars) {
  const t = low(src).match(/\$[\w\\.]+|[a-z_]\w*|\d+(\.\d+)?|&&|\|\||[=!<>]=|[<>!()+\-*/%]/g) || []; let i = 0;
  const atom = () => { const x = t[i++]; if (x === '(') { const v = or(); i++; return v; } if (x && x[0] === '$') return vars[x] || 0; if (x === 'random') return Math.random(); if (x && /^[a-z_]/.test(x)) return BUILTIN[x] || 0; return +x || 0; };
  const un = () => { if (t[i] === '!') { i++; return +!un(); } if (t[i] === '-') { i++; return -un(); } return atom(); };
  const mul = () => { let a = un(); while (t[i] === '*' || t[i] === '/' || t[i] === '%') { const o = t[i++], b = un(); a = o === '*' ? a * b : o === '/' ? (b ? a / b : 0) : (b ? a % b : 0); } return a; };
  const add = () => { let a = mul(); while (t[i] === '+' || t[i] === '-') { const o = t[i++], b = mul(); a = o === '+' ? a + b : a - b; } return a; };
  const ops = { '==': (a, b) => a === b, '!=': (a, b) => a !== b, '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b };
  const cmp = () => { let a = add(); while (ops[t[i]]) { const f = ops[t[i++]]; a = +f(a, add()); } return a; };
  const and = () => { let a = cmp(); while (t[i] === '&&') { i++; const b = cmp(); a = +(a && b); } return a; };
  const or = () => { let a = and(); while (t[i] === '||') { i++; const b = and(); a = +(a || b); } return a; };
  return or();
}
const evalCond = (src, vars) => !!evalExpr(src, vars);
// Chạy một danh sách lệnh (nút bấm trong game): gán $biến = biểu thức, if/else, run = CommandList...
function exec(lines, vars, ini, depth) {
  const st = [], on = () => st.every(f => f.on); depth = depth || 0;
  for (const l of lines) {
    let m;
    if ((m = l.match(/^if\s+(.+)$/i))) { const v = on() && evalCond(m[1], vars); st.push({ on: v, done: v }); continue; }
    if ((m = l.match(/^(?:else\s+if|elif)\s+(.+)$/i))) { const f = st[st.length - 1]; if (f) { f.on = !f.done && evalCond(m[1], vars); f.done = f.done || f.on; } continue; }
    if (/^else$/i.test(l)) { const f = st[st.length - 1]; if (f) f.on = !f.done; continue; }
    if (/^endif$/i.test(l)) { st.pop(); continue; }
    if (!on()) continue;
    if ((m = l.match(/^(?:(?:global|persist|local|post)\s+)*(\$[\w\\.]+)\s*=\s*(.+)$/i))) { vars[low(m[1])] = evalExpr(m[2], vars); continue; }
    if ((m = l.match(/^run\s*=\s*(\w+)/i))) { const sc = ini.sec[low(m[1])]; if (sc && depth < 8) exec(sc.lines, vars, ini, depth + 1); }
  }
}
// Tách các khối if ... endif ở một cấp (chỉ lấy nhánh đầu; nhánh else bỏ qua)
function ifNodes(lines) {
  const out = []; let i = 0;
  while (i < lines.length) {
    const m = lines[i].match(/^if\s+(.+)$/i);
    if (!m) { i++; continue; }
    let d = 1, j = i + 1, fe = -1;
    for (; j < lines.length; j++) {
      const l = lines[j];
      if (/^if\s/i.test(l)) d++;
      else if (/^endif$/i.test(l)) { d--; if (!d) break; }
      else if (d === 1 && fe < 0 && /^(else|elif)\b/i.test(l)) fe = j;
    }
    const body = lines.slice(i + 1, fe >= 0 ? fe : j);
    out.push({ cond: m[1], lines: body, children: ifNodes(body) });
    i = j + 1;
  }
  return out;
}
const UI_VAR = /^\$(cm_|ui_|mouse|menu|is_dragging|activecharacter|press|x_|y_|dodge|final|button|makeuiunused|tmp\d*|temp\d*|save\d*|fr$|ms(_int)?$|cx(i)?$|cy(i)?$|seed$)/i;
function targets(lines, ini, depth, out) {
  out = out || new Set();
  for (const l of lines) {
    let m;
    if ((m = l.match(/^(?:(?:global|persist|local|post)\s+)*(\$[\w\\.]+)\s*=\s*(.+)$/i))) out.add(low(m[1]) + '\t' + (new RegExp('\\' + low(m[1]).replace(/\\/g, '\\\\') + '(?![\\w])', 'i').test(low(m[2])) ? 'c' : 's'));
    else if ((m = l.match(/^run\s*=\s*(\w+)/i)) && depth < 8 && ini.sec[low(m[1])]) targets(ini.sec[low(m[1])].lines, ini, depth + 1, out);
  }
  return out;
}
// Menu bấm chuột của mod (khung vẽ trong game): trả về danh sách nút bật/tắt + nút chức năng ở chân menu
function buildMenu(ini, cmpAll) {
  const cm = ini.sec.commandlistcheckmouse; if (!cm) return null;
  const buttons = [], footer = []; let order = 0;
  const directTargets = lines => {
    const out = new Set();
    for (const l of lines) {
      const m = l.match(/^(?:(?:global|persist|local|post)\s+)*(\$[\w\\.]+)\s*=/i);
      if (m && !UI_VAR.test(m[1])) out.add(low(m[1]));
    }
    return [...out];
  };
  const walk = nodes => {
    for (const node of nodes) {
      if (/cursor_y/i.test(node.cond)) {
        const isFoot = /footer/i.test(node.cond);
        const inner = node.children.filter(c => /cursor_x/i.test(c.cond));
        for (const n of (inner.length ? inner : [node])) {
          const click = n.children.find(c => /^\$mouse_clicked$/i.test(c.cond.trim()));
          if (!click) continue;
          const clickText = click.lines.join('\n');
          const em = (n.lines.join('\n') + '\n' + clickText).match(/DrawButtonEffect_(\d+)/i);
          const vars = directTargets(click.lines);
          const ux = n.cond.match(/\$CM_ActionUnit\s*\*\s*([\d.]+)/i);
          const item = { lines: click.lines, vars, cycle: true, order: ux ? +ux[1] : order++ };
          if ((!em && vars.length) || /run\s*=\s*CommandList(?:DrawRandomExtra|DrawButton_(?:Dress|Undress|Love\d+)|Save)/i.test(clickText)) {
            item.vars = [];
            footer.push(item); continue;
          }
          if (!vars.length || !em) continue;
          item.idx = +em[1];
          const sec = ini.sec['commandlistdrawbutton_' + item.idx];
          if (sec) for (const l of sec.lines) {
            const m = l.match(/^ps-t100\s*=\s*(?:ref\s+)?(\w+)/i), r = m && ini.res[low(m[1])];
            const f = r && r.file && baseName(r.file);
            if (f && !/^(button|push|selected|border|outlinebutton)\.png$/.test(f)) { item.icon = f; break; }
          }
          const vals = new Set(cmpAll[item.vars[0]] || []);
          vals.add(0);
          // XXMI menu: $ToggleMaxN = max index (0..N inclusive)
          const vmax = ini.vars['$togglemax' + (item.idx + 1)];
          if (vmax != null && vmax >= 0) for (let i = 0; i <= vmax; i++) vals.add(i);
          item.states = [...vals].sort((a, b) => a - b);
          buttons.push(item);
        }
      }
      if (node.children && node.children.length) walk(node.children);
    }
  };
  walk(ifNodes(cm.lines));
  if (!buttons.length && !footer.length) return null;
  buttons.sort((a, b) => (a.idx || 0) - (b.idx || 0));
  footer.sort((a, b) => a.order - b.order);
  const press = (it, vars) => {
    // Bảo đảm $ToggleMax* / hằng số Constants có trong vars (tránh bấm không đổi state)
    for (const k in ini.vars) if (!(k in vars)) vars[k] = ini.vars[k];
    exec(it.lines, vars, ini, 0);
  };
  const same = (it, vars) => { const c = Object.assign({}, vars); press(it, c); return it.vars.every(v => (c[v] || 0) === (vars[v] || 0)); };
  return { buttons, footer, press, same, persist: [...(ini.persist || [])] };
}
function run(ini, vars) {
  const draws = [], pos = [], uv = [], hashes = new Set(), cmp = {}, cmpAll = {}, texMap = {}, texMaps = {}, res = v => ini.res[low(v.replace(/^(ref|copy)\s+/i, '').trim())];
  for (const [n, sec] of Object.entries(ini.sec)) {
    if (!n.startsWith('textureoverride')) continue;
    const c = { label: sec.name.slice(15), first: 0 }; let drew = false;
    const exec = (lines, depth) => {
      const st = []; const on = () => st.every(f => f.on);
      for (const l of lines) {
        let m;
        if ((m = l.match(/^(?:if|else\s+if|elif)\s+(.+)$/i))) for (const q of m[1].matchAll(/(\$[\w\\.]+)\s*==\s*(-?\d+)/g)) (cmp[low(q[1])] = cmp[low(q[1])] || new Set()).add(+q[2]);
        if ((m = l.match(/^(?:if|else\s+if|elif)\s+(.+)$/i))) for (const q of m[1].matchAll(/(\$[\w\\.]+)(?:\s*(?:==|!=|<=|>=|<|>)\s*(-?\d+))?/g)) (cmpAll[low(q[1])] = cmpAll[low(q[1])] || new Set()).add(q[2] != null ? +q[2] : 1);
        if ((m = l.match(/^if\s+(.+)$/i))) { const v = on() && evalCond(m[1], vars); st.push({ on: v, done: v }); continue; }
        if ((m = l.match(/^(?:else\s+if|elif)\s+(.+)$/i))) { const f = st[st.length - 1]; if (f) { f.on = !f.done && evalCond(m[1], vars); f.done = f.done || f.on; } continue; }
        if (/^else$/i.test(l)) { const f = st[st.length - 1]; if (f) f.on = !f.done; continue; }
        if (/^endif$/i.test(l)) { st.pop(); continue; }
        if (/^drawindexed\s*=/i.test(l)) drew = true;
        if (!on() || !(m = l.match(/^([^=]+?)\s*=\s*(.+)$/))) continue;
        const k = low(m[1]), v = m[2], r = res(v);
        if (k === 'hash') c.hash = low(v);
        else if (k === 'handling' && low(v) === 'skip') hashes.add(c.hash);
        else if (k === 'ib' && r) { c.ib = r; hashes.add(c.hash); }
        else if (k === 'vb0' && r) { c.vb0 = r; pos.push(r); }
        else if (k === 'vb1' && r) { if (/texcoord/i.test(r.name)) { c.vb1 = r; uv.push(r); } }
        else if (k === 'this' && r) {
          const roleMatch = c.label.match(/(diffuse|normalmap|lightmap|glittermap|shinemap|circlemap|glowmap)\d*$/i);
          if (roleMatch) {
            const role = ({ diffuse: 'diffuse', normalmap: 'normal', lightmap: 'light', glittermap: 'glitter', shinemap: 'shine', circlemap: 'circle', glowmap: 'glow' })[roleMatch[1].toLowerCase()];
            const stem = low(c.label.slice(0, roleMatch.index));
            (texMaps[stem] || (texMaps[stem] = {}))[role] = r;
            if (role === 'diffuse') texMap[stem] = r;
          }
        }
        else if (r && (/diffuse/.test(k) || (/^ps-t[01]$/.test(k) && /diffuse/i.test(r.name)))) c.tex = r;
        else if (k === 'run') { const s = ini.sec[low(v)]; if (s && depth < 8) exec(s.lines, depth + 1); }
        else if (k === 'drawindexed' && c.ib) { const [count, start, off] = v.split(',').map(Number); draws.push({ ...c, count: count || 0, start: start || 0, off: off || 0 }); }
      }
    };
    exec(sec.lines, 0);
    if (!drew && c.ib) draws.push({ ...c, count: 0, start: 0, off: 0 });
  }
  // Preset = biến được so sánh == với >= 2 giá trị khác nhau để chọn nhóm drawindexed
  const presets = {};
  for (const k in cmp) if (cmp[k].size >= 2 && /^\$(?!cm_|ui_|mouse|menu)/.test(k)) presets[k] = [...cmp[k]].sort((a, b) => a - b);
  return { draws, pos, uv, hashes, presets, cmpAll, texMap, texMaps };
}
const near = (list, ib, suffix) => list.filter(r => low(ib.name).startsWith(low(r.name).replace(suffix, ''))).sort((a, b) => b.name.length - a.name.length)[0];
function geometry(pb, ps, tb) {
  const n = Math.floor(pb.byteLength / ps), d = new DataView(pb), pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { pos[i * 3 + k] = d.getFloat32(i * ps + k * 4, true); nrm[i * 3 + k] = d.getFloat32(i * ps + 12 + k * 4, true); }
  let uv = null;
  if (tb) { const s = Math.floor(tb.byteLength / n), o = s === 12 || s === 20 ? 4 : 0, t = new DataView(tb); if (s >= 8) { uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) uv[i * 2 + k] = t.getFloat32(i * s + o + k * 4, true); } }
  return { n, pos, nrm, uv };
}
function dumpVB(text) {
  const P = [], N = [], T = [];
  for (const m of text.matchAll(/^vb\d\[(\d+)\]\+\d+ (POSITION|NORMAL|TEXCOORD):\s*(.+)$/gm)) {
    const i = +m[1], v = m[3].split(',').map(Number), [a, w] = m[2] === 'POSITION' ? [P, 3] : m[2] === 'NORMAL' ? [N, 3] : [T, 2];
    for (let k = 0; k < w; k++) a[i * w + k] = v[k];
  }
  const f = a => Float32Array.from(a, x => x || 0), n = P.length / 3;
  return { n, pos: f(P), nrm: f(N.length ? N : new Array(n * 3).fill(0)), uv: T.length ? f(T) : null };
}
async function assemble(files, vars, skip) {
  const byName = new Map(files.map(f => [baseName(f.name), f])), parts = [], keys = [], hashes = new Set(), warn = [], cache = new Map(), presets = {}, groups = new Map(); let menu = null, menuIni = null;
  const full = f => low(f._zipPath || f.name).replace(/\\/g, '/'), byPath = new Map(files.map(f => [full(f), f]));
  const find = (dir, name) => {
    const out = [];
    for (const s of (dir + low(name).replace(/\\/g, '/')).split('/')) if (s === '..') out.pop(); else if (s && s !== '.') out.push(s);
    return byPath.get(out.join('/')) || byName.get(baseName(name));
  };
  const diffs = files.filter(f => /diffuse\d*\.(dds|png|jpe?g)$/i.test(f.name));
  const common = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i; };
  // Tên texture không khớp hẳn (vd BodyADiffuse3.dds): lấy file Diffuse có tiền tố chung dài nhất với tên IB
  const texFor = stem => {
    const s = low(stem);
    for (const suf of ['diffuse.dds','diffuse3.dds','diffuse2.dds','diffuse1.dds','diffuse.png','diffuse.jpg']) {
      const hit = byName.get(s + suf); if (hit) return hit;
    }
    // IB "bodya" → texture "bodyadiffuse3.dds" / "bodynormaladiffuse3"
    const ranked = diffs.map(f => {
      const bn = baseName(f.name);
      return [common(bn, s), /diffuse/i.test(bn) ? 10 : 0, f];
    }).sort((a, b) => (b[0] + b[1]) - (a[0] + a[1]));
    return (ranked[0] && ranked[0][0] >= Math.min(6, s.length * 0.4)) ? ranked[0][2] : (ranked[0] && ranked[0][0] > 4 ? ranked[0][2] : null);
  };
  const anyDiffuse = () => diffs.slice().sort((a, b) => (b.size || 0) - (a.size || 0))[0] || null;
  const push = (name, geo, idx, tex) => {
    const index = Uint32Array.from(idx.filter(i => i < geo.n));
    if (index.length !== idx.length || index.length % 3) warn.push(name + ': chỉ số vượt số đỉnh');
    else if (index.length) parts.push({ name, ...geo, index, tex: tex || anyDiffuse() });
  };
  for (const f of files) {
    if (!/\.ini$/i.test(f.name) || /^disabled/i.test(baseName(f.name))) continue;
    const ini = parseIni(await f.text());
    for (const k in ini.vars) if (!(k in vars)) vars[k] = ini.vars[k];
    keys.push(...ini.keys);
    const dir = full(f).replace(/[^/]*$/, '');
    const file = r => r && r.file && find(dir, r.file), read = r => { const x = file(r); return x ? x.arrayBuffer() : null; };
    const r = run(ini, Object.assign({}, vars, { '$cm_apply_textures': 1 })); r.hashes.forEach(h => hashes.add(h));
    if (!menu) { menu = buildMenu(ini, r.cmpAll); if (menu) { menuIni = ini; } }
    for (const k in r.presets) presets[k] = r.presets[k];
    for (const d of r.draws) {
      if (skip && skip.has(d.hash)) continue;
      const p = d.vb0 || near(r.pos, d.ib, /position.*$/i), t = d.vb1 || near(r.uv, d.ib, /texcoord.*$/i);
      const P = file(p), T = file(t), ck = (P && full(P)) + '|' + (T && full(T));
      if (!cache.has(ck)) { const pb = await read(p); cache.set(ck, pb ? geometry(pb, p.stride || 40, await read(t)) : null); }
      const geo = cache.get(ck), ib = await read(d.ib);
      if (!geo || !ib) { warn.push(d.label + ': thiếu Position hoặc IB'); continue; }
      const all = /r16/i.test(d.ib.format) ? new Uint16Array(ib) : new Uint32Array(ib, 0, ib.byteLength >> 2);
      const cut = Array.from(d.count ? all.subarray(d.start, d.start + d.count) : all, i => i + d.off);
      const stem = low(d.ib.name).replace(/ib$/, ''), diff = file(d.tex) || file(r.texMap[stem]) || texFor(d.ib.name.replace(/ib$/i, ''));
      const maps = Object.assign({}, r.texMaps[stem] || {});
      if (!maps.diffuse && diff) maps.diffuse = diff;
      // Gộp các lệnh drawindexed cùng IB + bộ texture để giữ đúng material.
      const mapKey = Object.keys(maps).sort().map(k => k + ':' + (maps[k] && full(maps[k]))).join(',');
      const gk = d.label + '|' + ck + '|' + (diff && full(diff)) + '|' + mapKey;
      if (!groups.has(gk)) groups.set(gk, { label: d.label, geo, diff, maps, idx: [] });
      const grp = groups.get(gk); for (const i of cut) grp.idx.push(i);
    }
  }
  for (const g of groups.values()) { const before = parts.length; push(g.label, g.geo, g.idx, g.diff); if (parts.length > before) parts[parts.length - 1].maps = g.maps; }
  // dump gốc dạng txt: <Tên>-vb0=hash.txt và <Tên>-ib=hash.txt
  const vbs = files.filter(f => /-vb0=\w+\.txt$/i.test(f.name)).map(f => ({ f, stem: baseName(f.name).split('-vb0=')[0] }));
  for (const f of files) {
    const m = baseName(f.name).match(/^(.+)-ib=(\w+)\.txt$/);
    if (!m || (skip && skip.has(m[2]))) continue;
    const vb = vbs.filter(v => m[1].startsWith(v.stem)).sort((a, b) => b.stem.length - a.stem.length)[0];
    if (!vb) { warn.push(m[1] + ': thiếu vb0'); continue; }
    if (!cache.has(vb.stem)) cache.set(vb.stem, dumpVB(await vb.f.text()));
    const text = await f.text(), idx = [];
    for (const l of text.split(/\r?\n/)) if (/^\d+ \d+ \d+$/.test(l.trim())) idx.push(...l.trim().split(' ').map(Number));
    push(m[1], { ...cache.get(vb.stem), hash: m[2] }, idx, texFor(m[1]));
  }
  return { parts, keys, hashes, warn, presets, vars, menu };
}
g.GIMI = { parseIni, evalCond, evalExpr, exec, buildMenu, run, assemble };
if (typeof module !== 'undefined' && module.exports) module.exports = g.GIMI;
})(typeof window !== 'undefined' ? window : globalThis);
