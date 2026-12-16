// Menu bấm chuột kiểu Comilarex: nút bật/tắt, nút xoay vòng, nút chức năng ở chân menu, bỏ nút chỉ-UI
const G = require('../gimi.js'), assert = require('assert');
const ini = G.parseIni(`[Constants]
global persist $skirt = 1
global persist $hat = 0
global $cm_uipendingmode = -1
[TextureOverrideXA]
hash = aa
ib = ResourceXAIB
if $skirt == 1
drawindexed = 3, 0, 0
endif
if $skirt == 2
drawindexed = 3, 3, 0
endif
if $hat
drawindexed = 3, 6, 0
endif
[ResourceXAIB]
filename = a.ib
[ResourceButton_0]
filename = .\\Resources\\skirt.png
[ResourceButton_1]
filename = .\\Resources\\hat.png
[CommandListDrawButton_0]
ps-t100 = ResourceButton_0
[CommandListDrawButton_1]
ps-t100 = ResourceButton_1
[CommandListCheckMouse]
if cursor_y > 0 && cursor_y < 1
if cursor_x > 0 && cursor_x < 1
if $mouse_clicked
if $skirt >= 2
$skirt = 0
else
$skirt = $skirt + 1
endif
endif
run = CommandListDrawButtonEffect_0
endif
endif
if cursor_y > 0 && cursor_y < 1
if cursor_x > 1 && cursor_x < 2
if $mouse_clicked
$hat = 1 - $hat
endif
run = CommandListDrawButtonEffect_1
endif
endif
if cursor_y > $final_y_off + $CM_FooterY && cursor_y < 2
if cursor_x > $CM_ActionUnit * 0 && cursor_x < 1
if $mouse_clicked
$skirt = 0
$hat = 0
endif
endif
endif
if cursor_y > $final_y_off + $CM_FooterY && cursor_y < 2
if cursor_x > $CM_ActionUnit * 3 && cursor_x < 4
if $mouse_clicked
$cm_uipendingmode = 1
endif
endif
endif`);
const vars = Object.assign({}, ini.vars), r = G.run(ini, vars), m = G.buildMenu(ini, r.cmpAll);
assert.strictEqual(m.buttons.length, 2); assert.strictEqual(m.footer.length, 1, 'nút chỉ đổi UI bị ẩn');
assert.deepStrictEqual(m.buttons.map(b => b.icon), ['skirt.png', 'hat.png']);
assert.deepStrictEqual(m.buttons[0].states, [0, 1, 2]); assert.ok(m.buttons[0].cycle); assert.deepStrictEqual(m.buttons[1].states, [0, 1]);
m.press(m.buttons[0], vars); assert.strictEqual(vars.$skirt, 2); m.press(m.buttons[0], vars); assert.strictEqual(vars.$skirt, 0);
m.press(m.buttons[1], vars); assert.strictEqual(vars.$hat, 1);
m.press(m.footer[0], vars); assert.strictEqual(vars.$skirt + vars.$hat, 0);
assert.deepStrictEqual(m.persist.sort(), ['$hat', '$skirt']);
assert.strictEqual(G.evalExpr('(1+2)*3-4%3', {}), 8);
console.log('menu.test: đạt');
