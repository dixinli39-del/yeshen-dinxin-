/* 数据打通测试：验证 bridge 双向合并、只增不减、主站探测 */
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.join(__dirname, '..');
const files = ['js/core.js','js/data.js','js/sprites.js','js/ui.js','js/systems.js','js/bridge.js','js/brood.js','js/menu.js',
  'js/realms/weave.js','js/realms/rhythm.js','js/realms/bughunt.js','js/realms/hexagram.js',
  'js/realms/danmaku.js','js/realms/alchemy.js','js/main.js'];
function makeCtx(){const n=()=>{};const g={addColorStop:n};return new Proxy({createLinearGradient:()=>g,createRadialGradient:()=>g,measureText:()=>({width:40})},{get(t,k){return k in t?t[k]:n;},set(t,k,v){t[k]=v;return true;}});}
const canvas={width:960,height:600,clientWidth:960,clientHeight:600,style:{},getContext:()=>makeCtx(),getBoundingClientRect:()=>({left:0,top:0,width:960,height:600}),addEventListener:()=>{},classList:{add(){},remove(){},contains(){return false;}}};
const store={};
const sb={console,localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v,removeItem:k=>delete store[k]},
  document:{readyState:'complete',hidden:false,body:{classList:{add(){},remove(){},toggle(){}}},getElementById:i=>i==='game'?canvas:null,addEventListener:()=>{},createElement:()=>({style:{},addEventListener(){}})},
  performance:{now:()=>Date.now()},devicePixelRatio:1,requestAnimationFrame:()=>0,addEventListener:()=>{},
  AudioContext:function(){return{currentTime:0,createOscillator:()=>({frequency:{setValueAtTime(){}},connect(){},start(){},stop(){}}),createGain:()=>({gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}),destination:{}};},
  Math,Date,JSON,parseInt,parseFloat,isNaN,Infinity,NaN,setTimeout:()=>0,setInterval:()=>0,clearTimeout:()=>{},clearInterval:()=>{}};
sb.window=sb;sb.global=sb;vm.createContext(sb);
files.forEach(f=>vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),sb,{filename:f}));

const NG=sb.NG;let pass=0,fail=0;const ok=(c,m)=>{c?(pass++,console.log('  ✓',m)):(fail++,console.log('  ✗',m));};

// --- 预置主站存档（模拟主站已玩过：等级5、xp300、徽章2）---
store['nocturne_v3']=JSON.stringify({level:5,xp:300,badges:['site_a','site_b']});

// --- 初始化桥接 ---
const shared=NG.bridge.init();
ok(NG.bridge.masterSource==='nocturne_v3','成功探测到主站存档 nocturne_v3');
ok(shared.level>=5,'主站等级5已并入共享（level='+shared.level+'）');
ok(shared.xp>=300,'主站修为300已并入共享（xp='+shared.xp+'）');
ok(shared.badges.site_a===true && shared.badges.site_b===true,'主站徽章已并入');

// --- 游戏进度写入共享 ---
NG.save.data.level=8;               // 游戏等级更高
NG.save.data.best={weave:7,rhythm:1200};
NG.save.data.ach={rhythm_1000:true,level_5:true};
NG.bridge.syncFromGame();
const s2=JSON.parse(store['nocturne_shared']);
ok(s2.level===8,'合并后等级取大值8（主站5 vs 游戏8）');
ok(s2.badges['game:rhythm_1000']===true,'游戏成就转成 game: 前缀徽章');
ok(s2.fromGame && s2.fromGame.cultivation>0,'游戏修为已进 fromGame 区');
ok(s2.badges.site_a===true,'合并后主站徽章仍在（未被覆盖）');

// --- 只增不减验证：主站低数据不应拉低 ---
store['nocturne_v3']=JSON.stringify({level:3,xp:50,badges:[]});
NG.bridge.init();
const s3=JSON.parse(store['nocturne_shared']);
ok(s3.level===8,'主站降到3不会拉低已合并的等级8');

// --- globalLevel / globalBadgeCount ---
ok(NG.bridge.globalLevel()===8,'globalLevel 返回 8');
ok(NG.bridge.globalBadgeCount()>=2,'globalBadgeCount 至少2');

// --- 游戏没进度时也能初始化（容错）---
store['nocturne_shared']=undefined;
delete store['nocturne_shared'];
let err=null;
try{ NG.bridge.init(); }catch(e){ err=e; }
ok(!err,'空共享状态也能安全初始化');

