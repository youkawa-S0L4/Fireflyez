const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
(async()=>{
  const store={'vnc-session-extra':JSON.stringify({pid:'a',items:{motion:{pid:'a',key:'m'}},view:[1,2,3,4,5,6]})};
  let tick;const applied=[];
  const c={localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},setInterval:f=>tick=f,document:{addEventListener(){}},
    MS:[{src:{pid:'a'}}],LAST:{},LIB:[{kind:'motion',pid:'a',key:'m'}],AUTO:true,NOPK:false,th:0,ph:0,ds:0,
    tg:{set(x,y,z){this.x=x}},hint(){},libApply:async e=>applied.push(e.key)};
  vm.runInNewContext(read('session.js'),c);
  tick();tick();await new Promise(setImmediate);
  assert.deepStrictEqual(applied,['m']);assert.strictEqual(c.ds,3);
  const G=require('../gimi.js');
  assert.strictEqual(G.evalCond('$a == 1 && $b != 2',{$a:1,$b:0}),true);
  const ini=G.parseIni('[TextureOverrideX]\nib = ResourceXIB\nif $s == 1\ndrawindexed = 3,0,0\nendif\n[ResourceXIB]\nfilename = X.ib');
  assert.strictEqual(G.run(ini,{$s:0}).draws.length,0);assert.strictEqual(G.run(ini,{$s:1}).draws.length,1);
  assert.deepStrictEqual(G.parseIni('[Constants]\nglobal $h = 0\n[KeyH]\ntype = toggle\n$h = 1').keys[0].vars.$h,[0,1]);
  assert(G.run(G.parseIni('[TextureOverrideY]\nhash = ab\nhandling = skip'),{}).hashes.has('ab'));
  const mk=(p,buf,txt)=>({name:p.split('/').pop(),_zipPath:p,text:async()=>txt,arrayBuffer:async()=>buf});
  const two=await G.assemble([mk('m/merged.ini',null,'[TextureOverrideZ]\nib = ResourceZIB\nvb0 = ResourceZPosition\n[ResourceZIB]\nfilename = .\\b\\z.ib\n[ResourceZPosition]\nstride = 40\nfilename = .\\b\\p.buf'),
    mk('m/a/z.ib',new ArrayBuffer(0)),mk('m/b/z.ib',new Uint32Array([0,1,2]).buffer),mk('m/b/p.buf',new ArrayBuffer(120))],{});
  assert.strictEqual(two.parts.length,1);
  console.log('session + gimi: đạt');
})().catch(e=>{console.error(e);process.exit(1)});
