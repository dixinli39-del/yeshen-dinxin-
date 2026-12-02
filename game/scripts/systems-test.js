/* 系统模块测试：设置 / 成就 / 面板 / 存档迁移 */
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.join(__dirname, '..');
const files = ['js/core.js','js/data.js','js/sprites.js','js/ui.js','js/systems.js','js/bridge.js','js/brood.js','js/menu.js',
  'js/realms/weave.js','js/realms/rhythm.js','js/realms/bughunt.js','js/realms/hexagram.js',
  'js/realms/danmaku.js','js/realms/alchemy.js','js/main.js'];
function makeCtx(){const n=()=>{};const g={addColorStop:n};return new Proxy({createLinearGradient:()=>g,createRadialGradient:()=>g,measureText:()=>({width:40})},{get(t,k){return k in t?t[k]:n;},set(t,k,v){t[k]=v;return true;}});}
const canvas={width:960,height:600,clientWidth:960,clientHeight:600,style:{},getContext:()=>makeCtx(),getBoundingClientRect:()=>({left:0,top:0,width:960,height:600}),addEventListener:()=>{},classList:{add(){},remove(){},contains(){return false;}}};
const store={};
const bodyCls={_s:new Set(),add(x){this._s.add(x);},remove(x){this._s.delete(x);},toggle(x,v){v?this._s.add(x):this._s.delete(x);},contains(x){return this._s.has(x);}};
const sb={console,localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v,removeItem:k=>delete store[k]},
  document:{readyState:'complete',body:{classList:bodyCls},getElementById:id=>id==='game'?canvas:null,addEventListener:()=>{},createElement:()=>({style:{},addEventListener(){}})},
  performance:{now:()=>Date.now()},devicePixelRatio:1,requestAnimationFrame:()=>0,addEventListener:()=>{},
  AudioContext:function(){return{currentTime:0,createOscillator:()=>({frequency:{setValueAtTime(){}},connect(){},start(){},stop(){}}),createGain:()=>({gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}),destination:{}};},
  Math,Date,JSON,parseInt,parseFloat,isNaN,Infinity,NaN,setTimeout:(f)=>0,setInterval:()=>0,clearTimeout:()=>{},clearInterval:()=>{}};
sb.window=sb;sb.global=sb;vm.createContext(sb);
files.forEach(f=>vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),sb,{filename:f}));

const NG=sb.NG;let pass=0,fail=0;
function ok(c,m){c?(pass++,console.log('  ✓',m)):(fail++,console.log('  ✗',m));}

// --- 设置 ---
ok(NG.settings && NG.settings.data,'设置模块存在');
const s0=NG.settings.data.sound;
NG.settings.toggle('sound');
ok(NG.settings.data.sound!==s0,'音效开关可切换');
ok(NG.audio.enabled===NG.settings.data.sound,'音效设置已应用到引擎');

// --- 存档迁移 ---
// 模拟旧版 v1 存档
store['nocturne_rune_v1']=JSON.stringify({cultivation:50,level:2,unlocked:['weave'],best:{weave:1},log:[]});
NG.save.load();
ok(NG.save.data.v===2,'旧存档迁移到 v2');
ok(NG.save.data.ach && typeof NG.save.data.ach==='object','迁移后补全 ach 字段');
ok(NG.save.data.best.weave===1,'迁移保留原有数据');

// --- 成就 ---
NG.save.data.best={weave:4,rhythm:1200,bughunt:150,danmaku:400,alchemy:3};
NG.save.data.level=5;
const newly=NG.achievements.check();
ok(newly.length>0,'成就检查发放了新成就');
ok(NG.achievements.isUnlocked('rhythm_1000'),'节奏大师成就已解锁');
ok(NG.achievements.isUnlocked('level_5'),'五重天成就已解锁');
ok(!NG.achievements.isUnlocked('level_10'),'未达成的成就保持锁定');

// --- 面板 ---
NG.panels.open('settings');
ok(NG.panels.isOpen(),'面板可打开');
ok(NG.systemsUpdate(0.016)===true,'面板打开时拦截场景更新');
NG.panels.close();
ok(!NG.panels.isOpen(),'面板可关闭');

// --- 重置存档 ---
NG.save.reset();
ok(NG.save.data.level===1 && NG.save.data.cultivation===0,'重置存档生效');

// --- 渲染不崩 ---
try{NG.panels.open('achievements');NG.systemsRender(makeCtx());NG.panels.close();ok(true,'面板渲染无异常');}catch(e){ok(false,'面板渲染异常:'+e.message);}

console.log(`\n结果：${pass} 通过 / ${fail} 失败`);
process.exit(fail===0?0:1);
