const assert = require('assert');
const fs = require('fs');
const path = require('path');
const GIMI = require('../gimi.js');
const zipRoot = process.env.AHASKIN1_DIR;
if (!zipRoot) {
  console.log('SKIP ahaskin1-materials.test.cjs (set AHASKIN1_DIR to extracted AhaSkin1 folder)');
  process.exit(0);
}
const iniPath = path.join(zipRoot, 'AhaSkin1.ini');
const ini = GIMI.parseIni(fs.readFileSync(iniPath, 'utf8'));
const result = GIMI.run(ini, Object.assign({}, ini.vars, { '$cm_apply_textures': 1 }));
const body = result.texMaps.ahaskin1normalbodya;
const skirtA = result.texMaps.ahaskin1skirtulta;
const skirtC = result.texMaps.ahaskin1skirtultc;
assert(body && body.diffuse && body.normal && body.light && body.glitter, 'Body A texture set incomplete');
assert(skirtA && skirtA.diffuse && skirtA.normal && skirtA.light && skirtA.shine, 'Skirt A texture set incomplete');
assert(skirtC && skirtC.circle && skirtC.glitter && skirtC.glow, 'Skirt C texture set incomplete');
assert(/Diffuse3\.dds$/i.test(body.diffuse.file));
assert(/NormalMap3\.dds$/i.test(body.normal.file));
assert(/LightMap3\.dds$/i.test(body.light.file));
console.log('PASS AhaSkin1 material map detection');
