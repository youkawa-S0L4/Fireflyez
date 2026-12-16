const fs=require('fs'),assert=require('assert');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
for(const token of ['function smoothTier()','function setSmooth(on,quiet)','navigator.deviceMemory','navigator.hardwareConcurrency','id=\'bsmooth\'','SET.smoothPrev','if(SMOOTH){if(ft>25','Tự chọn chất lượng theo RAM/CPU']) assert(html.includes(token),'missing smooth mode feature: '+token);
console.log('smooth mode smoke: passed');
