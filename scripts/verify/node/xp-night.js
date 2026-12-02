/* ============================================================
   xp-night.js —— 一夜 XP 量级测算（node scripts/verify/node/xp-night.js）
   目的：等阶曲线是按「一夜正常修行」反推的（level.js 的 RANKS 注释、首页 xp-note），
        改任何一处 XP 数值都会让那句估算失真。这个脚本把它量出来，而不是拍脑袋。
   口径：归返 1 + 签到 1 + 每日一题 1 + 运行 3 + 推演 2 + 图鉴 2 + 一局 10 问试炼（含结算）。
        运行/推演/答题各自的每日封顶都在 level.js 里，脚本不重复实现。
   用法：改完 XP 相关代码跑一遍，把「中位数」写回 RANKS 注释与 xp-note。
   ============================================================ */
"use strict";
const fs = require("fs");
const path = require("path");

const SRC = process.env.XP_SRC || path.join(__dirname, "..", "..", "..", "js", "level.js");
const NIGHTS = +(process.argv[2] || 500);

function load() {
  const store = {};
  const mk = () => {
    const el = {
      _t: "", _h: "", style: {}, className: "", title: "",
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      dataset: {}, children: [],
      appendChild(c) { el.children.push(c); return c; },
      addEventListener() {}, setAttribute() {}, getAttribute: () => null,
      querySelector: () => null, querySelectorAll: () => [], closest: () => null, remove() {},
    };
    Object.defineProperty(el, "textContent", { get: () => el._t, set: v => { el._t = v; } });
    Object.defineProperty(el, "innerHTML", { get: () => el._h, set: v => { el._h = v; if (v === "") el.children = []; } });
    return el;
  };
  const els = {};
  const doc = {
    getElementById: id => els[id] || (els[id] = mk()),
    createElement: () => mk(), querySelector: () => mk(), querySelectorAll: () => [],
    addEventListener() {}, body: mk(), hidden: false,
  };
  const win = {
    document: doc,
    localStorage: {
      getItem: k => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: k => { delete store[k]; },
    },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    LANGS: Array.from({ length: 28 }, (_, i) => ({ id: "l" + i })),
    confirm: () => true,
  };
  doc.localStorage = win.localStorage;
  const fn = new Function("window", "document", "localStorage", "setTimeout", "clearTimeout", "requestAnimationFrame", "confirm",
    fs.readFileSync(SRC, "utf8") + "\nreturn window.NG;");
  /* init() 里会自动发一次「归返夜境」，所以起点 XP 不是 0 —— 下面按增量统计 */
  const NG = fn(win, doc, win.localStorage, () => 0, () => {}, () => 0, () => true);
  /* 成就 XP 是一次性的，混进「一夜」会把量级抬歪：这里预授全部成就，
     模拟一个已经拿过所有徽章的老玩家正常修一晚。id 列表直接从源码里抓，不手抄。 */
  const ids = (fs.readFileSync(SRC, "utf8").match(/\{\s*id:\s*"([a-z0-9-]+)"/g) || [])
    .map(s => s.match(/"([a-z0-9-]+)"/)[1]);
  NG.state().ach = ids.slice();
  return { NG, start: NG.state().xp };
}

const totals = [];
const parts = { 归返: [], 签到: [], 每日一题: [], 运行: [], 推演: [], 图鉴: [], 试炼: [] };

for (let i = 0; i < NIGHTS; i++) {
  const { NG, start } = load();
  const s = () => NG.state().xp;
  const before = { all: start };

  const ci = NG.checkIn();
  parts.签到.push(ci ? ci.xp : 0);

  before.每日一题 = s(); NG.onDailyAnswer(true); parts.每日一题.push(s() - before.每日一题);

  let run = 0, sort = 0, lang = 0, quiz = 0;
  for (let k = 0; k < 3; k++) { const b = s(); NG.onRun(); run += s() - b; }
  for (let k = 0; k < 2; k++) { const b = s(); NG.onSortComplete(); sort += s() - b; }
  for (let k = 0; k < 2; k++) { const b = s(); NG.markLangSeen("n" + i + "_" + k); lang += s() - b; }
  for (let k = 0; k < 10; k++) quiz += NG.onQuizCorrect(k) || 0;
  quiz += NG.onQuizDone(8) || 0;

  parts.运行.push(run); parts.推演.push(sort); parts.图鉴.push(lang); parts.试炼.push(quiz);
  parts.归返.push(start);                      // init 已发的那次归返 XP
  totals.push(s() - 0);
}

const stat = arr => {
  const a = arr.slice().sort((x, y) => x - y);
  return { min: a[0], med: a[Math.floor(a.length / 2)], max: a[a.length - 1] };
};

console.log(`\n一夜 XP 测算（${NIGHTS} 次模拟，起点为空存档，含 init 的归返）\n`);
console.log("  合计   最小 %s · 中位 %s · 最大 %s", stat(totals).min, stat(totals).med, stat(totals).max);
console.log("");
Object.keys(parts).forEach(k => {
  const v = stat(parts[k]);
  console.log("  " + k.padEnd(5, " ") + " 最小 " + String(v.min).padStart(3) + " · 中位 " + String(v.med).padStart(3) + " · 最大 " + String(v.max).padStart(4));
});

const med = stat(totals).med;
const R = [0, 60, 220, 600, 1500, 3200, 6500, 12000, 22000, 40000];   // 与 level.js RANKS 的 xp 阈值一致
console.log("\n  按中位数换算的升阶耗时（每天修一晚）：");
[3, 4, 5, 6, 7, 8, 9, 10].forEach(lv => {
  const need = R[lv - 1];
  const days = Math.ceil(need / med);
  const yrs = (days / 365).toFixed(days / 365 >= 1 ? 1 : 2);
  console.log("    Lv." + String(lv).padEnd(3) + " " + String(need).padStart(6) + " XP → " + String(days).padStart(5) + " 天（约 " + yrs + " 年）");
});
console.log("\n  把这个中位数写回 js/level.js 的 RANKS 注释与 index.html 的 xp-note。\n");
