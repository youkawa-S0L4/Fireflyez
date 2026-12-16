// Preset chọn bằng chuột trong game ($var == N) + [Constants] trùng + DRAW_TYPE
const G = require('../gimi.js'); const assert = require('assert');
const ini = `[Constants]
global persist $demo_preset = 1
[TextureOverrideXBody]
hash = aa
if DRAW_TYPE == 1
vb0 = ResourceXBodyPosition
endif
ib = ResourceXBodyAIB
if $demo_preset == 1
drawindexed = 3, 0, 0
endif
if $demo_preset == 2
drawindexed = 3, 3, 0
drawindexed = 3, 6, 0
endif
[Constants]
global $other = 0
[ResourceXBodyPosition]
stride = 40
filename = XBodyPosition.buf
[ResourceXBodyAIB]
format = DXGI_FORMAT_R32_UINT
filename = XBodyA.ib`;
const pos = new ArrayBuffer(40 * 4), ib = new Uint32Array([0, 1, 2, 1, 2, 3, 0, 2, 3]).buffer;
const mk = (n, buf, text) => ({ name: n, text: async () => text, arrayBuffer: async () => buf });
(async () => {
  const files = [mk('x.ini', null, ini), mk('XBodyPosition.buf', pos), mk('XBodyA.ib', ib)];
  const r = G.run(G.parseIni(ini), { '$demo_preset': 1 });
  assert.deepStrictEqual(r.presets, { '$demo_preset': [1, 2] });
  for (const [p, tris] of [[1, 1], [2, 2]]) {
    const m = await G.assemble(files, { '$demo_preset': p });
    assert.strictEqual(m.parts.length, 1); assert.strictEqual(m.parts[0].index.length / 3, tris);
  }
  const d = await G.assemble(files, {}); assert.strictEqual(d.parts[0].index.length / 3, 1, 'mặc định = giá trị trong [Constants]');
  console.log('preset.test: đạt');
})().catch(e => { console.error(e); process.exit(1); });
