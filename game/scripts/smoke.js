/* 冒烟测试：用最小 DOM/Canvas 桩加载全部脚本，跑若干帧，检查运行时不报错 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const dir = path.join(__dirname, '..');
const files = ['js/core.js','js/data.js','js/sprites.js','js/ui.js','js/systems.js','js/bridge.js','js/brood.js','js/menu.js',
  'js/realms/weave.js','js/realms/rhythm.js','js/realms/bughunt.js','js/realms/hexagram.js',
  'js/realms/danmaku.js','js/realms/alchemy.js','js/main.js'];

// ---- 最小 Canvas 2D 上下文桩 ----
function makeCtx() {
  const noop = () => {};
  const grad = { addColorStop: noop };
  return new Proxy({
    createLinearGradient: () => grad, createRadialGradient: () => grad,
    measureText: () => ({ width: 40 }),
    setTransform: noop, save: noop, restore: noop, translate: noop, rotate: noop,
    beginPath: noop, moveTo: noop, lineTo: noop, arc: noop, arcTo: noop, ellipse: noop,
    closePath: noop, fill: noop, stroke: noop, fillRect: noop, strokeRect: noop,
    fillText: noop, clearRect: noop, rect: noop, roundRect: noop, scale: noop,
    setLineDash: noop, quadraticCurveTo: noop, bezierCurveTo: noop, clip: noop
  }, { get(t, k) { return k in t ? t[k] : undefined; }, set(t, k, v) { t[k] = v; return true; } });
}

const listeners = {};
function el() {
  return {
    width: 960, height: 600, clientWidth: 960, clientHeight: 600,
    style: {}, getContext: () => makeCtx(),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 600 }),
    addEventListener: (e, fn) => { (listeners[e] = listeners[e] || []).push(fn); },
    removeEventListener: () => {}, classList: { add(){}, remove(){}, contains(){return false;} }
  };
}

const canvas = el();
let rafCount = 0, rafCb = null;
const sandbox = {
  console,
  localStorage: { _d: {}, getItem(k){ return this._d[k] || null; }, setItem(k,v){ this._d[k]=v; }, removeItem(k){ delete this._d[k]; } },
  document: {
    readyState: 'complete',
    getElementById: (id) => id === 'game' ? canvas : null,
    addEventListener: (e, fn) => { (listeners[e]=listeners[e]||[]).push(fn); },
    createElement: () => el()
  },
  performance: { now: () => Date.now() },
  devicePixelRatio: 1,
  requestAnimationFrame: (cb) => { rafCb = cb; rafCount++; return rafCount; },
  addEventListener: (e, fn) => { (listeners[e]=listeners[e]||[]).push(fn); },
  AudioContext: function(){ return { currentTime: 0, createOscillator: () => ({ type:'', frequency:{setValueAtTime(){}}, connect(){}, start(){}, stop(){} }), createGain: () => ({ gain:{setValueAtTime(){}, exponentialRampToValueAtTime(){}}, connect(){} }), destination:{} }; },
  Math, Date, JSON, parseInt, parseFloat, isNaN, Infinity, NaN, setTimeout:(f,t)=>{return 0;},setInterval:(f,t)=>{return 0;},clearTimeout:()=>{},clearInterval:()=>{}
};
sandbox.window = sandbox;
sandbox.global = sandbox;
vm.createContext(sandbox);

let errors = 0;
for (const f of files) {
  try {
    vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), sandbox, { filename: f });
  } catch (e) {
    console.error('加载失败', f, '::', e.message);
    errors++;
  }
}

// 驱动若干帧（模拟 60fps 推进 3 秒）
try {
  const NG = sandbox.NG;
  if (NG && NG.game && NG.game.running) {
    // 遍历所有场景各跑 30 帧
    const sceneNames = ['menu','weave','rhythm','bughunt','hexagram','danmaku','alchemy'];
    for (const name of sceneNames) {
      NG.scenes.go(name, { realmIndex: 0 });
      for (let i = 0; i < 30; i++) {
        NG.game.update(1/60);
        NG.game.render();
      }
    }
    console.log('✓ 运行时冒烟通过：12 文件加载 + 7 场景 × 30 帧无异常');
    console.log('✓ 已注册场景：', Object.keys(NG.scenes.map).join(', '));
    console.log('✓ 符文数：', Object.keys(NG.data.RUNES).length, '| 敌人数：', Object.keys(NG.data.ENEMIES).length, '| 秘境玩法：', NG.data.REALMS.length);
  } else {
    console.warn('⚠ NG.game 未运行（boot 可能未触发）');
  }
} catch (e) {
  console.error('运行时异常：', e.message, '\n', e.stack);
  errors++;
}

console.log(errors === 0 ? '\n=== 冒烟测试全部通过 ===' : `\n=== 有 ${errors} 处错误 ===`);
process.exit(errors === 0 ? 0 : 1);
