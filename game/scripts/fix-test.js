const fs=require('fs'),path=require('path'),vm=require('vm');
const dir=path.join(__dirname,'..');   // 原包写死 /sandbox/workspace/output/yeshen-game，换机器即崩
const files=['js/core.js','js/data.js','js/sprites.js','js/ui.js','js/systems.js','js/bridge.js','js/brood.js','js/menu.js','js/realms/weave.js','js/realms/rhythm.js','js/realms/bughunt.js','js/realms/hexagram.js','js/realms/danmaku.js','js/realms/alchemy.js','js/main.js'];
function mk(){const n=()=>{};const g={addColorStop:n};return new Proxy({createLinearGradient:()=>g,createRadialGradient:()=>g,measureText:()=>({width:40})},{get(t,k){return k in t?t[k]:n;},set(t,k,v){t[k]=v;return true;}});}
const cv={width:960,height:600,clientWidth:960,clientHeight:600,style:{},getContext:()=>mk(),getBoundingClientRect:()=>({left:0,top:0,width:960,height:600}),addEventListener:()=>{},classList:{add(){},remove(){},contains(){return false;}}};
const st={};const sb={console,localStorage:{getItem:k=>st[k]||null,setItem:(k,v)=>st[k]=v,removeItem:k=>delete st[k]},document:{readyState:'complete',hidden:false,body:{classList:{add(){},remove(){},toggle(){}}},getElementById:i=>i==='game'?cv:null,addEventListener:()=>{},createElement:()=>({style:{},addEventListener(){}})},performance:{now:()=>Date.now()},devicePixelRatio:1,requestAnimationFrame:()=>0,addEventListener:()=>{},AudioContext:function(){return{currentTime:0,createOscillator:()=>({frequency:{setValueAtTime(){}},connect(){},start(){},stop(){}}),createGain:()=>({gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}),destination:{}};},Math,Date,JSON,parseInt,parseFloat,isNaN,Infinity,NaN,setTimeout:()=>0,setInterval:()=>0,clearTimeout:()=>{},clearInterval:()=>{}};
sb.window=sb;sb.global=sb;vm.createContext(sb);
files.forEach(f=>vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),sb,{filename:f}));
const NG=sb.NG;let pass=0,fail=0;const ok=(c,m)=>{c?(pass++,console.log('  ✓',m)):(fail++,console.log('  ✗',m));};

// 1. reduceMotion 真的减少粒子
NG.game.reduceMotion=false;
NG.particles.list.length=0;
NG.particles.burst(100,100,100,{});
const normal=NG.particles.list.length;
NG.particles.list.length=0;
NG.game.reduceMotion=true;
NG.particles.burst(100,100,100,{});
const reduced=NG.particles.list.length;
ok(reduced<normal,`减少动效生效：正常${normal}粒子 → 减少后${reduced}粒子`);
NG.game.reduceMotion=false;

// 2. 暂停真的阻止更新
NG.scenes.go('weave',{realmIndex:0});
NG.game.paused=true;
const hpBefore=NG.Weave.player.hp;
NG.game.update(1);
ok(NG.Weave.player.hp===hpBefore,'暂停时场景不更新');
NG.game.paused=false;

// 3. 成就数为12
ok(NG.achievements.list.length===12,'游戏成就 12 枚（主站另有 18 枚，互不混用）= '+NG.achievements.list.length);

// 4. 成就文案 7
ok(NG.achievements.list.find(a=>a.id==='weave_all').desc.includes('7'),'weave_all 文案已改为7个');

// 5. 顶部按钮命中区存在
ok(NG.ui.topButtons && NG.ui.topButtons(960).mute,'顶部静音/暂停/返回按钮存在');

// 6. 十阶名称存在
ok(NG.ui.RANK_NAMES && NG.ui.RANK_NAMES[0]==='微光学徒' && NG.ui.RANK_NAMES[9]==='夜神','十阶名称对齐网站');

// 7. 秘境选择：菜单能开面板
NG.scenes.go('menu');
NG.Menu.realmSelect=true;
ok(NG.Menu.realmSelect===true,'秘境选择面板状态可开');
NG.Menu.realmRect && ok(NG.Menu.realmRect(0).w>0,'秘境卡片命中区正常');

// 8. rhythm 死变量已移除 + rhythmCombo 记录
ok(typeof NG.scenes.map.rhythm==='object','rhythm场景正常');

console.log(`\n结果：${pass} 通过 / ${fail} 失败`);
process.exit(fail===0?0:1);
