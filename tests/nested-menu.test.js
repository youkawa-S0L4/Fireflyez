// Kiểm tra menu Comilarex/AhaSkin có điều kiện lồng theo ToggleMaxN.
const G = require('../gimi.js'), fs = require('fs'), assert = require('assert');
const ini = G.parseIni(fs.readFileSync(__dirname + '/fixtures/nested-menu.ini', 'utf8'));
const vars = Object.assign({}, ini.vars), r = G.run(ini, vars), m = G.buildMenu(ini, r.cmpAll);
assert.strictEqual(m.buttons.length, 2);
assert.deepStrictEqual(m.buttons.map(x => x.icon), ['dress.png', 'boots.png']);
assert.strictEqual(m.footer.length, 1, 'nút chỉ mở/đóng menu game phải bị ẩn');
m.press(m.buttons[0], vars); assert.strictEqual(vars.$swapvar_0, 1);
m.press(m.buttons[1], vars); assert.strictEqual(vars.$swapvar_1, 1);
m.press(m.footer[0], vars); assert.strictEqual(vars.$swapvar_0 + vars.$swapvar_1, 0);
console.log('nested-menu.test: đạt');
