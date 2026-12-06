/* level.js 逻辑冒烟测试：不依赖浏览器，桩掉 DOM/localStorage */
const fs = require("fs");
const SRC = require("path").join(__dirname, "..", "..", "..", "js", "level.js");

function makeEnv(savedProfile) {
  const store = {};
  if (savedProfile !== undefined) store["yeshen-profile-v2"] = JSON.stringify(savedProfile);
  const intervals = {};
  let nextInterval = 1;
  const fakeSetInterval = (fn, ms) => { const id = nextInterval++; intervals[id] = { fn, ms }; return id; };
  const fakeClearInterval = id => { delete intervals[id]; };
  const els = {};
  const mk = () => {
    const el = {
      _t: "", _h: "", style: {}, className: "", title: "",
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      dataset: {}, children: [],
      appendChild(c) { el.children.push(c); return c; },
      addEventListener() {}, setAttribute() {}, getAttribute() { return null; },
      querySelector: () => null, querySelectorAll: () => [], closest: () => null,
      remove() {},
    };
    Object.defineProperty(el, "textContent", { get: () => el._t, set: v => { el._t = v; } });
    Object.defineProperty(el, "innerHTML", { get: () => el._h, set: v => { el._h = v; if (v === "") el.children = []; } });
    return el;
  };
  const doc = {
    getElementById: id => els[id] || (els[id] = mk()),
    createElement: () => mk(),
    querySelector: () => mk(),
    querySelectorAll: () => [],
    addEventListener() {},
    body: mk(),
    hidden: false,
    _els: els,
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
  return { win, doc, store, fakeSetInterval, fakeClearInterval, intervals };
}

function load(savedProfile) {
  const env = makeEnv(savedProfile);
  const fn = new Function("window", "document", "localStorage", "setTimeout", "clearTimeout", "requestAnimationFrame", "confirm", "setInterval", "clearInterval", fs.readFileSync(SRC, "utf8") + "\nreturn window.NG;");
  const NG = fn(env.win, env.doc, env.win.localStorage, () => 0, () => {}, () => 0, () => true,
    env.fakeSetInterval, env.fakeClearInterval);
  return { NG, env };
}

let fails = 0;
function check(name, cond, detail) {
  console.log((cond ? "  ✓ " : "  ✗ ") + name + (detail ? "  → " + detail : ""));
  if (!cond) fails++;
}

console.log("\n[1] 旧存档（v2 字段缺失）不应崩溃");
{
  const old = { xp: 12.34, visitDays: 3, lastVisit: "2026-11-01", lastCheckIn: "2026-11-01", streak: 2,
    seenLangs: ["rust", "go"], runs: 4, dailyRuns: 1, dailyRunDate: "2026-11-01", sorts: 2,
    dailySorts: 1, dailySortDate: "2026-11-01", quizzes: 1, quizCorrect: 8, quizQuestions: 10,
    bestQuiz: 8, dailyXp: 3.2, dailyXpDate: "2026-11-01", ach: ["first-run"] };
  let ok = true, err = "";
  let NG;
  try { NG = load(old).NG; } catch (e) { ok = false; err = e.message; }
  check("加载成功", ok, err);
  if (ok) {
    const S = NG.state();
    check("旧 xp 并入整数（不再有小数）", Number.isInteger(S.xp) && S.xp >= 12, "xp=" + S.xp + " fmt=" + NG.fmt(S.xp));
    check("旧 ach 保留", S.ach.includes("first-run"));
    check("新字段 checkinDays 补齐为数组", Array.isArray(S.checkinDays), JSON.stringify(S.checkinDays));
    check("新字段 bestCombo 补齐为 0", S.bestCombo === 0, String(S.bestCombo));
    check("新字段 dailyDone 补齐为空串", S.dailyDone === "", JSON.stringify(S.dailyDone));
    let n = null;
    try { n = NG.onQuizCorrect(6); } catch (e) { check("连击调用不抛错", false, e.message); }
    if (n !== null) check("连击调用不抛错", true, "xp=" + n);
  }
}

console.log("\n[2] 新存档：签到防重复 + 7 日周期");
{
  const { NG } = load();
  const first = NG.checkIn();
  const xpAfterFirst = NG.state().xp;
  check("首次签到返回修行笺", !!first && first.day === 1, first && JSON.stringify({ xp: first.xp, day: first.day }));
  const second = NG.checkIn();
  check("同日重复签到返回 null", second === null, String(second));
  check("同日重复签到 XP 未增加", NG.state().xp === xpAfterFirst, xpAfterFirst + " → " + NG.state().xp);
  check("checkinDays 记录今天", NG.state().checkinDays.length === 1);
}

console.log("\n[3] 日期种子确定性（每日一题/修行笺靠它）");
{
  const { NG } = load();
  const a = NG.seedRand("2026-12-01")(), b = NG.seedRand("2026-12-01")(), c = NG.seedRand("2026-12-02")();
  check("同一天 → 同一个数", a === b, a + " vs " + b);
  check("不同天 → 不同数", a !== c, a + " vs " + c);
  check("值落在 [0,1)", a >= 0 && a < 1 && c >= 0 && c < 1);
  const picks = new Set();
  for (let i = 1; i <= 60; i++) {
    const d = new Date(2026, 0, i);
    picks.add(Math.floor(NG.seedRand(NG.dayStr(d))() * 30));
  }
  check("60 天覆盖到 ≥20 个不同题位", picks.size >= 20, "覆盖 " + picks.size + "/30");
  check("dayStr 用本地日期", NG.dayStr(new Date(2026, 11, 1)) === "2026-12-01", NG.dayStr(new Date(2026, 11, 1)));
  check("today 非 UTC 偏移串", NG.today().length === 10, NG.today());
}

console.log("\n[4] 试炼答对 XP 固定为 1（连击不再乘 XP）");
{
  const { NG } = load();
  check("comboMult 已从 NG API 移除", NG.comboMult === undefined, String(NG.comboMult));
  const x0 = NG.state().xp;
  const a = NG.onQuizCorrect(0);
  const b = NG.onQuizCorrect(12);
  check("无连击答对 = 1 XP", a === 1, "xp=" + a);
  check("12 连击答对仍是 1 XP", b === 1, "xp=" + b);
  /* 只算答题本身：成就发放会顺带加 XP，所以用返回值之和核对，并确认总 XP 至少涨了这些 */
  check("两次答题共 +2 XP（另算成就）", a + b === 2 && NG.state().xp >= x0 + 2, "Δ>=" + (NG.state().xp - x0));
  check("连击数仍被统计", NG.state().bestCombo === 12, "bestCombo=" + NG.state().bestCombo);
}

console.log("\n[5] 等阶阈值与曲线可达性");
{
  const { NG } = load();
  const th = [0, 60, 220, 600, 1500, 3200, 6500, 12000, 22000, 40000];
  th.forEach((t, i) => {
    const lvAt = xp => { let n = 0; th.forEach(v => { if (xp >= v) n = th.indexOf(v); }); return n + 1; };
    check("Lv." + (i + 1) + " 阈值 " + t, lvAt(t) === i + 1, "在 " + t + " 处判到 Lv." + lvAt(t));
  });
  const S = NG.state();
  th.forEach((t, i) => {
    S.xp = t;
    S.rankLevel = i + 1; // 新规则：XP 阈值与正式等阶分离，正式等级由渡劫结果推进
    check("Lv." + (i + 1) + " XP 阈值可被识别", NG.rankOf(t).cur.lv === i + 1, "阈值识别 Lv." + NG.rankOf(t).cur.lv);
    check("正式等阶由突破档案控制", NG.getLevel() === i + 1, "实际 Lv." + NG.getLevel());
  });
  const days = (t, rate) => Math.ceil(t / (rate || 30));
  console.log("    30 XP/天：" + th.map(t => "Lv" + (th.indexOf(t) + 1) + " " + days(t) + "d").join(" · "));
  console.log("    45 XP/天：" + th.map(t => "Lv" + (th.indexOf(t) + 1) + " " + days(t, 45) + "d").join(" · "));
  check("Lv.3（归并解锁）在 30 天内可达", days(220) <= 30);
  check("Lv.4（高阶题库）在 90 天内可达", days(600) <= 90);
  check("Lv.10 在 4 年内可达", days(40000) <= 1460, days(40000) + " 天 @30/天 · " + days(40000, 45) + " 天 @45/天");
}

console.log("\n[6] 试炼每日封顶（防刷穿曲线）");
{
  const { NG } = load();
  let awarded = 0;
  for (let i = 0; i < 60; i++) awarded += NG.onQuizCorrect(1) || 0;
  const gained = NG.state().xp;
  check("60 次答对仅前 30 次计 XP", NG.state().dailyQuiz === 30, "dailyQuiz=" + NG.state().dailyQuiz);
  check("总 XP 有上界", gained > 0 && gained < 400, "xp=" + gained);
  check("答题统计仍全量记录", NG.state().quizQuestions === 60, "questions=" + NG.state().quizQuestions);
}

console.log("\n[7] 每日一题同日不重复发 XP");
{
  const { NG } = load();
  const g1 = NG.onDailyAnswer(true);
  const g2 = NG.onDailyAnswer(true);
  check("首次答对得 6~10 XP", g1 >= 6 && g1 <= 10, String(g1));
  check("同日再答得 0", g2 === 0, String(g2));
  check("连续数 +1", NG.state().dailyStreak === 1);
  check("daily-one 徽章已发", NG.state().ach.includes("daily-one"), NG.state().ach.join(","));
}

console.log("\n[8] 隐藏成就、稀有度与组合羁绊");
{
  const { NG, env } = load();
  /* 固定为白天，避免 CI runner 所在时区恰好落在 00:00–04:59 时触发 night-owl，干扰隐藏卡数量断言。 */
  const realGetHours = Date.prototype.getHours;
  Date.prototype.getHours = function () { return 12; };
  try { NG.onRun(); } finally { Date.prototype.getHours = realGetHours; }
  const hiddenCards = env.doc.getElementById("badgeWall").children.filter(x => x.innerHTML.includes("???"));
  check("未解锁隐藏成就显示剪影卡", hiddenCards.length === 3, "隐藏卡 " + hiddenCards.length);
  check("隐藏卡使用谜语提示而非条件明示", hiddenCards.every(x => x.innerHTML.includes("星辰") || x.innerHTML.includes("兽印") || x.innerHTML.includes("十五道")));
  check("成就稀有度标识已渲染", env.doc.getElementById("badgeWall").children.some(x => x.innerHTML.includes("传说") || x.innerHTML.includes("史诗")));
  NG.onBossClear(); NG.onBossClear(); NG.onBossClear();
  check("击败三只 Boss 解锁隐藏星兽猎手", NG.state().ach.includes("boss-hunter"));
  check("Boss 碎片保存在本机档案", NG.state().bossFragments.length === 3 && NG.state().bossClears === 3);
  NG.onQuizDone(15);
  check("十五题全对解锁隐藏无瑕天问", NG.state().ach.includes("perfect-trial"));
  for (let i = 1; i <= 8; i++) NG.onQuizCorrect(i);
  check("集齐试炼三徽记触发组合羁绊", NG.state().ach.includes("trial-bond"));
  const bond = env.doc.getElementById("badgeWall").children.find(x => x.innerHTML.includes("试炼共鸣者"));
  check("组合羁绊展示专属称号", !!bond, bond && bond.innerHTML);
}
{
  const { NG } = load();
  NG.state().dailyQuiz = 30;
  NG.state().dailyQuizDate = NG.today();
  NG.onQuizDone(15);
  check("达到每日 XP 上限仍可解锁完美试炼", NG.state().ach.includes("perfect-trial"));
}
 
console.log("\n[9] 七日修炼日程：第 3/7 夜奖励、断签与总 XP 保留");
{
  const RealDate = Date;
  let clock = new RealDate(2026, 11, 1, 2, 0, 0);
  global.Date = class extends RealDate {
    constructor(...args) { super(...(args.length ? args : [clock.getTime()])); }
    static now() { return clock.getTime(); }
  };
  try {
    const { NG } = load();
    const day1 = NG.checkIn();
    check("首夜签到进入第 1/7 夜", day1.day === 1 && NG.state().streak === 1);
    clock.setDate(clock.getDate() + 1);
    const day2 = NG.checkIn();
    clock.setDate(clock.getDate() + 1);
    const day3 = NG.checkIn();
    check("第 3 夜奖励额外 +10 XP", day3.day === 3 && day3.xp >= 13 && day3.xp <= 16, String(day3.xp));
    clock.setDate(clock.getDate() + 1); NG.checkIn();
    clock.setDate(clock.getDate() + 1); NG.checkIn();
    clock.setDate(clock.getDate() + 1); NG.checkIn();
    clock.setDate(clock.getDate() + 1);
    const day7 = NG.checkIn();
    check("第 7 夜奖励额外 +25 XP", day7.day === 7 && day7.xp >= 28 && day7.xp <= 31, String(day7.xp));
    check("七夜成就已解锁", NG.state().ach.includes("streak-7"));
    const beforeDuplicate = NG.state().xp;
    check("同日重复签到不重复奖励", NG.checkIn() === null && NG.state().xp === beforeDuplicate);
    const beforeBreak = NG.state().xp;
    clock.setDate(clock.getDate() + 2);
    const afterBreak = NG.checkIn();
    check("断签后连续天数重置为 1", afterBreak.streak === 1 && NG.state().streak === 1);
    check("断签不清空累计 XP", NG.state().xp > beforeBreak);
  } finally {
    global.Date = RealDate;
  }
}
 
console.log("\n[10] G4 突破制：旧档迁移、限时挑战、失败重试与成功升阶");
{
  const legacy = load({ xp: 600, ach: ["first-run"] });
  check("旧存档按 XP 迁移为原有 Lv.4，不降阶", legacy.NG.state().rankLevel === 4 && legacy.NG.getLevel() === 4);
  check("旧存档已有 XP 不会被要求重打旧阶", legacy.NG.pendingRank() === null);
}
{
  const { NG, env } = load();
  NG.awardXP(60, "测试达到 Lv.2 XP 门槛");
  const xpBefore = NG.state().xp;
  check("XP 达标先保留在 Lv.1", NG.getLevel() === 1 && NG.state().rankLevel === 1);
  check("达到下一阶门槛后进入待渡劫", NG.pendingRank().lv === 2);
  check("渡劫弹窗自动启动限时挑战", NG.breakthroughState() && NG.breakthroughState().status === "active");
  const rankAction = env.doc.getElementById("rankRoad").children[0].children.find(x => x.className.includes("rank-breakthrough-action"));
  check("等阶路线保留继续渡劫入口", !!rankAction && rankAction.textContent.includes("渡劫"));
  const q = NG.breakthroughState().question;
  check("第 2 阶抽取基础难度题", q.q.includes("JavaScript") || q.q.includes("map") || q.q.includes("Flex"));
  const wrong = (q.a + 1) % 4;
  check("错误答案不能通过渡劫", NG.answerBreakthrough(wrong) === false && NG.breakthroughState().status === "failed");
  check("失败不扣 XP、不掉阶", NG.state().xp === xpBefore && NG.getLevel() === 1);
  NG.startBreakthrough();
  const retry = NG.breakthroughState();
  check("失败后可以重新抽题挑战", retry && retry.status === "active" && retry.targetLv === 2);
  check("正确答案可完成本轮挑战", NG.answerBreakthrough(retry.question.a) === true && NG.breakthroughState().status === "success");
  check("只有确认突破后才正式升阶", NG.completeBreakthrough() === true && NG.getLevel() === 2);
  check("升阶不消耗已有 XP", NG.state().xp === xpBefore);
}
{
  const { NG } = load();
  NG.awardXP(220, "测试跨过多个门槛");
  check("跨越多阶 XP 仍须逐阶渡劫", NG.getLevel() === 1 && NG.pendingRank().lv === 2);
  const first = NG.breakthroughState();
  NG.answerBreakthrough(first.question.a);
  NG.completeBreakthrough();
  check("第一阶突破庆典后，下一阶仍待渡劫", NG.getLevel() === 2 && NG.pendingRank().lv === 3);
}
{
  const { NG } = load();
  const before = NG.state().xp;
  NG.awardXP(60, "测试倒数");
  const afterAward = NG.state().xp;
  for (let i = 0; i < 30; i++) NG.tickBreakthrough();
  check("倒数归零判定失败", NG.breakthroughState().status === "failed");
  check("超时同样保留全部 XP 与当前阶位", NG.state().xp === afterAward && afterAward >= before + 60 && NG.getLevel() === 1);
}
console.log("\n" + (fails ? "✗ " + fails + " 项失败" : "✓ 全部通过") + "\n");
process.exit(fails ? 1 : 0);
