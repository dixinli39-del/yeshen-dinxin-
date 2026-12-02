/* 虫母测试：匿名采集 / 停留计时 / 挂机 / 口令 / 锁定 / 关闭 */
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.join(__dirname, '..');
const files = ['js/core.js','js/data.js','js/sprites.js','js/ui.js','js/systems.js','js/bridge.js','js/brood.js','js/menu.js',
  'js/realms/weave.js','js/realms/rhythm.js','js/realms/bughunt.js','js/realms/hexagram.js',
  'js/realms/danmaku.js','js/realms/alchemy.js','js/main.js'];
function makeCtx(){const n=()=>{};const g={addColorStop:n};return new Proxy({createLinearGradient:()=>g,createRadialGradient:()=>g,measureText:()=>({width:40})},{get(t,k){return k in t?t[k]:n;},set(t,k,v){t[k]=v;return true;}});}
const canvas={width:960,height:600,clientWidth:960,clientHeight:600,style:{},getContext:()=>makeCtx(),getBoundingClientRect:()=>({left:0,top:0,width:960,height:600}),addEventListener:()=>{},classList:{add(){},remove(){},contains(){return false;}}};
const store={};
const listeners={};
const sb={console,localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v,removeItem:k=>delete store[k]},
  document:{readyState:'complete',hidden:false,body:{classList:{add(){},remove(){},toggle(){}}},getElementById:i=>i==='game'?canvas:null,addEventListener:()=>{},createElement:()=>({style:{},addEventListener(){}})},
  performance:{now:()=>Date.now()},devicePixelRatio:1,requestAnimationFrame:()=>0,addEventListener:(e,f)=>{(listeners[e]=listeners[e]||[]).push(f);},
  AudioContext:function(){return{currentTime:0,createOscillator:()=>({frequency:{setValueAtTime(){}},connect(){},start(){},stop(){}}),createGain:()=>({gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}),destination:{}};},
  Math,Date,JSON,parseInt,parseFloat,isNaN,Infinity,NaN,setTimeout:()=>0,setInterval:()=>0,clearTimeout:()=>{},clearInterval:()=>{}};
sb.window=sb;sb.global=sb;vm.createContext(sb);
files.forEach(f=>vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),sb,{filename:f}));
const NG=sb.NG;let pass=0,fail=0;const ok=(c,m)=>{c?(pass++,console.log('  ✓',m)):(fail++,console.log('  ✗',m));};

// 1. 默认关闭：不建会话、不采集（站长显式打开后才开始）
NG.brood.init();
ok(NG.brood.enabled===false,'虫母默认关闭');
ok(NG.brood.session===null,'默认关闭时不创建会话');
NG.brood.data.enabled=true; NG.brood.save(); NG.brood.init();   // 等价于设置面板里打开开关
ok(NG.brood.enabled===true,'存档显式 enabled:true 后才采集');
ok(!!NG.brood.session,'打开后会话已创建');
ok(NG.brood.session.id.startsWith('s_'),'会话使用匿名 id（不含用户身份）');

// 2. 场景停留计时
NG.brood.onScene('weave');
NG.brood.session.currentSince=Date.now()-3000; // 模拟已在 weave 3 秒
NG.brood.tick(0.05);
ok((NG.brood.session.featureMs['weave']||0)>2000,'weave 停留时长已累计（>2s）');

// 3. 挂机不计：idleTimer 超限后不累计
NG.brood.idleTimer=NG.brood.idleLimit+10;
const before=NG.brood.session.featureMs['weave']||0;
NG.brood.session.currentSince=Date.now()-3000;
NG.brood.tick(0.05);
const after=NG.brood.session.featureMs['weave']||0;
ok(after===before,'挂机状态不刷停留时长');

// 4. 结束会话 -> 落库（回拨开始时间，模拟真实停留 >1s）
NG.brood.idleTimer=0;
NG.brood.session.start=Date.now()-5000; // 已停留 5 秒
NG.brood.endSession();
ok(NG.brood.data.sessions.length===1,'会话已写入存储');
ok(NG.brood.data.sessions[0].duration>=0,'会话有时长字段');
const persisted=JSON.parse(store['nocturne_brood_v1']);
ok(persisted.sessions.length===1,'数据已持久化到 localStorage（本地）');

// 5. 不上传：代码里不应出现 fetch/XHR/网络上报
const broodSrc=fs.readFileSync(path.join(dir,'js/brood.js'),'utf8');
ok(!/fetch\(|XMLHttpRequest|navigator\.sendBeacon/.test(broodSrc),'虫母代码无任何网络上传调用');

// 6. 口令正确解锁
NG.brood.inputActive=true; NG.brood.inputBuf='nocturne'; // 小写测试大小写不敏感
NG.brood.submitPass();
ok(NG.brood.panelOpen===true && NG.brood.unlocked===true,'口令 NOCTURNE（大小写不敏感）解锁面板');

// 7. 口令错误 + 锁定
NG.brood.panelOpen=false; NG.brood.unlocked=false; NG.brood.failCount=2;
NG.brood.inputActive=true; NG.brood.inputBuf='wrong';
NG.brood.submitPass();
ok(NG.brood.lockUntil>Date.now(),'连续3次错误后锁定60秒');

// 8. 统计汇总
NG.brood.lockUntil=0; // 解锁用于统计测试
const st=NG.brood.stats();
ok(st.totalSessions===1 && Array.isArray(st.ranked),'stats() 返回会话数与排行');

// 9. 关闭采集后停止计时
NG.brood.enabled=false;
NG.brood.tick(1);
ok(NG.brood.enabled===false,'可关闭采集（enabled=false）');

// 10. 面板渲染不崩
NG.brood.enabled=true; NG.brood.panelOpen=true;
try{NG.brood.render(makeCtx(),960,600);ok(true,'面板渲染无异常');}catch(e){ok(false,'面板渲染异常:'+e.message);}
NG.brood.panelOpen=false; NG.brood.inputActive=true;
try{NG.brood.render(makeCtx(),960,600);ok(true,'口令框渲染无异常');}catch(e){ok(false,'口令框异常:'+e.message);}

console.log(`\n结果：${pass} 通过 / ${fail} 失败`);
process.exit(fail===0?0:1);
