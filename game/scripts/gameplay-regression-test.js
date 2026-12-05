"use strict";
/* 游戏玩法与布局回归：暂停、六大场景输入、战斗状态、节奏判定与窄屏几何。 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const dir = path.join(__dirname, "..");
const files = [
  "js/core.js", "js/data.js", "js/sprites.js", "js/ui.js", "js/systems.js",
  "js/bridge.js", "js/brood.js", "js/menu.js",
  "js/realms/weave.js", "js/realms/rhythm.js", "js/realms/bughunt.js",
  "js/realms/hexagram.js", "js/realms/danmaku.js", "js/realms/alchemy.js",
  "js/main.js"
];

function makeCtx() {
  const noop = function () {};
  const gradient = { addColorStop: noop };
  return new Proxy({
    createLinearGradient: function () { return gradient; },
    createRadialGradient: function () { return gradient; },
    measureText: function () { return { width: 40 }; }
  }, {
    get: function (target, key) { return key in target ? target[key] : noop; },
    set: function (target, key, value) { target[key] = value; return true; }
  });
}

const listeners = {};
const timers = [];
const store = {};
const classList = {
  add: function () {}, remove: function () {}, toggle: function () {}, contains: function () { return false; }
};
const canvas = {
  width: 960, height: 600, clientWidth: 960, clientHeight: 600, style: {},
  getContext: makeCtx,
  getBoundingClientRect: function () { return { left: 0, top: 0, width: this.clientWidth, height: this.clientHeight }; },
  addEventListener: function (event, fn) { (listeners["canvas:" + event] = listeners["canvas:" + event] || []).push(fn); },
  removeEventListener: function () {}
};
const sandbox = {
  console: console,
  localStorage: {
    getItem: function (key) { return store[key] || null; },
    setItem: function (key, value) { store[key] = value; },
    removeItem: function (key) { delete store[key]; }
  },
  document: {
    readyState: "complete", hidden: false, body: { classList: classList },
    getElementById: function (id) { return id === "game" ? canvas : null; },
    addEventListener: function (event, fn) { (listeners["document:" + event] = listeners["document:" + event] || []).push(fn); },
    createElement: function () { return { style: {}, addEventListener: function () {} }; }
  },
  performance: { now: function () { return Date.now(); } },
  devicePixelRatio: 1,
  requestAnimationFrame: function () { return 0; },
  addEventListener: function (event, fn) { (listeners[event] = listeners[event] || []).push(fn); },
  AudioContext: function () {
    return {
      state: "running", currentTime: 0, resume: function () { return Promise.resolve(); },
      createOscillator: function () { return { frequency: { setValueAtTime: function () {} }, connect: function () {}, start: function () {}, stop: function () {} }; },
      createGain: function () { return { gain: { setValueAtTime: function () {}, exponentialRampToValueAtTime: function () {} }, connect: function () {} }; },
      destination: {}
    };
  },
  Math: Math, Date: Date, JSON: JSON, parseInt: parseInt, parseFloat: parseFloat,
  isNaN: isNaN, Infinity: Infinity, NaN: NaN,
  setTimeout: function (fn) { timers.push(fn); return timers.length; },
  setInterval: function () { return 0; },
  clearTimeout: function () {}, clearInterval: function () {}
};
sandbox.window = sandbox;
sandbox.global = sandbox;
vm.createContext(sandbox);
files.forEach(function (file) {
  vm.runInContext(fs.readFileSync(path.join(dir, file), "utf8"), sandbox, { filename: file });
});

const NG = sandbox.NG;
let passed = 0, failed = 0;
function check(condition, label) {
  if (condition) { passed++; console.log("  ✓ " + label); }
  else { failed++; console.log("  ✗ " + label); }
}
function inside(rect, width, height) {
  return rect.x >= -0.5 && rect.y >= 0 && rect.x + rect.w <= width + 0.5 && rect.y + rect.h <= height + 0.5;
}

/* 菜单监听不得因多次返回而重复注册 */
NG.scenes.go("menu");
const menuListenerCount = (NG.bus._m.levelup || []).length;
for (let i = 0; i < 3; i++) { NG.scenes.go("rhythm"); NG.scenes.go("menu"); }
check((NG.bus._m.levelup || []).length === menuListenerCount, "反复进出主菜单不会重复注册等级事件");