// --- 真实主站存档形状：键名 yeshen-profile-v2、xp + ach 数组、没有 level 字段 ---
Object.keys(store).forEach(k => { if (k !== 'nocturne_rune_v1') delete store[k]; });
store['yeshen-profile-v2'] = JSON.stringify({ xp: 1234, ach: ['first-run', 'streak-7'] });
const sR = NG.bridge.init();
ok(NG.bridge.masterSource === 'yeshen-profile-v2', '优先命中本站真实键 yeshen-profile-v2');
ok(sR.xp >= 1234, '主站 xp 并入共享（' + sR.xp + '）');
ok(sR.badges['first-run'] === true && sR.badges['streak-7'] === true, '主站 ach 数组按徽章并入（不再只认 badges）');
ok(sR.level === 8, '主站存档无 level 时不臆造等级，共享等级仍来自游戏 8（实际 ' + sR.level + '）');

// --- 修为量纲：fromGame.cultivation 用累计修为，不是 best 分数之和 ---
/* 清成「全新浏览器」的状态：_cache 是页面内缓存，跟着 init 走，
   不清的话前面 Lv.8 的累计值会一路 max 到后面，测不出真实写入。 */
function fresh() { Object.keys(store).forEach(k => delete store[k]); NG.bridge._cache = null; }
fresh();
NG.save.data = { cultivation: 49, level: 1, unlocked: ['weave'], best: { bughunt: 983 }, ach: {}, log: [] };
NG.bridge.syncFromGame();
const sG = JSON.parse(store['nocturne_shared']);
ok(sG.fromGame.cultivation === 49, '修为 49 就报 49，不把 983 分当修为（实际 ' + sG.fromGame.cultivation + '）');
ok(sG.fromGame.plays.bughunt === 983, 'best 分数留在 fromGame.plays 里（' + sG.fromGame.plays.bughunt + '）');
ok(NG.save.totalCultivation() === 49, 'Lv.1 时累计修为 = 余数');
NG.save.data = { cultivation: 10, level: 3, unlocked: ['weave'], best: {}, ach: {}, log: [] };
ok(NG.save.totalCultivation() === 10 + NG.save.need(1) + NG.save.need(2),
   '升级扣掉的修为会还原：Lv.3 余 10 = ' + NG.save.totalCultivation() + ' 累计');
NG.bridge.syncFromGame();
ok(JSON.parse(store['nocturne_shared']).fromGame.cultivation === NG.save.totalCultivation(),
   '游戏权威写入：累计修为进共享（' + JSON.parse(store['nocturne_shared']).fromGame.cultivation + '）');

// --- 旧版本把 best 分数和写进过契约（如 983），要能被修正回来 ---
store['nocturne_shared'] = JSON.stringify({ v: 1, xp: 0, level: 1, badges: {}, stats: {}, fromGame: { cultivation: 983, achievements: {}, plays: {} }, updatedAt: 0 });
NG.bridge._cache = null;
NG.save.data = { cultivation: 38, level: 2, unlocked: ['weave'], best: { bughunt: 990 }, ach: {}, log: [] };
NG.bridge.syncFromGame();
const fixed = JSON.parse(store['nocturne_shared']).fromGame.cultivation;
ok(fixed === 38 + NG.save.need(1), '旧数据里虚高的 983 被修正为真实累计 ' + fixed);
ok(JSON.parse(store['nocturne_shared']).fromGame.plays.bughunt === 990, 'plays 仍记录各玩法最高分');

// --- 结算即同步：save() 自己就该把进度并进共享契约，不等 5 秒定时器 ---
fresh();
NG.save.data = { cultivation: 0, level: 1, unlocked: ['weave'], best: {}, ach: {}, log: [] };
NG.bridge.syncFromGame();
const beforeSave = JSON.parse(store['nocturne_shared']).fromGame.cultivation;
NG.save.addCultivation(25);                       // 走玩法结算的同一条路
const afterSave = JSON.parse(store['nocturne_shared']).fromGame.cultivation;
ok(beforeSave === 0 && afterSave > beforeSave, 'addCultivation 后共享契约立刻更新（' + beforeSave + ' → ' + afterSave + '）');
ok(afterSave >= 25, '新增修为进入 fromGame.cultivation（' + afterSave + '）');

console.log(`\n结果：${pass} 通过 / ${fail} 失败`);
process.exit(fail===0?0:1);
