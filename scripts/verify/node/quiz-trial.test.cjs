/* 三关试炼回归测试：15 题、每关 Boss、超时判错、切后台暂停、碎片掉落 */
"use strict";
const fs = require("fs");
const vm = require("vm");
const src = fs.readFileSync("js/quiz.js", "utf8");
const marker = "  /* ---- 三关试炼 · 每关五题，关末星兽 Boss 限时 20 秒 ---- */";
const cut = src.indexOf(marker);
const bankStart = src.indexOf("  const BASIC = [");
if (cut < 0 || bankStart < 0) throw new Error("quiz bank markers missing");
const banks = vm.runInNewContext(src.slice(bankStart, cut) + "\n({ BASIC, ADV });", { Math });
if (banks.BASIC.length < 15 || banks.ADV.length < 15) throw new Error("both trial banks must contain at least 15 questions");

class FakeClassList {
  constructor(initial) { this.s = new Set(initial || []); }
  add(x) { this.s.add(x); }
  remove(x) { this.s.delete(x); }
  contains(x) { return this.s.has(x); }
  toggle(x, force) {
    const on = force === undefined ? !this.s.has(x) : !!force;
    if (on) this.s.add(x); else this.s.delete(x);
    return on;
  }
}
class FakeElement {
  constructor(id) {
    this.id = id; this.children = []; this.listeners = {}; this.disabled = false;
    this.classList = new FakeClassList(); this.dataset = {}; this.style = {};
    this._text = ""; this._html = ""; this.className = "";
  }
  set textContent(v) { this._text = String(v); }
  get textContent() { return this._text; }
  set innerHTML(v) { this._html = String(v); if (v === "") this.children = []; }
  get innerHTML() { return this._html; }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  dispatch(type, event) { (this.listeners[type] || []).forEach(fn => fn(event || {})); }
  appendChild(el) { this.children.push(el); return el; }
  querySelectorAll(sel) {
    if (sel === ".opt") return this.children.filter(x => String(x.className).includes("opt"));
    return [];
  }
}
const els = {};
const get = id => els[id] || (els[id] = new FakeElement(id));
const docListeners = {};
const document = {
  hidden: false,
  getElementById: get,
  createElement: tag => new FakeElement(tag),
  querySelectorAll: sel => sel === "#quizOpts .opt" ? get("quizOpts").children : [],
  addEventListener: (type, fn) => { (docListeners[type] ||= []).push(fn); },
};
const intervals = new Map();
let intervalId = 0, now = 100000;
const FakeDate = class extends Date { static now() { return now; } };
function setIntervalFake(fn) { const id = ++intervalId; intervals.set(id, fn); return id; }
function clearIntervalFake(id) { intervals.delete(id); }
function advance(ms) {
  now += ms;
  [...intervals.values()].forEach(fn => fn());
}
function visibility(hidden) {
  document.hidden = hidden;
  (docListeners.visibilitychange || []).forEach(fn => fn());
}
const state = { bossFragments: [] };
let correctAwards = 0, finishAwards = 0, bossAwards = 0;
const NG = {
  seedRand: () => () => 0, today: () => "2026-12-05",
  dailyState: () => ({ done: false, date: "2026-12-05", streak: 0 }),
  onDailyAnswer: () => 0,
  onQuizCorrect: () => { correctAwards++; return 1; },
  onQuizDone: () => { finishAwards++; return 4; },
  onBossClear: () => {
    bossAwards++; state.bossFragments.push("star-core");
    return { id: "star-core", name: "星核碎片", total: state.bossFragments.length };
  },
  state: () => state,
  msg: () => {},
};
const window = { NG };
const math = Object.create(Math);
math.random = () => 0;
vm.runInNewContext(src, {
  window, NG, document, Date: FakeDate, Math: math,
  setInterval: setIntervalFake, clearInterval: clearIntervalFake,
});
const click = el => el.dispatch("click");
let failures = 0;
function assert(name, ok, detail) {
  console.log((ok ? "✓ " : "✗ ") + name + (detail ? " · " + detail : ""));
  if (!ok) failures++;
}
click(get("quizStartBtn"));
assert("开局进入第一关", get("quizStage").textContent.includes("第1关"));
assert("每局题数为 15", get("quizNo").textContent === "1");
const questions = banks.BASIC.slice(0, 15);
for (let i = 0; i < 15; i++) {
  const q = questions[i];
  assert("第 " + (i + 1) + " 题题干匹配", get("quizQ").textContent === q.q);
  const boss = i % 5 === 4;
  if (boss) {
    assert("第 " + (i + 1) + " 题为 Boss 且开启计时", !get("quizBossTimer").classList.contains("hidden") && get("quizBossTimer").textContent.includes("20"));
    if (i === 4) {
      advance(5000);
      visibility(true);
      assert("切后台时暂停剩余时间", get("quizBossTimer").textContent.includes("15"));
      advance(60000);
      visibility(false);
      advance(14900);
      advance(200);
      assert("恢复后按剩余时间超时", get("quizWhy").textContent.includes("倒计时结束"));
    } else if (i === 9) {
      advance(20000);
      assert("第二只 Boss 超时自动判错", get("quizWhy").textContent.includes("倒计时结束"));
    } else {
      const opts = get("quizOpts").children;
      click(opts[q.a]);
      assert("第三只 Boss 击败并掉落碎片", bossAwards === 1);
    }
  } else {
    const opts = get("quizOpts").children;
    click(opts[q.a]);
    assert("答题反馈显示解析", !get("quizWhy").classList.contains("hidden"));
  }
  if (i < 14) {
    if (i === 4) assert("第一关结算入口", get("quizNext").textContent.includes("第2关"));
    if (i === 9) assert("第二关结算入口", get("quizNext").textContent.includes("第3关"));
    click(get("quizNext"));
  } else click(get("quizNext"));
}
assert("15 题全部完成", get("quizScore").textContent === "13 / 15", get("quizScore").textContent);
assert("结算显示正确率", get("quizAccuracy").textContent === "正确率 87%");
assert("结算显示用时", get("quizElapsed").textContent.startsWith("用时 "));
assert("Boss 碎片显示在结算", get("quizDrops").textContent.includes("星核碎片"));
assert("正确答题回调仅 13 次", correctAwards === 13, String(correctAwards));
assert("完成试炼结算仅 1 次", finishAwards === 1, String(finishAwards));
assert("仅击败的 Boss 发放 1 枚碎片", state.bossFragments.length === 1, String(state.bossFragments.length));
console.log(failures ? "✗ " + failures + " 项失败" : "✓ 三关试炼全部通过");
process.exit(failures ? 1 : 0);
