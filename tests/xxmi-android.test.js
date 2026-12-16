const assert = require('assert');
const JSZip = require(process.env.JSZIP_PATH || 'jszip');
global.JSZip = JSZip;
const api = require('../xxmi-android.js');

(async () => {
  assert.strictEqual(api.catalog.length, 6);
  assert(api.catalog.some(x => x.id === 'WWMI' && x.repo === 'WWMI-Package'));
  const zip = new JSZip();
  zip.file('d3dx.ini', '[ResourceDiffuse]\nfilename = textures/body.dds\n[TextureOverrideBody]\nhash = abc\nhandling = skip\ndrawindexed = 12,0,0\n');
  zip.file('textures/body.dds', 'texture');
  zip.file('missing.ini', '[ResourceMissing]\nfilename = textures/not-found.dds\n');
  zip.file('ShaderFixes/test.txt', 'shader metadata');
  const buf = await zip.generateAsync({type:'nodebuffer'});
  buf.name = 'sample-wwmi-mod.zip';
  buf.size = buf.length;
  const report = await api.inspectZip(buf);
  assert.strictEqual(report.kind, 'Mod package 3DMigoto');
  assert.strictEqual(report.totalEntries, 4);
  assert.strictEqual(report.missingResources.length, 1);
  assert(report.iniFeatures.drawindexed >= 1);
  assert(report.details.some(x => x.includes('TextureOverride=1')));
  assert(report.warnings.some(x => x.includes('resource filename')));
  console.log('xxmi-android: catalog + ZIP/INI/resource inspection passed');
})().catch(e => { console.error(e); process.exit(1); });
