/* =============================================================
 * 数据层 data.js —— 符文 / 敌人 / 关卡 / 材料 / 卦象
 * 「代码即肉身」：每个敌人是一段可被"阅读"的代码实体
 * ============================================================= */
(function (global) {
  'use strict';
  const NG = global.NG = global.NG || {};
  const D = NG.data = {};

  /* ============ 符文（玩家编排的"程序原子"）============ */
  // cost: 灵力消耗；power: 基础威力；elem: 属性
  D.RUNES = {
    slash:  { id: 'slash',  name: '斩', icon: '⚔', cost: 1, power: 8,  color: '#7c9cff', desc: '单体斩击，稳定输出', elem: 'blade' },
    guard:  { id: 'guard',  name: '御', icon: '🛡', cost: 1, power: 0,  color: '#6cffb0', desc: '本回合减伤 60%', elem: 'guard' },
    burst:  { id: 'burst',  name: '爆', icon: '💥', cost: 2, power: 16, color: '#ff7c6c', desc: '高威力，但消耗灵力多', elem: 'fire' },
    heal:   { id: 'heal',   name: '愈', icon: '🌿', cost: 2, power: 0,  color: '#9cff6c', desc: '恢复 20 点道心', elem: 'life' },
    pierce: { id: 'pierce', name: '贯', icon: '➤', cost: 2, power: 11, color: '#ffcf5c', desc: '无视敌方防御', elem: 'pierce' },
    echo:   { id: 'echo',   name: '回', icon: '↺', cost: 3, power: 0,  color: '#c58cff', desc: '复制上一个符文的威力×2', elem: 'echo' },
    freeze: { id: 'freeze', name: '封', icon: '❄', cost: 2, power: 5,  color: '#6cf0ff', desc: '造成伤害并冻结敌方一回合', elem: 'ice' },
    drain:  { id: 'drain',  name: '噬', icon: '🌀', cost: 2, power: 6,  color: '#ff6cc0', desc: '造成伤害并吸取等量道心', elem: 'void' }
  };

  /* ============ 敌人（代码实体：有"源码"可读）============ */
  // source 数组：敌人每回合按此"程序"行动，玩家可提前阅读预判
  // 这是核心创新：读敌方源码 -> 决定自己的符文序列
  D.ENEMIES = {
    bug       : { id: 'bug',    name: '空指针·蟊', hp: 30, color: '#8b5cf6', skin: 'bug',
                  source: ['atk', 'atk'], intent: '连续普通攻击 ×2' },
    loopbeast : { id: 'loop',   name: '死循环·蜃', hp: 48, color: '#ef4444', skin: 'loop',
                  source: ['atk', 'atk', 'atk', 'charge'], intent: '三连击后蓄力大招' },
    shieldbug : { id: 'shield', name: '防御壳·龟', hp: 56, color: '#10b981', skin: 'shield',
                  source: ['guard', 'atk'], intent: '先加防再反击' },
    drainer   : { id: 'drain',  name: '内存泄漏·魇', hp: 42, color: '#ec4899', skin: 'drain',
                  source: ['drain', 'atk'], intent: '吸取生命并反击' },
    boss      : { id: 'boss',   name: '夜神·残念', hp: 120, color: '#a855f7', skin: 'boss',
                  source: ['atk', 'charge', 'atk', 'atk', 'guard'], intent: '循环：攻击→蓄力→连击→防御' },
    // 扩充敌人：丰富战术变化
    mirror    : { id: 'mirror', name: '镜像·蜃楼', hp: 44, color: '#6cf0ff', skin: 'loop',
                  source: ['guard', 'drain', 'atk'], intent: '防御后吸取，再反击' },
    stack     : { id: 'stack',  name: '栈溢出·渊', hp: 70, color: '#ffa94d', skin: 'shield',
                  source: ['atk', 'atk', 'guard', 'charge'], intent: '连击→防御→蓄力大招' },
    recursion : { id: 'recursion', name: '无限递归·环', hp: 88, color: '#f06595', skin: 'boss',
                  source: ['atk', 'drain', 'charge', 'atk'], intent: '攻击→吸取→蓄力→重击' }
  };

  /* 敌人"意图"符号映射（给 UI 显示敌方下一步） */
  D.ACTION_LABEL = {
    atk: { icon: '⚔', color: '#ff7c6c', label: '攻击' },
    charge: { icon: '⚡', color: '#ffcf5c', label: '蓄力' },
    guard: { icon: '🛡', color: '#6cffb0', label: '防御' },
    drain: { icon: '🌀', color: '#ff6cc0', label: '吸取' }
  };

  /* ============ 关卡（秘境）============ */
  // 每个秘境是一串敌人；通关解锁下一个
  D.REALMS_WEAVE = [
    { name: '初心院', enemies: ['bug', 'bug'], reward: 40, unlock: null },
    { name: '回廊', enemies: ['bug', 'loopbeast'], reward: 60, unlock: null },
    { name: '镜阶', enemies: ['shieldbug', 'drainer'], reward: 90, unlock: null },
    { name: '夜神殿', enemies: ['boss'], reward: 160, unlock: null },
    // 扩充秘境：高阶挑战
    { name: '蜃楼界', enemies: ['mirror', 'mirror'], reward: 140, unlock: null },
    { name: '深渊栈', enemies: ['stack', 'drainer', 'stack'], reward: 190, unlock: null },
    { name: '无尽环', enemies: ['recursion', 'boss'], reward: 260, unlock: null }
  ];

  /* ============ 心流节奏：判定窗口 ============ */
  D.RHYTHM = {
    perfect: 45,   // 毫秒级判定半径（理想）
    good: 90,
    notes: 24,     // 关卡音符数
    bpm: 120
  };

  /* ============ Bug 猎杀：代码样本（含植入 bug 行）============ */
  D.BUG_SAMPLES = [
    { code: ['function sum(a, b) {', '  return a + b;', '}', 'sum(2, 3); // 应为 5'],
      bugLine: -1, answer: '无 bug' },
    { code: ['let arr = [1,2,3];', 'for (let i = 0; i <= arr.length; i++) {', '  console.log(arr[i]);', '}'],
      bugLine: 1, answer: '越界：i <= length 应为 i < length' },
    { code: ['function f(x) {', '  if (x = 0) return true;', '  return false;', '}'],
      bugLine: 1, answer: '赋值误用：x = 0 应为 x === 0' },
    { code: ['const obj = { a: 1 };', 'obj = { b: 2 };', 'console.log(obj);'],
      bugLine: 1, answer: '常量重赋值：const 不可重新赋值' },
    { code: ['let s = "";', 'for (let i = 0; i < 3; i++);', '  s += i;', 'console.log(s);'],
      bugLine: 1, answer: '多余分号：for 循环体为空' }
  ];

  /* ============ 卦象推演（每日谜题，日期种子）============ */
  // 规则：给出 3 条线索，推断卦象对应的数字/属性
  D.HEXAGRAMS = [
    { name: '乾', lines: [1,1,1], hint: '天行健，君子以自强不息', answer: '乾', options: ['乾', '坤', '震', '坎'] },
    { name: '兑', lines: [0,1,1], hint: '丽泽，兑；君子以朋友讲习', answer: '兑', options: ['兑', '艮', '乾', '坤'] },
    { name: '离', lines: [1,0,1], hint: '明两作，离；大人以继明照于四方', answer: '离', options: ['离', '坎', '震', '艮'] },
    { name: '震', lines: [0,0,1], hint: '洊雷，震；君子以恐惧修省', answer: '震', options: ['震', '巽', '坎', '兑'] },
    { name: '巽', lines: [1,1,0], hint: '随风，巽；君子以申命行事', answer: '巽', options: ['巽', '震', '坎', '离'] },
    { name: '坎', lines: [0,1,0], hint: '水洊至，习坎；君子以常德行', answer: '坎', options: ['坎', '离', '乾', '坤'] },
    { name: '艮', lines: [1,0,0], hint: '兼山，艮；君子以思不出其位', answer: '艮', options: ['艮', '兑', '巽', '震'] },
    { name: '坤', lines: [0,0,0], hint: '地势坤，君子以厚德载物', answer: '坤', options: ['坤', '乾', '艮', '离'] }
  ];

  /* 每次加载自动核验八卦：lines 严格按用户界面约定的「从上到下」存储。 */
  D.HEXAGRAM_PATTERN_MAP = {
    '乾': '111', '兑': '011', '离': '101', '震': '001',
    '巽': '110', '坎': '010', '艮': '100', '坤': '000'
  };
  D.validateHexagrams = function () {
    const expected = D.HEXAGRAM_PATTERN_MAP;
    const seen = new Set();
    if (D.HEXAGRAMS.length !== 8) return false;
    for (const hex of D.HEXAGRAMS) {
      if (!hex || !Array.isArray(hex.lines) || hex.lines.length !== 3) return false;
      const pattern = hex.lines.map(v => v === 1 ? '1' : v === 0 ? '0' : '?').join('');
      if (expected[hex.name] !== pattern || hex.answer !== hex.name || seen.has(pattern)) return false;
      if (!Array.isArray(hex.options) || !hex.options.includes(hex.answer)) return false;
      seen.add(pattern);
    }
    return seen.size === 8 && Object.keys(expected).length === 8;
  };
  D.hexagramDataValid = D.validateHexagrams();
  if (!D.hexagramDataValid) throw new Error('[夜神] 八卦数据自动校验失败，请检查爻序与卦名映射。');

  /* ============ 星轨弹幕：敌人弹幕图案 ============ */
  D.BULLET_PATTERNS = ['ring', 'spiral', 'aimed', 'wall'];

  /* ============ 代码炼金：合成表 ============ */
  // 两两合成，得到更高阶的"道纹"
  D.ALCHEMY = {
    base: ['变量', '循环', '条件', '函数'],
    recipes: [
      { a: '变量', b: '循环', out: '数组' },
      { a: '条件', b: '函数', out: '闭包' },
      { a: '循环', b: '函数', out: '递归' },
      { a: '数组', b: '递归', out: '算法' },
      { a: '闭包', b: '算法', out: '架构' }
    ],
    maxSteps: 12
  };

  /* ============ 秘境总览（主菜单）============ */
  D.REALMS = [
    { id: 'weave',   name: '符文织阵', sub: '代码即肉身 · 读敌源码编排反制', icon: '⚔', color: '#7c9cff', unlockLv: 1 },
    { id: 'rhythm',  name: '心流节奏', sub: '合拍落符，连击入定', icon: '♪', color: '#6cf0ff', unlockLv: 1 },
    { id: 'bughunt', name: 'Bug 猎杀', sub: '限时找出代码中的妖兽', icon: '🐛', color: '#ff7c6c', unlockLv: 2 },
    { id: 'hexagram',name: '卦象推演', sub: '每日一卦，参悟天机', icon: '☯', color: '#c58cff', unlockLv: 3 },
    { id: 'danmaku', name: '星轨弹幕', sub: '躲弹幕、收星尘', icon: '✦', color: '#ffcf5c', unlockLv: 4 },
    { id: 'alchemy', name: '代码炼金', sub: '两两合成道纹', icon: '⚗', color: '#9cff6c', unlockLv: 5 }
  ];

})(window);