/* 符阵：旧一局击杀状态不能污染新一局 */
const W = NG.Weave;
W.enemyDead = true;
W.enter({ realmIndex: 0 });
check(W.enemyDead === false && W.enemy.hp > 0, "重新进入符文织阵会重置敌人死亡状态");

/* 敌方防御动作确实减伤，并在受击后消耗 */
W.enemy = { hp: 40, maxHp: 40, skin: "bug", color: "#8b5cf6", guard: true, hurt: 0, frozen: false };
W.dealDamage(10, "#fff", "测试");
check(W.enemy.hp === 35 && W.enemy.guard === false, "敌方防御姿态将下一次伤害减半并消耗");

/* 冻结跳过当前敌方指令并推进源码指针 */
W.enemy = { hp: 40, maxHp: 40, skin: "bug", source: ["atk", "charge"], guard: false, frozen: true, charging: true };
W.enemyTurn = 0;
const hpBeforeFreeze = W.player.hp;
W.enemyAct();
check(W.enemyTurn === 1 && W.enemy.frozen === false && W.player.hp === hpBeforeFreeze, "冻结跳过当前指令且不会卡住敌方源码指针");

/* 节奏判定按毫秒计算，不再把像素当毫秒 */
const R = NG.scenes.map.rhythm;
R.enter();
R.lineY = 300;
R.noteSpeed = 260;
const note = { lane: 0, y: 300 + 260 * 0.04, judged: false };
check(Math.abs(R.timingMs(note) - 40) < 0.001, "音符像素距离按速度换算为 40ms");
R.judge(note);
check(note.judged && R.hit === 1 && R.score > 0, "40ms 命中进入 Perfect/Good 计分流程");
check(R.laneX(0) > 0 && R.laneX(3) < NG.game.w, "四条节奏轨道均位于画布范围内");

/* 20 连击成就在 24 音符一局中可达 */
const comboAch = NG.achievements.list.find(function (a) { return a.id === "rhythm_combo50"; });
check(comboAch && comboAch.check({ best: { rhythmCombo: 20 } }) && !comboAch.check({ best: { rhythmCombo: 19 } }),
  "节奏连击成就阈值与 24 音符单局上限匹配");

/* Bug 猎杀反馈使用游戏时钟，不用墙钟 setTimeout */
const Bug = NG.scenes.map.bughunt;
Bug.enter();
Bug.timeLeft = 0.01;
const timerCountBefore = timers.length;
Bug.update(0.02);
check(Bug.found === true && timers.length === timerCountBefore, "Bug 猎杀超时反馈不创建墙钟跳题任务");

/* 八卦爻序：逐一核验全部映射，防止图像、题目和答案分离。 */
check(NG.data.validateHexagrams() === true && NG.data.hexagramDataValid === true, "八卦数据加载时自动校验通过");
const expectedTrigrams = { "乾":"111", "兑":"011", "离":"101", "震":"001", "巽":"110", "坎":"010", "艮":"100", "坤":"000" };
const trigramRowsValid = NG.data.HEXAGRAMS.length === 8 && NG.data.HEXAGRAMS.every(function (hex) {
  return hex.lines.join("") === expectedTrigrams[hex.name] && hex.answer === hex.name && hex.options.includes(hex.answer);
});
check(trigramRowsValid, "乾兑离震巽坎艮坤八卦爻序与答案一一对应");
const Hx = NG.scenes.map.hexagram;
Hx.enter();
check(Array.isArray(Hx.puzzle.lines) && Hx.puzzle.lines.length === 3, "每日卦象画面读取题目自身的三条爻线");
/* DPR：Canvas backing store 按设备像素比扩展，逻辑坐标保持 CSS 像素。 */
sandbox.devicePixelRatio = 2;
NG.game.resize();
check(NG.game.dpr === 2 && canvas.width === canvas.clientWidth * 2 && canvas.height === canvas.clientHeight * 2,
  "Canvas DPR=2 时高清缓冲区正确且逻辑尺寸不翻倍");
