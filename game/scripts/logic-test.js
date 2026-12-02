/* 逻辑测试：模拟符文织阵完整战斗，验证伤害/击杀/通关结算 */
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.join(__dirname, '..');
const files = ['js/core.js','js/data.js','js/sprites.js','js/ui.js','js/systems.js','js/bridge.js','js/brood.js','js/menu.js',
  'js/realms/weave.js','js/realms/rhythm.js','js/realms/bughunt.js','js/realms/hexagram.js',
  'js/realms/danmaku.js','js/realms/alchemy.js','js/main.js'];
function makeCtx(){const n=()=>{};const g={addColorStop:n};return new Proxy({createLinearGradient:()=>g,createRadialGradient:()=>g,measureText:()=>({width:40})},{get(t,k){return k in t?t[k]:n;},set(t,k,v){t[k]=v;return true;}});}
const canvas={width:960,height:600,clientWidth:960,clientHeight:600,style:{},getContext:()=>makeCtx(),getBoundingClientRect:()=>({left:0,top:0,width:960,height:600}),addEventListener:()=>{},classList:{add(){},remove(){},contains(){return false;}}};
const store={};const sb={console,localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v,removeItem:k=>delete store[k]},document:{readyState:'complete',getElementById:id=>id==='game'?canvas:null,addEventListener:()=>{},createElement:()=>({style:{},addEventListener(){}})},performance:{now:()=>Date.now()},devicePixelRatio:1,requestAnimationFrame:()=>0,addEventListener:()=>{},AudioContext:function(){return{currentTime:0,createOscillator:()=>({frequency:{setValueAtTime(){}},connect(){},start(){},stop(){}}),createGain:()=>({gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}),destination:{}};},Math,Date,JSON,parseInt,parseFloat,isNaN,Infinity,NaN,setTimeout:(f,t)=>{return 0;},setInterval:(f,t)=>{return 0;},clearTimeout:()=>{},clearInterval:()=>{}};
sb.window=sb;sb.global=sb;vm.createContext(sb);
files.forEach(f=>vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),sb,{filename:f}));

const NG=sb.NG;let pass=0,fail=0;
function ok(c,m){c?(pass++,console.log('  ✓',m)):(fail++,console.log('  ✗',m));}

// 进入 weave 秘境 0
NG.scenes.go('weave',{realmIndex:0});
const W=NG.Weave;
ok(W.enemy && W.enemy.hp===30,'初始敌人空指针·蟊 hp=30');
ok(W.player.hp===100 && W.player.mp===10,'玩家初始 hp=100 mp=10');
ok(W.phase==='plan','初始为编排阶段');

// 编排 3 个斩（消耗 3 灵力）+ 执行
W.addRune('slash');W.addRune('slash');W.addRune('slash');
ok(W.sequence.length===3,'成功加入 3 个符文');
const hpBefore=W.enemy.hp;
W.execute();
ok(W.player.mp===7,'执行后灵力 10-3=7');
// 逐帧推进直到一轮结束
for(let i=0;i<600 && W.phase==='execute';i++) W.update(1/60);
ok(W.enemy.hp<hpBefore||W.enemyDead,'攻击造成伤害');
console.log('   敌人剩余血量:',W.enemy.hp,'| 玩家血量:',W.player.hp);

// 直接击杀验证结算：反复攻击直到通关或失败
let guard=0;
while(W.phase!=='win' && W.phase!=='lose' && guard++<300){
  if(W.phase==='plan'){
    if(W.player.hp<20) W.player.hp=W.player.maxHp; // 防玩家先死，聚焦验证击杀链路
    W.player.mp = W.player.maxMp;                    // 每轮补满灵力
    W.sequence = [];
    let cost=0;
    while(W.sequence.length<6 && cost+2<=W.player.maxMp){ W.addRune('burst'); cost+=2; }
    if(W.sequence.length===0) break;
    W.execute();
  }
  for(let i=0;i<600 && (W.phase==='execute');i++) W.update(1/60);
}
console.log('   最终阶段:',W.phase,'| 通关奖励:',W.rewardGain||'-');
ok(W.phase==='win'||W.phase==='lose','战斗能正常结束(win/lose)');
ok(W.resonance>=0,'共鸣计数正常');

console.log(`\n结果：${pass} 通过 / ${fail} 失败`);
process.exit(fail===0?0:1);
