// Kiểm tra khóa 18+: băm đúng, không lộ khóa dạng chữ, không có đường vòng bật ADULT.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const extras = fs.readFileSync(path.join(root, 'extras.js'), 'utf8');
let pass = 0, fail = 0;
const t = (n, c) => { if (c) pass++; else { fail++; console.log('FAIL', n); } };

const i = html.indexOf('const sha256='), j = html.indexOf('const K18=');
t('có khối sha256', i > 0 && j > i);
const sha256 = new Function(html.slice(i, j) + '; return sha256;')();
const m = html.match(/const K18='([0-9a-f]{64})'/);
t('có băm K18', !!m);
for (const s of ['', 'abc', 'x'.repeat(55), 'x'.repeat(56), 'x'.repeat(64), 'é'.repeat(70)])
  t('sha256 khớp crypto: ' + s.slice(0, 6), sha256(s) === crypto.createHash('sha256').update(s).digest('hex'));
t('khóa đúng mở được', m && sha256('vnc18:3667') === m[1]);
for (const w of ['', '0000', '1234', '3666', '36677', '3667 ']) t('khóa sai bị từ chối: "' + w + '"', m && sha256('vnc18:' + w) !== m[1]);
t('khóa không nằm dạng chữ trong mã nguồn', !/['"]3667['"]/.test(html) && !/['"]3667['"]/.test(extras));
t('b18 không còn confirm()', !/\$\('#b18'\)\.onclick=.*confirm\(/.test(html));
t('mọi đường bật 18+ qua setAdult', !/\bADULT\s*=\s*true/.test(html.replace(/function _setAdult\(a\)\{ADULT=a;/, '')));
t('enter(true) chỉ sau khi mở khóa', /#g18'\)\.onclick=\(\)=>setAdult\(true\)\.then/.test(html));
t('extras chờ mở khóa mới đóng cảnh báo', /setAdult\(true\)\)\.then\(ok => \{ if \(ok\) closeAdultWarn/.test(extras));
t('mở khóa được nhớ qua localStorage vnc_unl', /localStorage\.setItem\('vnc_unl'/.test(html) && /localStorage\.getItem\('vnc_unl'\)/.test(html));
t('không lưu khóa dạng chữ vào localStorage', !/localStorage[^;]*3667/.test(html) && !/SET\.k18\s*=/.test(html));
t('không còn alert()', !/[^.\w]alert\(/.test(html));
t('có đổi khóa trong app, cần khóa cũ', /function changeKey18\(\)\{if\(!UNL\)return;vnDlg\([\s\S]{0,220}validate:chk18/.test(html));
t('khóa tùy chỉnh chỉ lưu dạng băm', /SET\.k18h=sha256\('vnc18:'\+n\.value\)/.test(html) && !/SET\.k18=/.test(html));
t('có tự khóa lại và nút khóa ngay', /function relock18\(\)\{[^}]*UNL=false/.test(html) && /_alT=setTimeout\(relock18/.test(html));
t('khóa lại thì UNL=false, xóa nhớ, quay an toàn', /relock18\(\)\{clearTimeout\(_alT\);UNL=false;saveUnl\(false\)/.test(html) && /_setAdult\(false\)/.test(html));

console.log(`${pass} kiểm tra đạt, ${fail} lỗi`);
process.exit(fail ? 1 : 0);