sandbox.devicePixelRatio = 1;
NG.game.resize();

/* Bug 猎杀题库：60 题覆盖四种语言、三档难度，且每五题设置首领。 */
check(NG.data.validateBugSamples() === true && NG.data.bugSamplesValid === true, "Bug 猎杀题库加载时自动校验通过");
check(NG.data.BUG_SAMPLES.length >= 60, "Bug 猎杀题库不少于 60 题");
const bugCoverage = ['JavaScript','Python','Java','C'].every(function (lang) {
  return ['easy','medium','hard'].every(function (difficulty) {
    return NG.data.BUG_SAMPLES.filter(function (q) { return q.lang === lang && q.difficulty === difficulty; }).length >= 5;
  });
});
check(bugCoverage, "Bug 猎杀覆盖 JavaScript、Python、Java、C 三档难度");
check(NG.data.BUG_SAMPLES.filter(function (q) { return q.boss; }).length === 12, "60 题按每五题设置 12 个首领题");

/* 代码炼金：配方组合唯一，全部产物都有稀有度、说明与三行示例。 */
check(NG.data.validateAlchemy() === true && NG.data.alchemyDataValid === true, "代码炼金 30+ 配方树自动校验通过");
check(NG.data.ALCHEMY.recipes.length >= 30 && Object.keys(NG.data.ALCHEMY.knowledge).length >= 30, "代码炼金产物图鉴不少于 30 种");
check(NG.data.ALCHEMY.recipes.every(function (recipe) { return recipe.code.length === 3 && recipe.desc && recipe.rarity && recipe.icon; }),
  "每个炼金产物都有稀有度、插画符号、三行代码与说明");

/* 心流节奏：三首 WebAudio 曲目、三档难度与 DFJK 四轨映射。 */
check(NG.data.RHYTHM.songs.length === 3 && NG.data.RHYTHM.difficulties.length === 3, "心流节奏具备三首曲目与三档难度");
const rhythmKeys = NG.scenes.map.rhythm.keyLane;
check(rhythmKeys.d === 0 && rhythmKeys.f === 1 && rhythmKeys.j === 2 && rhythmKeys.k === 3, "心流节奏 DFJK 键位映射正确");
check(NG.data.RHYTHM.great > NG.data.RHYTHM.perfect && NG.data.RHYTHM.good > NG.data.RHYTHM.great, "Perfect / Great / Good 判定窗严格递增");

/* 小夜陪伴：四种情境各至少八句台词，且支持收起。 */
check(['win','lose','combo','idle'].every(function (kind) { return NG.companion.lines[kind].length >= 8; }),
  "小夜胜负、连击、发呆四种情境各至少八句台词");
check(typeof NG.companion.handleInput === 'function' && typeof NG.companion.render === 'function', "小夜陪伴支持收起与画面绘制");

/* 符文织阵：三章十二关，每章末尾都有首领，敌人 ID 全部可解析。 */
check(NG.data.validateWeaveRealms() === true && NG.data.weaveRealmsValid === true, "符文织阵 3 章 12 关配置自动校验通过");
check(NG.data.REALMS_WEAVE.filter(function (r) { return r.boss; }).length === 3, "符文织阵每章各有一场首领战");

