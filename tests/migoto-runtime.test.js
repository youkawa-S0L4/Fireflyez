const assert = require('assert');
const { analyze } = require('../migoto-runtime.js');
(async () => {
  const fake = (name, content='') => ({ name, size: content.length, text: async () => content });
  const result = await analyze([
    fake('d3dx.ini', '[Hunting]\nhunting=1\nanalyse_options=dump_vb txt'),
    fake('Position.buf'), fake('mesh.ib'), fake('vertex.vb'), fake('layout.fmt'),
    fake('albedo.dds'), fake('shader.hlsl')
  ], { userAgent: 'Mozilla/5.0 (Linux; Android 13)', webgl: true, wasm: true, worker: true, sharedArrayBuffer: false, webgpu: false });
  assert.match(result.headline, /Android/);
  assert.match(result.lines.join('\n'), /không thể hook Direct3D 11/);
  for (const ext of ['buf','ib','vb','fmt','dds']) assert.strictEqual(result.counts[ext], 1);
  assert(result.iniFeatures.includes('hunting'));
  assert(result.iniFeatures.includes('analyse_options'));
  console.log('migoto-runtime: 9 assertions passed');
})().catch(e => { console.error(e); process.exit(1); });