/* 暂停冻结场景计时与游戏时间 */
NG.scenes.go("bughunt");
Bug.timeLeft = 5;
const gameTimeBefore = NG.game.time;
NG.game.paused = true;
NG.game.update(1);
check(Bug.timeLeft === 5 && NG.game.time === gameTimeBefore, "暂停期间 Bug 猎杀计时与场景时钟保持不变");
NG.game.paused = false;

/* 手动暂停在切后台/回前台后仍保持暂停 */
NG.game.setPaused(true);
sandbox.document.hidden = true;
(listeners.visibilitychange || []).forEach(function (fn) { fn(); });
sandbox.document.hidden = false;
(listeners.visibilitychange || []).forEach(function (fn) { fn(); });
check(NG.game.paused === true, "切换浏览器标签页不会擅自解除手动暂停");
NG.game.setPaused(false);

/* 星轨弹幕可由按住鼠标/触屏拖动移动 */
const D = NG.scenes.map.danmaku;
D.enter();
const startX = D.player.x;
NG.input.mouse.down = true;
NG.input.mouse.x = 70;
NG.input.mouse.y = 120;
D.update(1 / 30);
check(D.player.x < startX && D.player.y < NG.game.h - 80, "星轨弹幕支持按住指针/触屏拖动操控");

/* 窄屏下主菜单、秘境、卦象与炼金卡片均处于可见画布范围 */
NG.game.w = 393;
NG.game.h = 750;
NG.Menu.buildCards();
const menuFits = NG.data.REALMS.every(function (_, i) { return inside(NG.Menu.cardRect(i), NG.game.w, NG.game.h); });
const realmsFit = NG.data.REALMS_WEAVE.every(function (_, i) { return inside(NG.Menu.realmRect(i), NG.game.w, NG.game.h); });
check(menuFits, "手机宽度下六张游戏入口卡片不会横向溢出");
check(realmsFit, "手机宽度下七个秘境选关卡片不会横向溢出");
const H = NG.scenes.map.hexagram;
H.enter();
check(H.options.every(function (_, i) { return inside(H.optionRect(i), NG.game.w, NG.game.h); }), "每日卦象四个选项按钮适配手机宽度");
const A = NG.scenes.map.alchemy;
A.enter();
check(A.items().every(function (_, i) { return inside(A.itemRect(i, A.items().length), NG.game.w, NG.game.h); }), "代码炼金素材卡片适配手机宽度");

/* 窄屏场景必须能渲染，不抛错 */
try {
  W.enter({ realmIndex: 0 });
  W.render(makeCtx());
  Bug.enter();
  Bug.render(makeCtx());
  R.enter();
  R.render(makeCtx());
  H.render(makeCtx());
  D.enter();
  D.render(makeCtx());
  A.enter();
  A.render(makeCtx());
  NG.Menu.render(makeCtx());
  check(true, "六种玩法与主菜单在手机画布尺寸下均可渲染");
} catch (error) {
  check(false, "手机画布渲染异常：" + error.message);
}

/* 关键内容完整性：卦名与从上到下的阴阳爻必须一一对应。 */
const expectedTrigrams = { '乾':'111', '兑':'011', '离':'101', '震':'001', '巽':'110', '坎':'010', '艮':'100', '坤':'000' };
check(NG.data.validateHexagrams() && NG.data.HEXAGRAMS.length === 8, "八卦数据校验函数通过且恰有八卦");
NG.data.HEXAGRAMS.forEach(function (hex) {
  check(hex.lines.join("") === expectedTrigrams[hex.name] && hex.answer === hex.name,
    hex.name + "卦图形与答案一致（从上到下）");
});
check(NG.data.BUG_SAMPLES.length >= 60 && NG.data.validateBugSamples(),
  "Bug 猎杀题库至少 60 题且 ID、唯一错误行、解析与语言难度覆盖通过");
\nconsole.log("\n结果：" + passed + " 通过 / " + failed + " 失败");
process.exit(failed === 0 ? 0 : 1);
